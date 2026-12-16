import type { Metadata } from 'next';
import Link from 'next/link';
import { BadgeCheck, Link2, ShieldCheck, Megaphone } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';
import { prisma } from '@/lib/prisma';
import { BadgeEmbedCard } from '@/components/owner/BadgeEmbedCard';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = pageMetadata({
  title: 'ZevPdf School Badge — Show Your Profile on Your Website',
  description:
    'Schools listed on ZevPdf can embed a free badge on their own website. It links parents straight to the verified profile, fees and NECTA results.',
  path: '/schools/badge',
});

export default async function BadgeProgramPage() {
  const sample = await prisma.school
    .findFirst({
      where: { published: true, verified: true },
      select: { slug: true, name: true, verified: true },
      orderBy: { updatedAt: 'desc' },
    })
    .catch(() => null)
    ?? await prisma.school
      .findFirst({ where: { published: true }, select: { slug: true, name: true, verified: true }, orderBy: { updatedAt: 'desc' } })
      .catch(() => null);

  const verifiedCount = await prisma.school.count({ where: { published: true, verified: true } }).catch(() => 0);

  return (
    <div className="sc-section">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Schools', path: '/schools' },
          { name: 'Badge program', path: '/schools/badge' },
        ])}
      />
      <div className="sc-inner" style={{ maxWidth: 900 }}>
        <section style={{ textAlign: 'center', padding: '3rem 1rem 1rem' }}>
          <p className="sc-label">Badge &amp; backlink program</p>
          <h1 className="sc-title" style={{ fontSize: 'clamp(2rem,5vw,3rem)' }}>Put your ZevPdf badge on your website</h1>
          <p className="sc-sub" style={{ maxWidth: 640, margin: '1rem auto 0' }}>
            A small badge that links parents straight to your school profile — fees, NECTA results,
            transport and contact details. Free for every listed school.
          </p>
        </section>

        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', margin: '2rem 0' }}>
          {[
            { icon: Link2, title: 'Links back to your profile', text: 'Every click from your site lands on your live school profile, not a generic page.' },
            { icon: ShieldCheck, title: 'Shows you are verified', text: 'Verified schools get a gold-check badge that signals a profile checked against the school’s own details.' },
            { icon: Megaphone, title: 'Always labelled', text: 'The badge never changes search ranking — it is a clear, honest signpost for parents.' },
          ].map((p) => (
            <div key={p.title} className="rounded-2xl border border-[#ecd8e1] bg-white p-5">
              <p.icon className="h-6 w-6 text-[#c8a45c]" />
              <h2 className="mt-3 font-display text-base font-bold text-[#2a0a1a]">{p.title}</h2>
              <p className="mt-1 text-sm text-[#5c2a45]">{p.text}</p>
            </div>
          ))}
        </div>

        {sample ? (
          <BadgeEmbedCard slug={sample.slug} name={sample.name} verified={sample.verified} />
        ) : (
          <div className="rounded-2xl border border-dashed border-[#dcc3cf] bg-white p-8 text-center text-sm text-[#8a6b7b]">
            Badges appear here once a school is listed.
          </div>
        )}

        <div className="rounded-2xl border border-[#ecd8e1] bg-white p-5" style={{ marginTop: 16 }}>
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#2a0a1a]">
            <BadgeCheck className="h-4 w-4 text-[#c8a45c]" /> How to get your badge
          </h2>
          <ol style={{ marginTop: 8, paddingLeft: 20, color: '#5c2a45', fontSize: 14, lineHeight: 1.7 }}>
            <li>Find your school on ZevPdf and open its profile.</li>
            <li>Copy the embed code from the <strong>Website badge</strong> section (no account needed).</li>
            <li>Paste it into your website footer, homepage or news page.</li>
            <li>Prefer to manage it yourself? Claim your profile and the same badge lives in your owner console.</li>
          </ol>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 16 }}>
            <Link href="/schools/search" className="sc-btn sc-btn-primary">Find your school</Link>
            <Link
              href="/schools/verified"
              style={{ padding: '.55rem 1.3rem', fontSize: '.85rem', fontWeight: 600, borderRadius: 10, border: '1.5px solid var(--navy)', color: 'var(--navy)', background: '#fff' }}
            >
              See verified schools ({verifiedCount})
            </Link>
            <Link
              href="/schools/for-schools"
              style={{ padding: '.55rem 1.3rem', fontSize: '.85rem', fontWeight: 600, borderRadius: 10, border: '1.5px solid var(--border)', color: 'var(--navy)', background: '#fff' }}
            >
              For school owners
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}