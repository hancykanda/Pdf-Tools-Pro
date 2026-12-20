import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Search, MapPin, ArrowLeft, ShieldCheck, Mail, Clock, BadgeCheck } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { ClaimButton } from '@/components/owner/ClaimButton';

export const dynamic = 'force-dynamic';

export default async function OwnerClaimPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; verify_error?: string; email_verified?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect('/sign-in');

  const { q, verify_error, email_verified } = await searchParams;
  const query = (q || '').trim();

  const [schools, pendingClaims, owned] = await Promise.all([
    query
      ? prisma.school.findMany({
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
          select: { slug: true, name: true, type: true, region: true, district: true, ownerId: true, website: true },
        })
      : Promise.resolve([]),
    prisma.schoolClaim.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { id: true, status: true, createdAt: true, reviewerNote: true, emailVerified: true, school: { select: { name: true, slug: true } } },
    }),
    prisma.school.findFirst({ where: { ownerId: user.id }, select: { name: true, slug: true } }),
  ]);

  const canClaim = !owned;

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/owner" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#8a6b7b] hover:text-[#5c0632]">
        <ArrowLeft className="h-4 w-4" /> Back to overview
      </Link>
      <h1 className="font-display text-2xl font-bold text-[#2a0a1a]">Claim your school</h1>
      <p className="mt-1 text-[#5c2a45]">Search the directory by name, region or district, then request ownership of your listing.</p>

      {email_verified && (
        <p className="mt-4 rounded-xl border border-[#c8a45c]/40 bg-[#fdf6e7] p-3 text-sm text-[#6b4a1f]">
          Email confirmed. A matching school domain is approved immediately; other claims go to our review queue.
        </p>
      )}
      {verify_error && (
        <p className="mt-4 rounded-xl border border-[#e3b7c4] bg-[#fdf1f4] p-3 text-sm text-[#9b1c45]">
          That verification link could not be used ({verify_error}). Request a fresh claim below.
        </p>
      )}

      {owned && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#c8a45c]/40 bg-[#fdf6e7] p-4 text-sm text-[#6b4a1f]">
          <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#b8913f]" />
          <p>You already manage <strong>{owned.name}</strong>. Contact support if you need to transfer or add another school.</p>
        </div>
      )}

      {/* How verification works */}
      <div className="mt-5 rounded-2xl border border-[#ecd8e1] bg-white p-5">
        <p className="flex items-center gap-2 text-sm font-bold text-[#2a0a1a]">
          <ShieldCheck className="h-4 w-4 text-[#c8a45c]" /> How ownership verification works
        </p>
        <ol className="mt-3 grid gap-3 sm:grid-cols-3">
          <li className="rounded-xl bg-[#fdf9fb] p-3">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#5c0632] text-xs font-bold text-white">1</span>
            <p className="mt-2 text-xs font-semibold text-[#2a0a1a]">School email</p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#8a6b7b]">Use an address on the school’s own domain (e.g. you@school.ac.tz).</p>
          </li>
          <li className="rounded-xl bg-[#fdf9fb] p-3">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#5c0632] text-xs font-bold text-white">2</span>
            <p className="mt-2 text-xs font-semibold text-[#2a0a1a]">Instant check</p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#8a6b7b]">If the domain matches the school website, ownership is approved immediately.</p>
          </li>
          <li className="rounded-xl bg-[#fdf9fb] p-3">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#5c0632] text-xs font-bold text-white">3</span>
            <p className="mt-2 text-xs font-semibold text-[#2a0a1a]">Manual review</p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#8a6b7b]">No school email? We review your role and details by hand — usually within 1–2 days.</p>
          </li>
        </ol>
      </div>

      {pendingClaims.length > 0 && (
        <div className="mt-5">
          <p className="text-xs font-bold uppercase tracking-wide text-[#8a6b7b]">Your claims</p>
          <div className="mt-2 space-y-2">
            {pendingClaims.map((c) => (
              <div key={c.id} className="rounded-xl border border-[#ecd8e1] bg-white px-4 py-2.5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="truncate font-semibold text-[#2a0a1a]">{c.school.name}</span>
                  <span className="flex shrink-0 items-center gap-2 text-xs">
                    {c.emailVerified && <span className="text-[#1f7a4d]">Email verified</span>}
                    {c.status === 'APPROVED' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#eaf6ee] px-2.5 py-1 text-xs font-semibold text-[#1f7a4d]">
                        <BadgeCheck className="h-3.5 w-3.5" /> Approved
                      </span>
                    ) : c.status === 'REJECTED' ? (
                      <span className="rounded-full bg-[#fdecef] px-2.5 py-1 text-xs font-semibold text-[#b0243f]">Not approved</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#fdf6e7] px-2.5 py-1 text-xs font-semibold text-[#8a6a25]">
                        <Clock className="h-3.5 w-3.5" /> Under review
                      </span>
                    )}
                  </span>
                </div>
                {c.reviewerNote && (
                  <p className="mt-1.5 text-xs text-[#8a6b7b]">Reviewer: {c.reviewerNote}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <form action="/owner/claim" method="get" className="mt-5 flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#b08d9e]" />
          <input
            name="q"
            defaultValue={query}
            placeholder="e.g. Abbey Secondary, Mwanza…"
            className="w-full rounded-lg border border-[#dcc3cf] bg-white py-2.5 pl-9 pr-3 text-sm text-[#2a0a1a] focus:border-[#5c0632] focus:outline-none focus:ring-2 focus:ring-[#5c0632]/15"
          />
        </div>
        <button className="rounded-lg bg-[#5c0632] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#450425]">Search</button>
      </form>

      <div className="mt-6 space-y-2">
        {query && schools.length === 0 && (
          <p className="rounded-xl border border-dashed border-[#dcc3cf] bg-white p-8 text-center text-[#8a6b7b]">
            No schools match “{query}”.
          </p>
        )}
        {schools.map((s) => (
          <div key={s.slug} className="rounded-xl border border-[#ecd8e1] bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-semibold text-[#2a0a1a]">{s.name}</p>
                <p className="flex items-center gap-1 text-sm text-[#8a6b7b]">
                  <MapPin className="h-3.5 w-3.5 shrink-0" /> {s.type} · {s.region}{s.district ? `, ${s.district}` : ''}
                </p>
              </div>
              {s.ownerId ? (
                s.ownerId === user.id ? (
                  <span className="whitespace-nowrap rounded-full bg-[#eaf6ee] px-3 py-1 text-xs font-semibold text-[#1f7a4d]">Your school</span>
                ) : (
                  <span className="whitespace-nowrap rounded-full bg-[#f4eef1] px-3 py-1 text-xs font-semibold text-[#8a6b7b]">Already claimed</span>
                )
              ) : null}
            </div>
            {!s.ownerId && canClaim && (
              <div className="mt-3">
                <ClaimButton slug={s.slug} name={s.name} website={s.website} />
              </div>
            )}
          </div>
        ))}
        {!query && (
          <p className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#dcc3cf] bg-white p-8 text-center text-[#8a6b7b]">
            <Mail className="h-4 w-4" /> Start typing your school name above to find it.
          </p>
        )}
      </div>
    </div>
  );
}
