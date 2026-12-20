import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AdminNav } from '@/components/dashboard/AdminNav';
import { AdminOwnerActions } from '@/components/dashboard/admin-owner-actions';
import { AdminClaimActions } from '@/components/dashboard/admin-claim-actions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export const dynamic = 'force-dynamic';

export default async function AdminOwnersPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/sign-in');
  if (user.role !== 'ADMIN') redirect('/dashboard');

  const [claimed, pendingClaims] = await Promise.all([
    prisma.school.findMany({
      where: { ownerId: { not: null } },
      orderBy: { claimedAt: 'desc' },
      select: {
        id: true, slug: true, name: true, region: true, ownerVerified: true, claimedAt: true,
        ratingAvg: true, ratingCount: true,
        owner: { select: { name: true, email: true } },
      },
    }),
    prisma.schoolClaim.findMany({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true, role: true, workEmail: true, phone: true, note: true, evidenceUrl: true,
        emailVerified: true, createdAt: true,
        school: { select: { name: true, slug: true, region: true, website: true, ownerId: true } },
        user: { select: { name: true, email: true } },
      },
    }),
  ]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="font-display font-bold text-3xl text-foreground">School Owners</h1>
        <p className="text-muted-foreground mt-1">Review claimed school profiles, verify owners, or remove a claim.</p>
      </div>

      <AdminNav />

      <Card>
        <CardHeader>
          <CardTitle>Ownership claims to review ({pendingClaims.length})</CardTitle>
          <CardDescription>
            Applicants submitted these through <span className="font-mono text-xs">/owner/claim</span>. Approving links the school to their account and marks the owner verified.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {pendingClaims.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No claims are waiting for review.</p>
          ) : (
            <div className="space-y-3">
              {pendingClaims.map((c) => (
                <div key={c.id} className="rounded-xl border border-border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={`/schools/school/${c.school.slug}`} className="font-semibold text-foreground hover:text-primary">
                        {c.school.name}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {c.school.region}
                        {c.school.website ? <> · website: {c.school.website}</> : ' · no website on file'}
                        {c.school.ownerId ? ' · already has an owner' : ''}
                      </p>
                    </div>
                    <AdminClaimActions claimId={c.id} />
                  </div>
                  <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
                    <div className="flex gap-1.5">
                      <dt className="text-muted-foreground">Applicant:</dt>
                      <dd className="font-medium">{c.user.name || '—'} <span className="text-muted-foreground">({c.user.email})</span></dd>
                    </div>
                    <div className="flex gap-1.5">
                      <dt className="text-muted-foreground">Role:</dt>
                      <dd className="font-medium">{c.role || '—'}</dd>
                    </div>
                    <div className="flex gap-1.5">
                      <dt className="text-muted-foreground">Work email:</dt>
                      <dd className="font-medium">{c.workEmail}</dd>
                    </div>
                    <div className="flex gap-1.5">
                      <dt className="text-muted-foreground">Phone:</dt>
                      <dd className="font-medium">{c.phone || '—'}</dd>
                    </div>
                    <div className="flex gap-1.5 sm:col-span-2">
                      <dt className="text-muted-foreground">Email proof:</dt>
                      <dd className="font-medium">{c.emailVerified ? 'Verified ✅' : 'Not verified'}</dd>
                    </div>
                    {c.evidenceUrl && (
                      <div className="flex gap-1.5 sm:col-span-2">
                        <dt className="text-muted-foreground">Evidence:</dt>
                        <dd><a className="text-primary underline" href={c.evidenceUrl} target="_blank" rel="noopener noreferrer">Open proof link</a></dd>
                      </div>
                    )}
                    {c.note && (
                      <div className="flex gap-1.5 sm:col-span-2">
                        <dt className="text-muted-foreground">Note:</dt>
                        <dd>{c.note}</dd>
                      </div>
                    )}
                    <div className="flex gap-1.5 sm:col-span-2">
                      <dt className="text-muted-foreground">Submitted:</dt>
                      <dd>{c.createdAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Claimed schools ({claimed.length})</CardTitle>
          <CardDescription>Every profile currently linked to a school-owner account.</CardDescription>
        </CardHeader>
        <CardContent>
          {claimed.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No schools have been claimed yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-3">School</th>
                    <th className="py-2 pr-3">Owner</th>
                    <th className="py-2 pr-3">Rating</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {claimed.map((s) => (
                    <tr key={s.id} className="border-b last:border-0 align-top">
                      <td className="py-3 pr-3">
                        <Link href={`/schools/school/${s.slug}`} className="font-semibold text-foreground hover:text-primary">{s.name}</Link>
                        <div className="text-xs text-muted-foreground">{s.region}</div>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-medium">{s.owner?.name || '—'}</div>
                        <div className="text-xs text-muted-foreground">{s.owner?.email}</div>
                      </td>
                      <td className="py-3 pr-3">
                        {s.ratingCount > 0 ? <>★ {s.ratingAvg.toFixed(1)} <span className="text-muted-foreground">({s.ratingCount})</span></> : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="py-3 pr-3">
                        {s.ownerVerified ? (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">Verified</span>
                        ) : (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">Pending</span>
                        )}
                      </td>
                      <td className="py-3">
                        <AdminOwnerActions schoolId={s.id} verified={s.ownerVerified} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}