import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2, Pencil, Star, Eye, Image as ImageIcon } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = pageMetadata({
  title: 'List & Manage Your School — Free for School Owners',
  description: 'Claim your school profile on ZevPdf Schools. Update contacts, fees, gallery and academics, and read parent reviews — free.',
  path: '/schools/for-schools',
});

const perks = [
  { icon: Pencil, title: 'Keep your profile accurate', text: 'Update description, contacts, fees, curriculum, subjects and facilities anytime.' },
  { icon: ImageIcon, title: 'Showcase your school', text: 'Add a logo, cover image and gallery so parents see what makes you different.' },
  { icon: Star, title: 'Real parent reviews', text: 'Collect verified ratings and reviews, and understand what families value.' },
  { icon: Eye, title: 'See your reach', text: 'Track how many parents view your listing and how they rate you.' },
];

export default async function ForSchoolsPage() {
  const user = await getCurrentUser();
  const signedIn = !!user;

  return (
    <div className="sc-section">
      <div className="sc-inner" style={{ maxWidth: 960 }}>
        <section style={{ textAlign: 'center', padding: '3rem 1rem 1rem' }}>
          <p className="sc-label">For school owners</p>
          <h1 className="sc-title" style={{ fontSize: 'clamp(2rem,5vw,3rem)' }}>Manage your school on ZevPdf</h1>
          <p className="sc-sub" style={{ maxWidth: 640, margin: '1rem auto 0' }}>
            Claim your free listing, keep every detail accurate, and connect with thousands of parents
            and students searching for schools across Tanzania.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: '1.5rem', flexWrap: 'wrap' }}>
            {signedIn ? (
              <Link href={user?.role === 'SCHOOL_OWNER' ? '/owner' : '/owner/claim'} className="sc-btn sc-btn-primary">Go to Owner Console</Link>
            ) : (
              <Link href="/sign-up" className="sc-btn sc-btn-primary">Create a school-owner account</Link>
            )}
            <Link href="/schools/search" className="sc-btn sc-btn-outline">Find your school</Link>
          </div>
        </section>

        <section style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', margin: '2.5rem 0' }}>
          {perks.map((p) => (
            <div key={p.title} style={{ border: '1.5px solid var(--border)', borderRadius: 14, padding: '1.4rem', background: '#fff' }}>
              <p.icon style={{ color: 'var(--navy)' }} className="h-6 w-6" />
              <h2 className="school-tab-h3" style={{ marginTop: '.7rem' }}>{p.title}</h2>
              <p className="school-tab-text">{p.text}</p>
            </div>
          ))}
        </section>

        <section style={{ background: 'var(--navy-pale)', borderRadius: 16, padding: '2rem', marginBottom: '2rem' }}>
          <h2 className="sc-title" style={{ fontSize: '1.5rem' }}>How it works</h2>
          <ol style={{ margin: '1rem 0 0', paddingLeft: '1.2rem', color: 'var(--mid)', lineHeight: 1.9 }}>
            <li>Create a <strong>School Owner</strong> account (or log in).</li>
            <li>Search for your school and claim the listing.</li>
            <li>Update your profile, fees, gallery and academics.</li>
            <li>Read and learn from parent reviews as they come in.</li>
            <li>Add your free <Link href="/schools/badge" style={{ color: 'var(--navy)', fontWeight: 600, textDecoration: 'underline' }}>website badge</Link> to link parents back to your profile.</li>
          </ol>
          <p style={{ marginTop: '1.2rem', color: 'var(--mid)', display: 'flex', gap: 8, alignItems: 'center' }}>
            <CheckCircle2 className="h-4 w-4" style={{ color: 'var(--navy)' }} /> Free to claim and manage. No hidden fees.
          </p>
        </section>
      </div>
    </div>
  );
}