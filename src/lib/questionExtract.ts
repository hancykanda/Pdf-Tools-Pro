/**
 * Extract questions from an uploaded exam PDF.
 *
 * Flow:
 *   1. Try the embedded text layer (pdf.js).
 *   2. If there is too little text (scanned paper), add a text layer with
 *      `ocrmypdf` (Tesseract) and extract again.
 *   3. Send the text to the small model (Groq first, Gemini fallback) and ask
 *      for structured questions AND the exam metadata (subject, class level).
 *   4. If the model is unavailable or returns junk, fall back to a
 *      deterministic heuristic parser so the feature still works.
 *
 * The result is a preview only — nothing is persisted here.
 */
import { extractPdfText } from './pdfText';
import { ocrPdf } from './ocr';
import { callSmallModel, parseJsonSafe, type LlmResult } from './examLlm';

export interface ExtractedQuestion {
  text: string;
  questionType: string;
  options: string[] | null;
  answer: string;
  points: number;
  topic: string;
}

export interface ExamMeta {
  subject: string;
  classLevel: string;
  title: string;
}

export interface ExtractQuestionsResult {
  questions: ExtractedQuestion[];
  exam: ExamMeta;
  provider: string | null;
  model: string | null;
  usedOcr: boolean;
  textLength: number;
  truncated: boolean;
}

export const MAX_EXTRACTED_QUESTIONS = 150;
const QUESTION_TYPES = new Set(['Multiple Choice', 'True/False', 'Short Answer', 'Essay']);

const MIN_TEXT_FOR_LAYER = 80; // chars; below this we assume a scanned page
const CHUNK_CHARS = 12_000;
const MAX_CHUNKS = 6; // bounds the number of LLM calls per upload

