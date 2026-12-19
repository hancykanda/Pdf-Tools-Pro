/**
 * Shared helpers for the student practice quizzes.
 */

export const STUDENT_LEVELS = ['Std 7', 'Form 2', 'Form 4', 'Form 6'] as const;
export type StudentLevel = (typeof STUDENT_LEVELS)[number];

export function parseOptions(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map((v) => String(v).trim()).filter(Boolean);
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.map((v) => String(v).trim()).filter(Boolean);
    if (typeof parsed === 'string' && parsed.trim()) return [parsed.trim()];
  } catch {
    /* fall through */
  }
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function normalizeAnswer(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').replace(/[.;]+$/, '').trim();
}

function optionLetter(option: string): string {
  const match = option.match(/^\s*([A-Za-z])[.)]\s*/);
  return match ? match[1].toUpperCase() : '';
}

function optionBody(option: string): string {
  return option.replace(/^\s*[A-Za-z][.)]\s*/, '').trim();
}

/** True when the selected answer matches the stored answer for a question. */
export function isAnswerCorrect(
  selected: string,
  answer: string | null | undefined,
  options: string[],
): boolean {
  const chosen = normalizeAnswer(selected);
  const expected = normalizeAnswer(answer ?? '');
  if (!chosen || !expected) return false;
  if (chosen === expected) return true;

  for (const option of options) {
    const letter = optionLetter(option).toLowerCase();
    const body = normalizeAnswer(optionBody(option));
    const full = normalizeAnswer(option);
    const optionMatches = chosen === full || chosen === body || (letter && chosen === letter);

    if (!optionMatches) continue;
    // The selected option is this one — is it the stored answer?
    if (expected === full || expected === body) return true;
    if (letter && (expected === letter || expected === `${letter}.` || expected === `${letter})`)) {
      return true;
    }
    if (letter && (expected.startsWith(`${letter}.`) || expected.startsWith(`${letter})`))) {
      const rest = expected.replace(/^[a-z][.)]?\s*/, '');
      if (rest && (body.startsWith(rest) || rest.startsWith(body))) return true;
    }
  }

  // Free-text answer: accept a close, contained match.
  if (expected.length >= 3 && (chosen.includes(expected) || expected.includes(chosen))) {
    return true;
  }
  return false;
}
