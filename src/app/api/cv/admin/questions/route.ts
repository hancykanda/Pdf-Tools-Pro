import { promises as fs } from 'node:fs';
import path from 'node:path';
import { getCurrentUser } from '@/lib/auth';
import { CV_COUNTRIES, CV_LOCALES, isCvCountry, isCvLocale } from '@/lib/cv/countries';
import { isJobSlug } from '@/lib/cv-interview/jobs';
import { validateInterviewFile } from '@/lib/cv-interview/validate';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CONTENT_ROOT = path.resolve(process.cwd(), 'content', 'cv', 'questions');

interface FileRef {
  country: string;
  locale: string;
  job: string;
}

function resolveQuestionPath(ref: FileRef): string | null {
  if (!isCvCountry(ref.country) || !isCvLocale(ref.locale) || !isJobSlug(ref.job)) {
    return null;
  }
  const dir = path.resolve(CONTENT_ROOT, ref.country, ref.locale);
  const abs = path.resolve(dir, `${ref.job}.json`);
  if (!abs.startsWith(CONTENT_ROOT + path.sep) || !abs.startsWith(dir + path.sep)) {
    return null;
  }
  return abs;
}

async function requireAdmin(): Promise<Response | null> {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (user.role !== 'ADMIN') {
    return Response.json({ error: 'Administrator access required' }, { status: 403 });
  }
  return null;
}

async function listFiles() {
  const files: { country: string; locale: string; job: string; size: number; updatedAt: string }[] = [];
  for (const country of CV_COUNTRIES) {
    for (const locale of CV_LOCALES) {
      const dir = path.join(CONTENT_ROOT, country, locale);
      let entries;
      try {
        entries = await fs.readdir(dir, { withFileTypes: true });
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code === 'ENOENT') continue;
        throw err;
      }
      for (const entry of entries) {
        if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
        const job = entry.name.slice(0, -'.json'.length);
        if (!isJobSlug(job)) continue;
        const full = path.join(dir, entry.name);
        try {
          const stat = await fs.stat(full);
          files.push({
            country,
            locale,
            job,
            size: stat.size,
            updatedAt: stat.mtime.toISOString(),
          });
        } catch {
          // File vanished between readdir and stat; skip it.
        }
      }
    }
  }
  files.sort((a, b) =>
    `${a.country}/${a.locale}/${a.job}`.localeCompare(`${b.country}/${b.locale}/${b.job}`),
  );
  return files;
}

function parseRef(params: URLSearchParams): FileRef {
  return {
    country: params.get('country') ?? '',
    locale: params.get('locale') ?? '',
    job: params.get('job') ?? '',
  };
}

export async function GET(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const url = new URL(request.url);
  if (url.searchParams.get('list') === '1') {
    try {
      const files = await listFiles();
      return Response.json({ files });
    } catch (err) {
      console.error('[cv-admin] failed to list question files', err);
      return Response.json({ error: 'Could not list question files' }, { status: 500 });
    }
  }

  const ref = parseRef(url.searchParams);
  const abs = resolveQuestionPath(ref);
  if (!abs) {
    return Response.json(
      {
        error: 'Valid country, locale and job query parameters are required',
        countries: CV_COUNTRIES,
        locales: CV_LOCALES,
      },
      { status: 400 },
    );
  }
  try {
    const raw = await fs.readFile(abs, 'utf8');
    return Response.json({ ...ref, data: JSON.parse(raw) as unknown });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') {
      return Response.json({ error: 'Question file not found' }, { status: 404 });
    }
    if (err instanceof SyntaxError) {
      return Response.json({ error: 'Stored question file is not valid JSON' }, { status: 500 });
    }
    console.error('[cv-admin] failed to read question file', err);
    return Response.json({ error: 'Could not read question file' }, { status: 500 });
  }
}

async function save(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Request body must be valid JSON' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return Response.json({ error: 'Request body must be an object' }, { status: 400 });
  }
  const record = body as Record<string, unknown>;
  const result = validateInterviewFile(record.country, record.locale, record.job, record.data);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: 400 });
  }
  const ref = {
    country: result.data.country,
    locale: result.data.locale,
    job: result.data.job,
  };
  const abs = resolveQuestionPath(ref);
  if (!abs) {
    return Response.json({ error: 'Invalid file path' }, { status: 400 });
  }
  try {
    await fs.mkdir(path.dirname(abs), { recursive: true });
    const serialized = `${JSON.stringify(result.data, null, 2)}\n`;
    await fs.writeFile(abs, serialized, 'utf8');
    return Response.json({ ok: true, ...ref, data: result.data });
  } catch (err) {
    console.error('[cv-admin] failed to write question file', err);
    return Response.json({ error: 'Could not save question file' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  return save(request);
}

export async function POST(request: Request) {
  return save(request);
}

export async function DELETE(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const url = new URL(request.url);
  let ref = parseRef(url.searchParams);
  if (!ref.country || !ref.locale || !ref.job) {
    try {
      const body = (await request.json()) as Record<string, unknown>;
      if (body && typeof body === 'object') {
        ref = {
          country: typeof body.country === 'string' ? body.country : ref.country,
          locale: typeof body.locale === 'string' ? body.locale : ref.locale,
          job: typeof body.job === 'string' ? body.job : ref.job,
        };
      }
    } catch {
      // No JSON body; rely on query parameters.
    }
  }

  const abs = resolveQuestionPath(ref);
  if (!abs) {
    return Response.json(
      { error: 'Valid country, locale and job are required', countries: CV_COUNTRIES, locales: CV_LOCALES },
      { status: 400 },
    );
  }
  try {
    await fs.unlink(abs);
    return Response.json({ ok: true, deleted: ref });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') {
      return Response.json({ error: 'Question file not found' }, { status: 404 });
    }
    console.error('[cv-admin] failed to delete question file', err);
    return Response.json({ error: 'Could not delete question file' }, { status: 500 });
  }
}
