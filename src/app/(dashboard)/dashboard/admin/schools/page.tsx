import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BadgeCheck, Search } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AdminNav } from '@/components/dashboard/AdminNav';
import { AdminSchoolTrustActions } from '@/components/dashboard/admin-school-trust-actions';
import { AdminSponsorshipActions } from '@/components/dashboard/admin-sponsorship-actions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export const dynamic = 'force-dynamic';

export default async function AdminSchoolsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect('/sign-in');
  if (user.role !== 'ADMIN') redirect('/dashboard');

  const { q, page: pageParam } = await searchParams;
  const query = (q ?? '').trim();
  const page = Math.max(1, Number(pageParam) || 1);
  const perPage = 25;

  const where = query
    ? {
        OR: [
          { name: { contains: query } },
          { region: { contains: query } },
          { district: { contains: query } },
        ],
      }
    : {};

  const [schools, total, verifiedCount, sponsoredCount, sponsorshipRequests] = await Promise.all([
    prisma.school.findMany({
      where,
      orderBy: [{ verified: 'asc' }, { name: 'asc' }],
      skip: (page - 1) * perPage,
      take: perPage,
      select: {
        id: true, slug: true, name: true, type: true, region: true,
        verified: true, ownerVerified: true, sponsoredUntil: true,
        owner: { select: { name: true } },
      },
    }),
    prisma.school.count({ where }),
    prisma.school.count({ where: { verified: true } }),
    prisma.school.count({ where: { sponsoredUntil: { gt: new Date() } } }),
    prisma.schoolSponsorship.findMany({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'asc' },
      take: 50,
      select: {
        id: true, package: true, price: true, phone: true, note: true, createdAt: true,
        school: { select: { name: true, slug: true, region: true } },
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground">School trust and placement</h1>
        <p className="mt-1 text-muted-foreground">
          Grant verified badges and sponsored placement. Sponsored profiles are always labelled “Sponsored” on the site.
        </p>
      </div>

      <AdminNav />

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border bg-white p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Verified listings</p>
          <p className="font-display text-2xl font-bold">{verifiedCount}</p>
        </div>
        <div className="rounded-2xl border bg-white p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Active sponsorships</p>
          <p className="font-display text-2xl font-bold">{sponsoredCount}</p>
        </div>
        <div className="rounded-2xl border bg-white p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Schools matching</p>
          <p className="font-display text-2xl font-bold">{total}</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Sponsorship requests ({sponsorshipRequests.length})</CardTitle>
          <CardDescription>Approve only after mobile-money payment is confirmed. Approving starts the placement immediately.</CardDescription>
        </CardHeader>
        <CardContent>
          {sponsorshipRequests.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No sponsorship requests waiting.</p>
          ) : (
            <div className="space-y-3">
              {sponsorshipRequests.map((r) => (
                <div key={r.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border p-4">
                  <div className="min-w-0">
                    <Link href={`/schools/school/${r.school.slug}`} className="font-semibold text-foreground hover:text-primary">{r.school.name}</Link>
                    <p className="text-xs text-muted-foreground">
                      {r.school.region} · {r.package} days · {r.price ?? 'price not set'} · requested {r.createdAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                    </p>
                    {r.phone && <p className="text-xs text-muted-foreground">Phone: {r.phone}</p>}
                    {r.note && <p className="mt-1 text-sm">{r.note}</p>}
                  </div>
                  <AdminSponsorshipActions id={r.id} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Schools ({total})</CardTitle>
          <CardDescription>Only mark a listing verified after checking it against the school’s own records.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="mb-4 flex gap-2" action="/dashboard/admin/schools">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input name="q" defaultValue={query} placeholder="Search by school, region or district" className="pl-9" />
            </div>
            <button className="rounded-lg bg-[#5c0632] px-4 py-2 text-sm font-semibold text-white hover:bg-[#450425]">Search</button>
          </form>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3">School</th>
                  <th className="py-2 pr-3">Owner</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {schools.length === 0 ? (
                  <tr><td colSpan={4} className="py-8 text-center text-muted-foreground">No schools match that search.</td></tr>
                ) : schools.map((s) => (
                  <tr key={s.id} className="border-b last:border-0 align-top">
                    <td className="py-3 pr-3">
                      <Link href={`/schools/school/${s.slug}`} className="font-semibold text-foreground hover:text-primary">{s.name}</Link>
                      <div className="text-xs text-muted-foreground">{s.type} · {s.region}</div>
                    </td>
                    <td className="py-3 pr-3 text-xs text-muted-foreground">
                      {s.owner?.name ?? 'Unclaimed'}
                      {s.owner && s.ownerVerified && <span className="ml-1 text-emerald-700">· owner verified</span>}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex flex-wrap gap-1">
                        {s.verified && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                            <BadgeCheck className="h-3 w-3" /> Verified
                          </span>
                        )}
                        {s.sponsoredUntil && s.sponsoredUntil > new Date() && (
                          <span className="rounded-full bg-[#fdf6e7] px-2 py-0.5 text-xs font-semibold text-[#8a6a25]">
                            Sponsored to {s.sponsoredUntil.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                          </span>
                        )}
                        {!s.verified && !(s.sponsoredUntil && s.sponsoredUntil > new Date()) && (
                          <span className="text-xs text-muted-foreground">Standard</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3">
                      <AdminSchoolTrustActions
                        schoolId={s.id}
                        verified={s.verified}
                        sponsored={!!s.sponsoredUntil && s.sponsoredUntil > new Date()}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Page {page} of {totalPages}</span>
              <div className="flex gap-2">
                {page > 1 && <Link className="rounded-lg border px-3 py-1.5 font-semibold" href={`/dashboard/admin/schools?${new URLSearchParams({ ...(query ? { q: query } : {}), page: String(page - 1) })}`}>Previous</Link>}
                {page < totalPages && <Link className="rounded-lg border px-3 py-1.5 font-semibold" href={`/dashboard/admin/schools?${new URLSearchParams({ ...(query ? { q: query } : {}), page: String(page + 1) })}`}>Next</Link>}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}