import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { SchoolEditForm } from '@/components/owner/SchoolEditForm';
import { TransportRoutesEditor } from '@/components/owner/TransportRoutesEditor';
import { BadgeEmbedCard } from '@/components/owner/BadgeEmbedCard';

export default async function OwnerSchoolPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/sign-in');

  const school = await prisma.school.findFirst({
    where: { ownerId: user.id },
    select: {
      id: true, slug: true, name: true, verified: true, tagline: true, description: true, phone: true, phone2: true,
      email: true, website: true, facebookUrl: true, twitterUrl: true, address: true,
      foundedYear: true, feePrimary: true, feeNursery: true, curriculum: true, studentRatio: true,
      teachersCount: true, studentsCount: true, logoUrl: true, coverUrl: true,
      gallery: true, subjects: true, combinations: true,
    },
  });

  const transport = school
    ? await prisma.schoolTransportRoute.findMany({
        where: { schoolId: school.id },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        select: { name: true, stops: true, fare: true, pickup: true, dropoff: true, notes: true },
      })
    : [];

  if (!school) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[#ecd8e1] bg-white p-8 text-center">
        <p className="text-[#5c2a45]">You haven&apos;t claimed a school yet.</p>
        <Link href="/owner/claim" className="mt-4 inline-block rounded-lg bg-[#5c0632] px-4 py-2 font-semibold text-white hover:bg-[#450425]">
          Claim your school
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center justify-between">
        <Link href="/owner" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8a6b7b] hover:text-[#5c0632]">
          <ArrowLeft className="h-4 w-4" /> Back to overview
        </Link>
        <a href={`https://zevpdf.com/schools/school/${school.slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5c0632]">
          View public profile <ExternalLink className="h-4 w-4" />
        </a>
      </div>
      <h1 className="font-display text-2xl font-bold text-[#2a0a1a]">Edit {school.name}</h1>
      <p className="mb-5 mt-1 text-[#5c2a45]">Changes appear on your public profile immediately.</p>
      <SchoolEditForm
        initial={{
          tagline: school.tagline || '',
          description: school.description || '',
          phone: school.phone || '',
          phone2: school.phone2 || '',
          email: school.email || '',
          website: school.website || '',
          facebookUrl: school.facebookUrl || '',
          twitterUrl: school.twitterUrl || '',
          address: school.address || '',
          foundedYear: school.foundedYear ? String(school.foundedYear) : '',
          feePrimary: school.feePrimary || '',
          feeNursery: school.feeNursery || '',
          curriculum: school.curriculum || '',
          studentRatio: school.studentRatio || '',
          teachersCount: school.teachersCount ? String(school.teachersCount) : '',
          studentsCount: school.studentsCount ? String(school.studentsCount) : '',
          logoUrl: school.logoUrl || '',
          coverUrl: school.coverUrl || '',
          gallery: jsonLines(school.gallery),
          subjects: jsonLines(school.subjects),
          combinations: jsonLines(school.combinations),
        }}
      />
      <div className="mt-5">
        <BadgeEmbedCard slug={school.slug} name={school.name} verified={school.verified} />
      </div>
      <div className="mt-5">
        <TransportRoutesEditor
          initial={transport.map((r) => ({
            name: r.name,
            stops: (() => { try { const v = JSON.parse(r.stops); return Array.isArray(v) ? v : []; } catch { return []; } })(),
            fare: r.fare || '',
            pickup: r.pickup || '',
            dropoff: r.dropoff || '',
            notes: r.notes || '',
          }))}
        />
      </div>
    </div>
  );
}

function jsonLines(raw: string | null): string {
  if (!raw) return '';
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.join('\n') : '';
  } catch {
    return '';
  }
}