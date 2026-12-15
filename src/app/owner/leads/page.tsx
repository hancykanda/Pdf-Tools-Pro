import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Inbox, Mail, Phone, Clock, CalendarDays, GraduationCap } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { LeadStatusSelect } from '@/components/owner/LeadStatusSelect';

export const dynamic = 'force-dynamic';

const INQUIRY_STATUS = ['NEW', 'RESPONDED', 'CLOSED', 'SPAM'];
const APPLICATION_STATUS = ['NEW', 'REVIEWING', 'OFFERED', 'DECLINED', 'CLOSED'];

export default async function OwnerLeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect('/sign-in');

  const school = await prisma.school.findFirst({
    where: { ownerId: user.id },
    select: { id: true, name: true, slug: true },
  });

  if (!school) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[#ecd8e1] bg-white p-8 text-center">
        <p className="text-[#5c2a45]">Claim your school to receive inquiries and applications.</p>
        <Link href="/owner/claim" className="mt-4 inline-block rounded-lg bg-[#5c0632] px-4 py-2 text-sm font-semibold text-white">Claim your school</Link>
      </div>
    );
  }

  const { tab } = await searchParams;
  const active = tab === 'applications' ? 'applications' : 'inquiries';

  const [inquiries, applications, inquiryCount, newInquiries, newApplications] = await Promise.all([
    prisma.schoolInquiry.findMany({
      where: { schoolId: school.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    prisma.schoolApplication.findMany({
      where: { schoolId: school.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    prisma.schoolInquiry.count({ where: { schoolId: school.id } }),
    prisma.schoolInquiry.count({ where: { schoolId: school.id, status: 'NEW' } }),
    prisma.schoolApplication.count({ where: { schoolId: school.id, status: 'NEW' } }),
  ]);

  const tabs = [
    { key: 'inquiries', label: `Inquiries & callbacks (${inquiryCount})` },
    { key: 'applications', label: `Applications (${applications.length})` },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#2a0a1a]">Parents’ requests</h1>
        <p className="mt-1 text-sm text-[#5c2a45]">
          Everything sent to <strong>{school.name}</strong> from the directory. Reply by phone or email, then mark the request as handled.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="rounded-2xl border border-[#ecd8e1] bg-white px-5 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#8a6b7b]">New inquiries</p>
          <p className="font-display text-2xl font-bold text-[#2a0a1a]">{newInquiries}</p>
        </div>
        <div className="rounded-2xl border border-[#ecd8e1] bg-white px-5 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#8a6b7b]">New applications</p>
          <p className="font-display text-2xl font-bold text-[#2a0a1a]">{newApplications}</p>
        </div>
        <a href={`https://zevpdf.com/schools/school/${school.slug}`} className="self-center text-sm font-semibold text-[#5c0632] hover:underline">
          View public profile →
        </a>
      </div>

      <div className="flex gap-1 rounded-xl bg-[#fbf2f5] p-1">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`/owner/leads?tab=${t.key}`}
            className={`flex-1 rounded-lg px-3 py-2 text-center text-sm font-semibold transition-colors ${
              active === t.key ? 'bg-white text-[#5c0632] shadow-sm' : 'text-[#5c2a45] hover:text-[#5c0632]'
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {active === 'inquiries' ? (
        inquiries.length === 0 ? (
          <Empty text="No inquiries yet. When a parent sends a message or asks for a call back, it appears here." />
        ) : (
          <div className="space-y-3">
            {inquiries.map((i) => (
              <article key={i.id} className="rounded-2xl border border-[#ecd8e1] bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#2a0a1a]">
                      {i.name}
                      <span className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                        i.kind === 'callback' ? 'bg-[#fdf6e7] text-[#8a6a25]' : 'bg-[#fbf2f5] text-[#5c0632]'
                      }`}>
                        {i.kind === 'callback' ? 'Call back' : 'Inquiry'}
                      </span>
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#8a6b7b]">
                      <a href={`mailto:${i.email}`} className="inline-flex items-center gap-1 hover:text-[#5c0632]"><Mail className="h-3.5 w-3.5" />{i.email}</a>
                      {i.phone && <a href={`tel:${i.phone}`} className="inline-flex items-center gap-1 hover:text-[#5c0632]"><Phone className="h-3.5 w-3.5" />{i.phone}</a>}
                      {i.preferredTime && <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{i.preferredTime}</span>}
                      <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />{i.createdAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    </p>
                  </div>
                  <LeadStatusSelect type="inquiry" id={i.id} status={i.status} options={INQUIRY_STATUS} />
                </div>
                {i.message && <p className="mt-3 whitespace-pre-line rounded-xl bg-[#fdf9fb] p-3 text-sm text-[#3d1128]">{i.message}</p>}
              </article>
            ))}
          </div>
        )
      ) : applications.length === 0 ? (
        <Empty text="No applications yet. Parents can apply directly from your public profile." />
      ) : (
        <div className="space-y-3">
          {applications.map((a) => (
            <article key={a.id} className="rounded-2xl border border-[#ecd8e1] bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-2 font-semibold text-[#2a0a1a]">
                    <GraduationCap className="h-4 w-4 text-[#c8a45c]" /> {a.studentName}
                  </p>
                  <p className="mt-1 text-xs text-[#8a6b7b]">
                    Parent/guardian: {a.parentName} · <a href={`mailto:${a.email}`} className="hover:text-[#5c0632]">{a.email}</a> · <a href={`tel:${a.phone}`} className="hover:text-[#5c0632]">{a.phone}</a>
                  </p>
                  <p className="mt-1 text-xs text-[#8a6b7b]">
                    {[a.level, a.year, a.sex, a.dob ? `DOB ${a.dob}` : null].filter(Boolean).join(' · ') || 'No extra details'}
                    {' · '}
                    {a.createdAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </div>
                <LeadStatusSelect type="application" id={a.id} status={a.status} options={APPLICATION_STATUS} />
              </div>
              {a.notes && <p className="mt-3 whitespace-pre-line rounded-xl bg-[#fdf9fb] p-3 text-sm text-[#3d1128]">{a.notes}</p>}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#dcc3cf] bg-white p-10 text-center">
      <Inbox className="mx-auto h-8 w-8 text-[#b08d9e]" />
      <p className="mx-auto mt-3 max-w-md text-sm text-[#8a6b7b]">{text}</p>
    </div>
  );
}