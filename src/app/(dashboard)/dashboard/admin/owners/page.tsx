import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AdminNav } from '@/components/dashboard/AdminNav';
import { AdminOwnerActions } from '@/components/dashboard/admin-owner-actions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export const dynamic = 'force-dynamic';

export default async function AdminOwnersPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/sign-in');
  if (user.role !== 'ADMIN') redirect('/dashboard');

  const claimed = await prisma.school.findMany({
    where: { ownerId: { not: null } },
    orderBy: { claimedAt: 'desc' },
    select: {
      id: true, slug: true, name: true, region: true, ownerVerified: true, claimedAt: true,
      ratingAvg: true, ratingCount: true,
      owner: { select: { name: true, email: true } },
    },
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="font-display font-bold text-3xl text-foreground">School Owners</h1>
        <p className="text-muted-foreground mt-1">Review claimed school profiles, verify owners, or remove a claim.</p>
      </div>

      <AdminNav />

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