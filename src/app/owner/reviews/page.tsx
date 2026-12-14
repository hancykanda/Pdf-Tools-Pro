import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Star, ArrowLeft } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { ReplyBox } from '@/components/owner/ReplyBox';

export default async function OwnerReviewsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/sign-in');

  const school = await prisma.school.findFirst({
    where: { ownerId: user.id },
    select: { id: true, slug: true, name: true, ratingAvg: true, ratingCount: true },
  });

  if (!school) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-slate-700">Claim your school first to see reviews.</p>
        <Link href="/owner/claim" className="mt-4 inline-block rounded-lg bg-[#0f6b46] px-4 py-2 font-semibold text-white">Claim a school</Link>
      </div>
    );
  }

  const ratings = await prisma.schoolRating.findMany({
    where: { schoolId: school.id },
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: { id: true, score: true, comment: true, ownerReply: true, createdAt: true, user: { select: { name: true } } },
  });

  const dist = [0, 0, 0, 0, 0];
  for (const r of ratings) if (r.score >= 1 && r.score <= 5) dist[r.score - 1]++;
  const maxDist = Math.max(1, ...dist);

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/owner" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-[#0f6b46]">
        <ArrowLeft className="h-4 w-4" /> Back to overview
      </Link>
      <h1 className="font-display text-2xl font-bold text-slate-900">Reviews for {school.name}</h1>

      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-4">
          <div className="text-center">
            <p className="font-display text-4xl font-bold text-slate-900">{school.ratingCount > 0 ? school.ratingAvg.toFixed(1) : '—'}</p>
            <p className="text-xs text-slate-500">{school.ratingCount} ratings</p>
          </div>
          <div className="flex-1 space-y-1">
            {[5, 4, 3, 2, 1].map((s) => (
              <div key={s} className="flex items-center gap-2 text-xs text-slate-500">
                <span className="w-6 text-right">{s}★</span>
                <span className="h-2 flex-1 overflow-hidden rounded bg-slate-100">
                  <span className="block h-full rounded bg-amber-400" style={{ width: `${(dist[s - 1] / maxDist) * 100}%` }} />
                </span>
                <span className="w-6">{dist[s - 1]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {ratings.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">No reviews yet.</p>
        )}
        {ratings.map((r, i) => (
          <div key={i} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900">{r.user?.name?.split(' ')[0] || 'Parent'}</span>
              <span className="inline-flex items-center gap-0.5 text-amber-500">
                {Array.from({ length: 5 }).map((_, k) => (
                  <Star key={k} className={`h-3.5 w-3.5 ${k < r.score ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                ))}
              </span>
            </div>
            {r.comment && <p className="mt-2 text-sm text-slate-600">{r.comment}</p>}
            {r.ownerReply && (
              <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                <span className="font-semibold">Your reply:</span> {r.ownerReply}
              </p>
            )}
            <p className="mt-1 text-xs text-slate-400">{new Date(r.createdAt).toLocaleDateString()}</p>
            <ReplyBox ratingId={r.id} initialReply={r.ownerReply} />
          </div>
        ))}
      </div>
    </div>
  );
}