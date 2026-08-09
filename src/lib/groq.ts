/**
 * Minimal Groq chat-completion client (OpenAI-compatible API).
 *
 * Used as the PRIMARY small-model provider for Exam Editor header extraction.
 * Model default: `llama-3.1-8b-instant` (small, free-tier). The API key is
 * resolved from admin settings first, with the GROQ_API_KEY env var as a
 * fallback. Throws on non-2xx so callers can fall back to Gemini.
 */
import { getGroqApiKey } from './settings';

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

export const GROQ_MODEL = 'llama-3.1-8b-instant';

export interface GroqOptions {
  model?: string;
  json?: boolean;
  temperature?: number;
  timeoutMs?: number;
  /** Override the resolved API key (mainly for tests). */
  apiKey?: string;
}

export async function generateWithGroq(
  prompt: string,
  opts: GroqOptions = {},
): Promise<string> {
  const apiKey = (opts.apiKey ?? (await getGroqApiKey())).trim();
  if (!apiKey) throw new Error('GROQ_API_KEY is not set');

  const model = opts.model || GROQ_MODEL;

  const body: Record<string, unknown> = {
    model,
    messages: [{ role: 'user', content: prompt }],
    temperature: opts.temperature ?? 0.2,
  };
  if (opts.json) {
    body.response_format = { type: 'json_object' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 60_000);

  try {
    const res = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Groq ${res.status}: ${text.slice(0, 300)}`);
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    return data.choices?.[0]?.message?.content ?? '';
  } finally {
    clearTimeout(timer);
  }
}
