import { getCurrentUser } from '@/lib/auth';
import { fetchStandard4, fetchForm2, upsertStandard4, upsertForm2 } from '@/lib/necta/source';

export const dynamic = 'force-dynamic';

const buckets = new Map<string, { count: number; reset: number }>();
function rateLimit(key: string, limit = 5, windowMs = 60_000) {
  const now = Date.now();
  const entry = buckets.get(key);
  if (!entry || now > entry.reset) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    return Response.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!rateLimit(`necta-ingest:${ip}`, 5, 60_000)) {
    return Response.json({ ok: false, error: 'Too many ingestion attempts' }, { status: 429 });
  }

  const body = (await request.json().catch(() => ({}))) as { year?: number; exam?: string };
  const year = body.year ?? 2025;
  const exam = body.exam ?? 'both';

  try {
    let standard4 = 0;
    let form2 = 0;
    if (exam === 'standard-4' || exam === 'both') {
      const rows = await fetchStandard4(year);
      standard4 = await upsertStandard4(rows);
    }
    if (exam === 'form-2' || exam === 'both') {
      const rows = await fetchForm2(year);
      form2 = await upsertForm2(rows);
    }
    return Response.json({ ok: true, ingested: { standard4, form2 }, year });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : 'Ingestion failed' },
      { status: 502 },
    );
  }
}
