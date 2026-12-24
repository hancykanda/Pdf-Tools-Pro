'use client';

import { useState } from 'react';
import { CheckCircle2, Loader2, MessageSquare, PhoneCall, FileText } from 'lucide-react';

type Mode = 'inquiry' | 'callback' | 'apply';

const input =
  'mt-1 w-full rounded-lg border border-[#dcc3cf] bg-white px-3 py-2.5 text-sm text-[#2a0a1a] focus:border-[#5c0632] focus:outline-none focus:ring-2 focus:ring-[#5c0632]/15';
const label = 'block text-xs font-semibold text-[#5c2a45]';

export function SchoolContactForms({ slug, schoolName, defaultMode = 'inquiry' }: { slug: string; schoolName: string; defaultMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(defaultMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    const payload = {
      kind: mode === 'callback' ? 'callback' : 'inquiry',
      name: form.get('name'),
      email: form.get('email'),
      phone: form.get('phone'),
      message: form.get('message'),
      preferredTime: form.get('preferredTime'),
      studentName: form.get('studentName'),
      parentName: form.get('parentName'),
      dob: form.get('dob'),
      sex: form.get('sex'),
      level: form.get('level'),
      year: form.get('year'),
      notes: form.get('notes'),
      company: form.get('company'),
      source: 'school profile',
    };
    try {
      const endpoint = mode === 'apply' ? `/api/schools/${slug}/apply` : `/api/schools/${slug}/inquiry`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Could not send your message');
      setDone(
        mode === 'apply'
          ? `Your application was sent to ${schoolName}. The school will contact you directly.`
          : mode === 'callback'
            ? `Your call back request was sent to ${schoolName}.`
            : `Your message was sent to ${schoolName}.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send your message');
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-[#ecd8e1] bg-white p-6 text-center">
        <CheckCircle2 className="mx-auto h-8 w-8 text-[#1f7a4d]" />
        <p className="mx-auto mt-2 max-w-sm text-sm text-[#2a0a1a]">{done}</p>
      </div>
    );
  }

  const modes: { id: Mode; label: string; icon: typeof MessageSquare }[] = [
    { id: 'inquiry', label: 'Message school', icon: MessageSquare },
    { id: 'callback', label: 'Request a call back', icon: PhoneCall },
    { id: 'apply', label: 'Apply online', icon: FileText },
  ];

  return (
    <div className="rounded-2xl border border-[#ecd8e1] bg-white">
      <div className="flex flex-wrap gap-1 border-b border-[#f3e6ec] p-2">
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => { setMode(m.id); setError(null); }}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
              mode === m.id ? 'bg-[#fbf2f5] text-[#5c0632]' : 'text-[#8a6b7b] hover:bg-[#fdf9fb]'
            }`}
          >
            <m.icon className="h-3.5 w-3.5" /> {m.label}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="grid gap-3 p-4 sm:grid-cols-2">
        {mode === 'apply' ? (
          <>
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
            <label className={label}>Date of birth
              <input name="dob" type="date" className={input} />
            </label>
            <label className={label}>Sex
              <select name="sex" defaultValue="" className={input}>
                <option value="">Prefer not to say</option>
                <option>Female</option>
                <option>Male</option>
              </select>
            </label>
            <label className={label}>Applying for
              <input name="level" placeholder="e.g. Form One" className={input} />
            </label>
            <label className={label}>Year
              <input name="year" placeholder="e.g. 2027" className={input} />
            </label>
            <label className={`${label} sm:col-span-2`}>Notes for the school
              <textarea name="notes" rows={3} maxLength={1500} className={input} />
            </label>
          </>
        ) : (
          <>
            <label className={label}>Your name *
              <input name="name" required maxLength={120} className={input} />
            </label>
            <label className={label}>Email *
              <input name="email" type="email" required maxLength={160} className={input} />
            </label>
            <label className={label}>Phone {mode === 'callback' ? '*' : ''}
              <input name="phone" type="tel" required={mode === 'callback'} maxLength={40} placeholder="+255 7xx xxx xxx" className={input} />
            </label>
            {mode === 'callback' ? (
              <label className={label}>Best time to call
                <select name="preferredTime" className={input} defaultValue="Any time">
                  <option>Any time</option>
                  <option>Morning (8am–12pm)</option>
                  <option>Afternoon (12pm–4pm)</option>
                  <option>Evening (4pm–7pm)</option>
                </select>
              </label>
            ) : (
              <label className={label}>Subject
                <input name="preferredTime" maxLength={80} placeholder="e.g. Fees and admission" className={input} />
              </label>
            )}
            <label className={`${label} sm:col-span-2`}>Message *
              <textarea name="message" required rows={3} minLength={10} maxLength={2000} placeholder="Ask about fees, boarding, results, transport…" className={input} />
            </label>
          </>
        )}

        <input name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

        {error && <p className="text-sm font-semibold text-[#b0243f] sm:col-span-2">{error}</p>}

        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button type="submit" disabled={loading} className="inline-flex items-center gap-2 rounded-xl bg-[#5c0632] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#450425] disabled:opacity-60">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'apply' ? 'Send application' : mode === 'callback' ? 'Request call back' : 'Send message'}
          </button>
          <p className="text-xs text-[#8a6b7b]">Goes directly to {schoolName}. We never sell your details.</p>
        </div>
      </form>
    </div>
  );
}