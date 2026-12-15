'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2 } from 'lucide-react';

type SchoolOption = { slug: string; name: string; region: string; type: string };

const input =
  'mt-1 w-full rounded-lg border border-[#dcc3cf] bg-white px-3 py-2 text-sm text-[#2a0a1a] focus:border-[#5c0632] focus:outline-none focus:ring-2 focus:ring-[#5c0632]/15';
const label = 'block text-xs font-semibold text-[#5c2a45]';

export function UnifiedApplicationForm({ schools }: { schools: SchoolOption[] }) {
  const [selected, setSelected] = useState<string[]>(schools.map((s) => s.slug));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ count: number; schools: string[] } | null>(null);

  function toggle(slug: string) {
    setSelected((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]));
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (selected.length === 0) {
      setError('Choose at least one school.');
      return;
    }
    setLoading(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    try {
      const res = await fetch('/api/schools/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schools: selected,
          studentName: form.get('studentName'),
          parentName: form.get('parentName'),
          email: form.get('email'),
          phone: form.get('phone'),
          dob: form.get('dob'),
          sex: form.get('sex'),
          level: form.get('level'),
          year: form.get('year'),
          notes: form.get('notes'),
          company: form.get('company'),
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Could not send the application');
      setDone({ count: d.count, schools: d.schools ?? [] });
      if (Array.isArray(d.missing) && d.missing.length) {
        setError(`${d.missing.length} school(s) were no longer available and were skipped.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the application');
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="mt-8 rounded-2xl border border-[#ecd8e1] bg-white p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-[#1f7a4d]" />
        <h2 className="mt-3 font-display text-xl font-bold text-[#2a0a1a]">Application sent</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#5c2a45]">
          Your profile was sent to {done.count} {done.count === 1 ? 'school' : 'schools'}. They will contact you using the
          details you provided.
        </p>
        <ul className="mx-auto mt-4 max-w-md space-y-1 text-sm text-[#2a0a1a]">
          {done.schools.map((s) => <li key={s}>{s}</li>)}
        </ul>
        <Link href="/schools/shortlist" className="mt-6 inline-block rounded-xl bg-[#5c0632] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#450425]">
          Back to your shortlist
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-6">
      <fieldset className="rounded-2xl border border-[#ecd8e1] bg-white p-5">
        <legend className="px-2 text-sm font-bold text-[#2a0a1a]">Schools ({selected.length} selected)</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {schools.map((s) => (
            <label key={s.slug} className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm transition ${selected.includes(s.slug) ? 'border-[#c8a45c] bg-[#fdf9fb]' : 'border-[#ecd8e1]'}`}>
              <input
                type="checkbox"
                checked={selected.includes(s.slug)}
                onChange={() => toggle(s.slug)}
                className="mt-0.5 h-4 w-4 accent-[#5c0632]"
              />
              <span>
                <span className="block font-semibold text-[#2a0a1a]">{s.name}</span>
                <span className="block text-xs text-[#8a6b7b]">{s.type} · {s.region}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 rounded-2xl border border-[#ecd8e1] bg-white p-5 sm:grid-cols-2">
        <label className={label}>Student’s full name *
          <input name="studentName" required maxLength={120} className={input} />
        </label>
        <label className={label}>Parent / guardian name *
          <input name="parentName" required maxLength={120} className={input} />
        </label>
        <label className={label}>Email *
          <input name="email" type="email" required maxLength={160} className={input} />
        </label>
        <label className={label}>Phone *
          <input name="phone" type="tel" required maxLength={40} placeholder="+255 7xx xxx xxx" className={input} />
        </label>
        <label className={label}>Student date of birth
          <input name="dob" type="date" className={input} />
        </label>
        <label className={label}>Sex
          <select name="sex" className={input} defaultValue="">
            <option value="">Prefer not to say</option>
            <option>Female</option>
            <option>Male</option>
          </select>
        </label>
        <label className={label}>Applying for
          <input name="level" placeholder="e.g. Form One, Standard One" className={input} />
        </label>
        <label className={label}>Year
          <input name="year" placeholder="e.g. 2027" className={input} />
        </label>
        <label className={`${label} sm:col-span-2`}>Anything the school should know
          <textarea name="notes" rows={4} maxLength={1500} placeholder="Extra support needs, subjects of interest, preferred start date…" className={input} />
        </label>
        {/* Honeypot */}
        <input name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      </div>

      {error && <p className="text-sm font-semibold text-[#b0243f]">{error}</p>}

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={loading} className="inline-flex items-center gap-2 rounded-xl bg-[#5c0632] px-6 py-3 text-sm font-semibold text-white hover:bg-[#450425] disabled:opacity-60">
          {loading && <Loader2 className="h-4 w-4 animate-spin" />} Send application to {selected.length || 'schools'}
        </button>
        <p className="text-xs text-[#8a6b7b]">Your details are sent only to the schools you select.</p>
      </div>
    </form>
  );
}