function normaliseText(raw: string): string {
  return raw
    .replace(/\r\n?/g, '\n')
    .replace(/\u000c/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Split text into chunks, preferring blank-line boundaries. */
function chunkText(text: string): { chunks: string[]; truncated: boolean } {
  if (text.length <= CHUNK_CHARS) return { chunks: [text], truncated: false };

  const chunks: string[] = [];
  let cursor = 0;
  while (cursor < text.length && chunks.length < MAX_CHUNKS) {
    let end = Math.min(cursor + CHUNK_CHARS, text.length);
    if (end < text.length) {
      const boundary = text.lastIndexOf('\n\n', end);
      if (boundary > cursor + CHUNK_CHARS * 0.5) end = boundary;
    }
    chunks.push(text.slice(cursor, end));
    cursor = end;
  }
  return { chunks, truncated: cursor < text.length };
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function coerceType(value: unknown, options: string[]): string {
  const raw = asString(value);
  if (QUESTION_TYPES.has(raw)) return raw;
  const lower = raw.toLowerCase();
  if (lower.includes('true') || lower.includes('false')) return 'True/False';
  if (lower.includes('multiple') || lower.includes('choice')) return 'Multiple Choice';
  if (lower.includes('essay')) return 'Essay';
  if (lower.includes('short')) return 'Short Answer';
  return options.length >= 2 ? 'Multiple Choice' : 'Short Answer';
}

function coercePoints(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(asString(value).replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) && n > 0 && n <= 100 ? Math.round(n) : 0;
}

function coerceOptions(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const options = value
    .map((o) => {
      if (typeof o === 'string') return o.trim();
      if (o && typeof o === 'object') {
        const rec = o as Record<string, unknown>;
        const label = asString(rec.label ?? rec.letter ?? rec.key);
        const text = asString(rec.text ?? rec.value ?? rec.option);
        if (text) return label ? `${label}. ${text}` : text;
      }
      return '';
    })
    .filter(Boolean);
  return options.length > 0 ? options : null;
}

function coerceQuestions(value: unknown): ExtractedQuestion[] {
  if (!Array.isArray(value)) return [];
  const out: ExtractedQuestion[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    let text = asString(rec.text ?? rec.question ?? rec.prompt);
    if (!text) {
      const parts = [asString(rec.stem), asString(rec.body)].filter(Boolean);
      text = parts.join(' ').trim();
    }
    if (text.length < 5) continue;
    const options = coerceOptions(rec.options ?? rec.choices);
    out.push({
      text,
      questionType: coerceType(rec.type ?? rec.questionType, options ?? []),
      options,
      answer: asString(rec.answer ?? rec.correctAnswer),
      points: coercePoints(rec.points ?? rec.marks),
      topic: asString(rec.topic),
    });
  }
  return out;
}

function coerceExam(value: unknown): Partial<ExamMeta> {
  if (!value || typeof value !== 'object') return {};
  const rec = value as Record<string, unknown>;
  return {
    subject: asString(rec.subject),
    classLevel: asString(
      rec.classLevel ?? rec.class ?? rec.level ?? rec.grade ?? rec.form,
    ),
    title: asString(rec.title ?? rec.exam ?? rec.paper),
  };
}

function mergeExam(target: ExamMeta, incoming: Partial<ExamMeta>) {
  if (!target.subject && incoming.subject) target.subject = incoming.subject;
  if (!target.classLevel && incoming.classLevel) target.classLevel = incoming.classLevel;
  if (!target.title && incoming.title) target.title = incoming.title;
}

function buildPrompt(chunk: string, maxQuestions: number): string {
  return `You extract exam questions and exam metadata from the text of a school exam paper (typically Tanzanian, English or Swahili).

Return ONLY a JSON object with this exact shape:
{"exam":{"subject":"...","classLevel":"...","title":"..."},"questions":[{"text":"...","type":"Multiple Choice|True/False|Short Answer|Essay","options":["A. ...","B. ..."],"answer":"...","points":2,"topic":"..."}]}

Metadata rules:
- "subject": the subject of the paper (e.g. "Biology", "Mathematics", "Kiswahili", "History"). Detect it from the title, header or the nature of the questions. Use "" only if truly impossible.
- "classLevel": the class/form/grade/standard shown in the header (e.g. "Form 3", "Class 5", "Grade 7", "Darasa la 6"). Use "" if absent.
- "title": the exam title/name from the header (e.g. "Midterm Examination 2025"). Use "" if absent.

Question rules:
- One entry per numbered question. Include sub-parts (a), (b), (i), (ii) inside "text".
- Do NOT include the exam header, instructions, section titles, or page numbers as questions.
- If the question has lettered options (A-D / (a)-(d)), copy them verbatim into "options" and use type "Multiple Choice".
- "answer" is only the printed answer when an answer key or marking scheme is present. Never guess. Use "" otherwise.
- "points": use the printed marks when shown (e.g. "(2 marks)" -> 2), otherwise 0.
- "topic": a short topic label inferred from the question (e.g. "Cell Biology", "Algebra"), otherwise "".
- Return at most ${maxQuestions} questions.
- Never invent questions that are not in the text.

EXAM TEXT:
"""
${chunk}
"""`;
}

const SUBJECT_WORDS = [
  'Mathematics', 'Basic Mathematics', 'Additional Mathematics', 'Biology', 'Chemistry',
  'Physics', 'English', 'Kiswahili', 'Geography', 'History', 'Civics', 'Commerce',
  'Book Keeping', 'Bookkeeping', 'Accounts', 'Agriculture', 'Economics', 'ICT',
  'Computer Science', 'Information Technology', 'Business Studies', 'Science',
  'Social Studies', 'Religious Education', 'CRE', 'CSE', 'Literature',
];

/** Best-effort metadata detection used by the heuristic fallback. */
function heuristicExam(text: string): ExamMeta {
  const header = text.slice(0, 1200);
  const lower = header.toLowerCase();

  let subject = '';
  for (const word of SUBJECT_WORDS) {
    if (lower.includes(word.toLowerCase())) {
      subject = word;
      break;
    }
  }

  let classLevel = '';
  const classMatch = header.match(
    /\b(form|class|grade|standard|darasa)\s*(?:la\s*)?([ivxlcdm]+|\d{1,2})\b/i,
  );
  if (classMatch) {
    const kind = classMatch[1].toLowerCase();
    const value = classMatch[2].toUpperCase();
    const label =
      kind === 'form' ? 'Form' :
      kind === 'darasa' ? 'Darasa' :
      kind === 'grade' ? 'Grade' :
      kind === 'standard' ? 'Standard' :
      'Class';
    classLevel = `${label} ${value}`;
  }

  const titleLine = header
    .split('\n')
    .map((line) => line.trim())
    .find((line) => /exam|examination|test|paper|mtihani/i.test(line));

  return { subject, classLevel, title: titleLine ? titleLine.slice(0, 160) : '' };
}

/** Deterministic fallback used when no model is configured/reachable. */
function heuristicParse(text: string): ExtractedQuestion[] {
  const lines = text.split('\n');
  const out: ExtractedQuestion[] = [];

  type Draft = { lines: string[]; options: string[]; answer: string; points: number };
  let current: Draft | null = null;

  const flush = () => {
    if (!current) return;
    const body = current.lines.join('\n').trim();
    if (body.length >= 5) {
      out.push({
        text: body,
        questionType: current.options.length >= 2 ? 'Multiple Choice' : 'Short Answer',
        options: current.options.length >= 2 ? current.options : null,
        answer: current.answer,
        points: current.points,
        topic: '',
      });
    }
    current = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (current) current.lines.push('');
      continue;
    }

    const answerMatch = line.match(/^(?:answer|ans|jibu)\s*[:\-]\s*(.+)$/i);
    if (answerMatch && current) {
      current.answer = answerMatch[1].trim();
      continue;
    }

    const optionMatch = line.match(/^\(?([A-Da-d])[).]\s+(.+)$/);
    const questionMatch = line.match(/^(\d{1,3})[.)]\s+(.+)$/);

    if (questionMatch) {
      flush();
      current = { lines: [questionMatch[2].trim()], options: [], answer: '', points: 0 };
      continue;
    }

    if (!current) continue;

    if (optionMatch) {
      current.options.push(`${optionMatch[1].toUpperCase()}. ${optionMatch[2].trim()}`);
      continue;
    }

    const marksMatch = line.match(/\((\d{1,3})\s*marks?\)/i);
    if (marksMatch) current.points = Math.max(current.points, Number(marksMatch[1]));

    current.lines.push(line);
  }
  flush();

  return out.filter((q) => q.text.length >= 5);
}

function dedupe(questions: ExtractedQuestion[]): ExtractedQuestion[] {
  const seen = new Set<string>();
  const out: ExtractedQuestion[] = [];
  for (const q of questions) {
    const key = q.text.toLowerCase().replace(/\s+/g, ' ').slice(0, 160);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(q);
  }
  return out;
}

async function parseWithModel(
  text: string,
  tag: string,
): Promise<{ questions: ExtractedQuestion[]; exam: Partial<ExamMeta>; llm: LlmResult | null }> {
  const llm = await callSmallModel(buildPrompt(text, MAX_EXTRACTED_QUESTIONS), {
    json: true,
    temperature: 0.1,
    tag,
    timeoutMs: 120_000,
  });
  if (!llm) return { questions: [], exam: {}, llm: null };

  const parsed = parseJsonSafe(llm.text);
  if (!parsed) return { questions: [], exam: {}, llm };

  const raw = parsed.questions ?? parsed.items ?? parsed.data;
  const exam = coerceExam(parsed.exam ?? parsed.metadata ?? parsed.paper);
  return { questions: coerceQuestions(raw), exam, llm };
}

/** Read text from the PDF, OCRing it first when the text layer is missing. */
async function readDocumentText(buffer: Buffer): Promise<{ text: string; usedOcr: boolean }> {
  let text = normaliseText(await extractPdfText(buffer).catch(() => ''));
  if (text.length >= MIN_TEXT_FOR_LAYER) return { text, usedOcr: false };

  try {
    const searchable = await ocrPdf(buffer, 'eng', { timeoutMs: 300_000 });
    const ocrText = normaliseText(await extractPdfText(searchable));
    if (ocrText.length > text.length) text = ocrText;
    return { text, usedOcr: true };
  } catch (err) {
    console.warn('[question-extract] OCR fallback failed:', err);
    return { text, usedOcr: false };
  }
}

export async function extractQuestionsFromPdf(buffer: Buffer): Promise<ExtractQuestionsResult> {
  const { text, usedOcr } = await readDocumentText(buffer);

  if (!text || text.length < 20) {
    throw new Error(
      'No readable text found in this PDF. If it is a scan, make sure the pages are clear and try again.',
    );
  }

  const { chunks, truncated } = chunkText(text);
  const collected: ExtractedQuestion[] = [];
  const exam: ExamMeta = { subject: '', classLevel: '', title: '' };
  let provider: string | null = null;
  let model: string | null = null;

  for (let i = 0; i < chunks.length; i++) {
    const tag = chunks.length > 1 ? `question-extract-${i + 1}` : 'question-extract';
    const { questions, exam: chunkExam, llm } = await parseWithModel(chunks[i], tag);
    if (llm) {
      provider = llm.provider;
      model = llm.model;
    }
    mergeExam(exam, chunkExam);
    const usable = questions.length > 0 ? questions : heuristicParse(chunks[i]);
    collected.push(...usable);
    if (collected.length >= MAX_EXTRACTED_QUESTIONS) break;
  }

  const questions = dedupe(collected).slice(0, MAX_EXTRACTED_QUESTIONS);
  if (questions.length === 0) {
    throw new Error('No questions could be detected in this PDF. Try a clearer scan or a text-based PDF.');
  }

  // Fill anything the model could not detect with the deterministic guess.
  const guessed = heuristicExam(text);
  if (!exam.subject) exam.subject = guessed.subject;
  if (!exam.classLevel) exam.classLevel = guessed.classLevel;
  if (!exam.title) exam.title = guessed.title;

  return {
    questions,
    exam,
    provider,
    model,
    usedOcr,
    textLength: text.length,
    truncated,
  };
}
