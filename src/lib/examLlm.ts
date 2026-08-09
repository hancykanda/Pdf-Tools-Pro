/**
 * Unified small-model caller for Exam Editor.
 *
 * Strategy (per product spec):
 *  - PRIMARY: Groq `llama-3.1-8b-instant` (small, free-tier)
 *  - FALLBACK: Gemini `gemini-3.1-flash-lite` when Groq is unavailable,
 *    errors, or returns a 429/rate-limit.
 *
 * Every call logs which provider/model actually handled the request. We keep
 * every request on the small free-tier models — large workloads are split into
 * smaller calls by the caller, never routed to a bigger model.
 */
import { generateWithGroq, GROQ_MODEL } from './groq';
import { generateWithGemini } from './gemini';
import { getGroqApiKey, getGeminiApiKey, getGroqEnabled, getGeminiEnabled } from './settings';

export const GEMINI_FALLBACK_MODEL = 'gemini-3.1-flash-lite';

export type LlmProvider = 'groq' | 'gemini';

export interface LlmResult {
  text: string;
  provider: LlmProvider;
  model: string;
}

export interface CallOptions {
  json?: boolean;
  temperature?: number;
  /** Tag for logs (e.g. 'header-extract'). */
  tag?: string;
  timeoutMs?: number;
}

function logProvider(tag: string | undefined, provider: LlmProvider, model: string) {
  console.log(`[exam-editor] LLM (${tag ?? 'extract'}) handled by ${provider}/${model}`);
}

function isRateLimit(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /429|rate.?limit|Too Many Requests|RESOURCE_EXHAUSTED/i.test(msg);
}

/**
 * Call the small model with Groq-first, Gemini-fallback. Never throws for
 * model/provider failures — the caller decides how to degrade. Returns null on
 * total failure.
 */
export async function callSmallModel(prompt: string, opts: CallOptions = {}): Promise<LlmResult | null> {
  const tag = opts.tag ?? 'extract';

  const groqEnabled = await getGroqEnabled();
  const groqKey = (await getGroqApiKey()).trim();
  if (groqEnabled && groqKey) {
    try {
      const text = await generateWithGroq(prompt, {
        model: GROQ_MODEL,
        json: opts.json,
        temperature: opts.temperature,
        timeoutMs: opts.timeoutMs,
      });
      logProvider(tag, 'groq', GROQ_MODEL);
      return { text, provider: 'groq', model: GROQ_MODEL };
    } catch (err) {
      if (!isRateLimit(err)) {
        console.warn(`[exam-editor] Groq failed (${tag}), falling back to Gemini:`, err);
      } else {
        console.warn(`[exam-editor] Groq rate-limited (${tag}), falling back to Gemini.`);
      }
    }
  } else if (!groqEnabled) {
    console.warn(`[exam-editor] Groq disabled by admin; skipping (${tag}).`);
  }

  const geminiEnabled = await getGeminiEnabled();
  const geminiKey = (await getGeminiApiKey()).trim();
  if (geminiEnabled && geminiKey) {
    try {
      const text = await generateWithGemini(prompt, undefined, GEMINI_FALLBACK_MODEL);
      logProvider(tag, 'gemini', GEMINI_FALLBACK_MODEL);
      return { text, provider: 'gemini', model: GEMINI_FALLBACK_MODEL };
    } catch (err) {
      console.error(`[exam-editor] Gemini fallback also failed (${tag}):`, err);
      return null;
    }
  } else if (!geminiEnabled) {
    console.warn(`[exam-editor] Gemini disabled by admin; skipping (${tag}).`);
  }

  console.error(`[exam-editor] No AI provider available (${tag}).`);
  return null;
}

export interface HeaderFields {
  school_name: string;
  exam_title: string;
  subject: string;
  class_or_form: string;
  date: string;
  time_duration: string;
  instructions: string;
}

export const EMPTY_HEADER_FIELDS: HeaderFields = {
  school_name: '',
  exam_title: '',
  subject: '',
  class_or_form: '',
  date: '',
  time_duration: '',
  instructions: '',
};

function coerceFields(value: unknown): HeaderFields {
  const v = (value ?? {}) as Record<string, unknown>;
  const str = (x: unknown) => (typeof x === 'string' ? x.trim() : '');
  return {
    school_name: str(v.school_name),
    exam_title: str(v.exam_title),
    subject: str(v.subject),
    class_or_form: str(v.class_or_form),
    date: str(v.date),
    time_duration: str(v.time_duration),
    instructions: str(v.instructions),
  };
}

/** Strip ```json fences and parse; returns null on failure. */
export function parseJsonSafe(raw: string): Record<string, unknown> | null {
  let t = raw.trim();
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) t = fence[1].trim();
  // Grab the outermost {...} in case the model added prose.
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) t = t.slice(start, end + 1);
  try {
    return JSON.parse(t) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/**
 * Send raw OCR header text to the small model and return structured fields.
 * On any failure returns EMPTY_HEADER_FIELDS (manual entry fallback) plus the
 * provider that was attempted.
 */
export async function extractHeaderFields(
  rawText: string,
): Promise<{ fields: HeaderFields; provider: LlmProvider | null; model: string | null }> {
  const prompt = `You are extracting metadata from the header of a Tanzanian school exam paper.
Below is OCR text from the top of the exam's first page. Return ONLY a JSON object with these exact keys:
- school_name
- exam_title
- subject
- class_or_form
- date
- time_duration
- instructions

Rules:
- Use an empty string "" for any field that is NOT present in the text. Do NOT invent or guess values.
- "class_or_form" is the class/grade/form (e.g. "Form Four", "Class 6", "Grade 7").
- "time_duration" is the allowed writing time if present (e.g. "2:30 Hours").
- "instructions" is any general instruction text to candidates (e.g. "This paper consists of sections A and B...").
- Preserve the original wording and spelling from the text.

OCR TEXT:
"""
${rawText}
"""`;

  const res = await callSmallModel(prompt, { json: true, tag: 'header-extract', temperature: 0.1 });
  if (!res) {
    return { fields: EMPTY_HEADER_FIELDS, provider: null, model: null };
  }
  const parsed = parseJsonSafe(res.text);
  return {
    fields: parsed ? coerceFields(parsed) : EMPTY_HEADER_FIELDS,
    provider: res.provider,
    model: res.model,
  };
}
