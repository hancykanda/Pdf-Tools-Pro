import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Eye, Star, MessageSquare, TrendingUp, ArrowLeft, PhoneCall, FileText, Target } from 'lucide-react';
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
      <div className="mx-auto max-w-xl rounded-2xl border border-[#ecd8e1] bg-white p-8 text-center">
        <p className="text-[#5c2a45]">Claim your school to see analytics.</p>
        <Link href="/owner/claim" className="mt-4 inline-block rounded-lg bg-[#5c0632] px-4 py-2 font-semibold text-white">Claim a school</Link>
      </div>
    );
  }

  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [reviews, last30, inquiries, inquiries30, callbacks, applications, applications30, sources] = await Promise.all([
    prisma.schoolRating.count({ where: { schoolId: school.id, comment: { not: null } } }),
    prisma.schoolRating.count({ where: { schoolId: school.id, createdAt: { gte: since } } }),
    prisma.schoolInquiry.count({ where: { schoolId: school.id } }),
    prisma.schoolInquiry.count({ where: { schoolId: school.id, createdAt: { gte: since } } }),
    prisma.schoolInquiry.count({ where: { schoolId: school.id, kind: 'callback' } }),
    prisma.schoolApplication.count({ where: { schoolId: school.id } }),
    prisma.schoolApplication.count({ where: { schoolId: school.id, createdAt: { gte: since } } }),
    prisma.schoolInquiry.groupBy({
      by: ['source'],
      where: { schoolId: school.id },
      _count: { _all: true },
    }),
  ]);

  const leads = inquiries + applications;
  const conversion = school.viewCount > 0 ? (leads / school.viewCount) * 100 : 0;
  const sourceRows = sources
    .map((r) => ({ source: r.source || 'school profile', count: r._count._all }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const stats = [
    { label: 'Profile views', value: school.viewCount, icon: Eye, sub: 'all time' },
    { label: 'Contact clicks', value: school.contactClicks, icon: MessageSquare, sub: 'calls / email / website' },
    { label: 'Inquiries', value: inquiries, icon: MessageSquare, sub: `${inquiries30} in the last 30 days` },
    { label: 'Call-back requests', value: callbacks, icon: PhoneCall, sub: 'parents asking to be called' },
    { label: 'Applications', value: applications, icon: FileText, sub: `${applications30} in the last 30 days` },
    { label: 'View-to-lead rate', value: `${conversion.toFixed(1)}%`, icon: Target, sub: `${leads} leads from ${school.viewCount} views` },
    { label: 'Total ratings', value: school.ratingCount, icon: Star, sub: 'all time' },
    { label: 'Average rating', value: school.ratingCount ? school.ratingAvg.toFixed(1) : '—', icon: TrendingUp, sub: 'out of 5' },
    { label: 'Written reviews', value: reviews, icon: MessageSquare, sub: `${last30} ratings in 30 days` },
  ];

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/owner" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#8a6b7b] hover:text-[#5c0632]">
        <ArrowLeft className="h-4 w-4" /> Back to overview
      </Link>
      <h1 className="font-display text-2xl font-bold text-[#2a0a1a]">Analytics — {school.name}</h1>
      <p className="mt-1 text-[#5c2a45]">How parents are finding and rating your school.</p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-[#ecd8e1] bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-[#8a6b7b]">{s.label}</p>
              <s.icon className="h-4 w-4 text-[#5c0632]" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold text-[#2a0a1a]">{s.value}</p>
            <p className="text-xs text-[#a98b9a]">{s.sub}</p>
          </div>
        ))}
      </div>

      <section className="mt-8 rounded-2xl border border-[#ecd8e1] bg-white p-5">
        <h2 className="font-display text-lg font-bold text-[#2a0a1a]">Where your leads come from</h2>
        <p className="mt-1 text-sm text-[#5c2a45]">Based on the page a parent was on when they sent the request.</p>
        {sourceRows.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-[#dcc3cf] bg-[#fdf9fb] p-5 text-center text-sm text-[#8a6b7b]">
            No leads yet. Once parents message or apply, their entry point appears here.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {sourceRows.map((r) => {
              const max = sourceRows[0].count || 1;
              const pct = Math.round((r.count / max) * 100);
              return (
                <li key={r.source}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold capitalize text-[#2a0a1a]">{r.source.replace(/-/g, ' ')}</span>
                    <span className="text-[#8a6b7b]">{r.count}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#fbf2f5]">
                    <div className="h-full rounded-full bg-[#5c0632]" style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="mt-4 text-xs text-[#8a6b7b]">
        Views count unique profile opens. Leads are inquiries, call-back requests and applications submitted through ZevPdf.
      </p>
    </div>
  );
}