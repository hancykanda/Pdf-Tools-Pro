import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Search, MapPin, ArrowLeft } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { ClaimButton } from '@/components/owner/ClaimButton';

export default async function OwnerClaimPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect('/sign-in');

  const { q } = await searchParams;
  const query = (q || '').trim();
  const schools = query
    ? await prisma.school.findMany({
        where: {
          published: true,
          OR: [
            { name: { contains: query } },
            { region: { contains: query } },
            { district: { contains: query } },
          ],
        },
        orderBy: { name: 'asc' },
        take: 25,
        select: { id: true, slug: true, name: true, type: true, region: true, district: true, ownerId: true },
      })
    : [];

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/owner" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-[#0f6b46]">
        <ArrowLeft className="h-4 w-4" /> Back to overview
      </Link>
      <h1 className="font-display text-2xl font-bold text-slate-900">Claim your school</h1>
      <p className="mt-1 text-slate-600">Search the directory by name, region or district, then claim your listing.</p>

      <form action="/owner/claim" method="get" className="mt-5 flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            name="q"
            defaultValue={query}
            placeholder="e.g. Abbey Secondary, Mwanza…"
            className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-[#0f6b46] focus:outline-none"
          />
        </div>
        <button className="rounded-lg bg-[#0f6b46] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b5436]">Search</button>
      </form>

      <div className="mt-6 space-y-2">
        {query && schools.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
            No schools match “{query}”.
          </p>
        )}
        {schools.map((s) => (
          <div key={s.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <div className="min-w-0">
              <p className="truncate font-semibold text-slate-900">{s.name}</p>
              <p className="flex items-center gap-1 text-sm text-slate-500">
                <MapPin className="h-3.5 w-3.5" /> {s.type} · {s.region}{s.district ? `, ${s.district}` : ''}
              </p>
            </div>
            {s.ownerId ? (
              <span className="whitespace-nowrap rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">Already claimed</span>
            ) : (
              <ClaimButton slug={s.slug} name={s.name} />
            )}
          </div>
        ))}
        {!query && (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
            Start typing your school name above to find it.
          </p>
        )}
      </div>
    </div>
  );
}