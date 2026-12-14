import Link from 'next/link';
import { redirect } from 'next/navigation';
import { School, Star, Eye, Pencil, ArrowRight, BadgeCheck, AlertTriangle } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

function firstName(name: string | null) {
  return (name || 'there').split(' ')[0];
}

export default async function OwnerOverview() {
  const user = await getCurrentUser();
  if (!user) redirect('/sign-in');

  const school = await prisma.school.findFirst({
    where: { ownerId: user.id },
    select: {
      id: true, slug: true, name: true, type: true, region: true, district: true,
      ratingAvg: true, ratingCount: true, viewCount: true, ownerVerified: true,
      description: true, phone: true, email: true, website: true, logoUrl: true, coverUrl: true,
      gallery: true, feePrimary: true, feeNursery: true,
    },
  });

  if (!school) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#0f6b46]/10 text-[#0f6b46]">
          <School className="h-7 w-7" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Welcome, {firstName(user.name)}</h1>
        <p className="mt-2 text-slate-600">
          Claim your school profile to edit details, respond to reviews, and see how many parents are viewing your listing.
        </p>
        <Link href="/owner/claim" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0f6b46] px-5 py-3 font-semibold text-white hover:bg-[#0b5436]">
          Claim your school <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const [reviewCount, recentViews] = await Promise.all([
    prisma.schoolRating.count({ where: { schoolId: school.id, comment: { not: null } } }),
    school.viewCount,
  ]);

  const completeness = (() => {
    const checks = [
      !!school.description, !!school.phone, !!school.email || !!school.website,
      !!school.logoUrl, !!school.coverUrl, !!(school.gallery && school.gallery !== '[]'),
      !!school.feePrimary || !!school.feeNursery,
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  })();

  const stats = [
    { label: 'Rating', value: school.ratingCount > 0 ? school.ratingAvg.toFixed(1) : '—', sub: `${school.ratingCount} ratings`, icon: Star },
    { label: 'Reviews', value: String(reviewCount), sub: 'written reviews', icon: Star },
    { label: 'Profile views', value: String(recentViews), sub: 'all time', icon: Eye },
    { label: 'Profile completeness', value: `${completeness}%`, sub: 'fill missing fields', icon: BadgeCheck },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-[#0f6b46]">{school.type}</p>
          <h1 className="font-display text-2xl font-bold text-slate-900">{school.name}</h1>
          <p className="text-sm text-slate-500">{school.region}{school.district ? `, ${school.district}` : ''}</p>
        </div>
        <div className="flex items-center gap-2">
          {school.ownerVerified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <BadgeCheck className="h-4 w-4" /> Verified owner
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
              <AlertTriangle className="h-4 w-4" /> Pending verification
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">{s.label}</p>
              <s.icon className="h-4 w-4 text-[#0f6b46]" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold text-slate-900">{s.value}</p>
            <p className="text-xs text-slate-400">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Link href="/owner/school" className="group rounded-2xl border border-slate-200 bg-white p-5 hover:border-[#0f6b46] hover:shadow-sm">
          <Pencil className="h-5 w-5 text-[#0f6b46]" />
          <p className="mt-3 font-semibold text-slate-900 group-hover:text-[#0f6b46]">Edit profile</p>
          <p className="text-sm text-slate-500">Update description, contacts, fees, gallery and more.</p>
        </Link>
        <Link href="/owner/reviews" className="group rounded-2xl border border-slate-200 bg-white p-5 hover:border-[#0f6b46] hover:shadow-sm">
          <Star className="h-5 w-5 text-[#0f6b46]" />
          <p className="mt-3 font-semibold text-slate-900 group-hover:text-[#0f6b46]">See reviews</p>
          <p className="text-sm text-slate-500">Read what parents and students say about your school.</p>
        </Link>
        <a href={`https://zevpdf.com/schools/school/${school.slug}`} className="group rounded-2xl border border-slate-200 bg-white p-5 hover:border-[#0f6b46] hover:shadow-sm">
          <Eye className="h-5 w-5 text-[#0f6b46]" />
          <p className="mt-3 font-semibold text-slate-900 group-hover:text-[#0f6b46]">View public profile</p>
          <p className="text-sm text-slate-500">Open your live listing in the directory.</p>
        </a>
      </div>
    </div>
  );
}