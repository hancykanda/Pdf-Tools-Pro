import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Eye, Star, MessageSquare, TrendingUp, ArrowLeft } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export default async function OwnerAnalyticsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/sign-in');

  const school = await prisma.school.findFirst({
    where: { ownerId: user.id },
    select: { id: true, name: true, ratingAvg: true, ratingCount: true, viewCount: true, contactClicks: true },
  });
  if (!school) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-slate-700">Claim your school to see analytics.</p>
        <Link href="/owner/claim" className="mt-4 inline-block rounded-lg bg-[#0f6b46] px-4 py-2 font-semibold text-white">Claim a school</Link>
      </div>
    );
  }

  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [reviews, last30] = await Promise.all([
    prisma.schoolRating.count({ where: { schoolId: school.id, comment: { not: null } } }),
    prisma.schoolRating.count({ where: { schoolId: school.id, createdAt: { gte: since } } }),
  ]);

  const stats = [
    { label: 'Profile views', value: school.viewCount, icon: Eye, sub: 'all time' },
    { label: 'Contact clicks', value: school.contactClicks, icon: MessageSquare, sub: 'calls / email / website' },
    { label: 'Total ratings', value: school.ratingCount, icon: Star, sub: 'all time' },
    { label: 'Average rating', value: school.ratingCount ? school.ratingAvg.toFixed(1) : '—', icon: TrendingUp, sub: 'out of 5' },
    { label: 'Written reviews', value: reviews, icon: MessageSquare, sub: 'with comments' },
    { label: 'Ratings (30 days)', value: last30, icon: Star, sub: 'recent activity' },
  ];

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/owner" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-[#0f6b46]">
        <ArrowLeft className="h-4 w-4" /> Back to overview
      </Link>
      <h1 className="font-display text-2xl font-bold text-slate-900">Analytics — {school.name}</h1>
      <p className="mt-1 text-slate-600">How parents are finding and rating your school.</p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">{s.label}</p>
              <s.icon className="h-4 w-4 text-[#0f6b46]" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold text-slate-900">{s.value}</p>
            <p className="text-xs text-slate-400">{s.sub}</p>
          </div>
        ))}
      </div>
    </div>
  );
}