'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2, ShieldCheck, X } from 'lucide-react';

type Props = { slug: string; name: string; website: string | null };

const ROLES = ['School Owner', 'Head Teacher / Principal', 'Administrator', 'ICT / Communications Officer', 'Other staff'];

export function ClaimButton({ slug, name, website }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<'APPROVED' | 'PENDING' | null>(null);
  const [role, setRole] = useState(ROLES[0]);
  const [workEmail, setWorkEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [warning, setWarning] = useState<string | null>(null);

  const domain = website ? website.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0] : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/owner/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, role, workEmail, phone, note, evidenceUrl }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Could not submit claim');
      setWarning(d.warning || null);
      setResult(d.status === 'APPROVED' ? 'APPROVED' : 'PENDING');
      if (d.status === 'APPROVED') {
        router.refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not submit claim');
    } finally {
      setLoading(false);
    }
  }

  if (result) {
    return (
      <div className="w-full rounded-xl border border-[#ecd8e1] bg-white p-4">
        {result === 'APPROVED' ? (
          <p className="flex items-center gap-2 text-sm font-semibold text-[#1f7a4d]">
            <CheckCircle2 className="h-4 w-4" /> Ownership verified — “{name}” is now in your console.
          </p>
        ) : (
          <p className="flex items-start gap-2 text-sm text-[#5c2a45]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#c8a45c]" />
            <span>
              Claim submitted. We sent a confirmation link to <strong>{workEmail}</strong> — open it to verify the address.
              After that, matching school domains are approved instantly; others are reviewed by our team.
              {warning ? ` ${warning}` : ''} You can track the status from your owner console.
            </span>
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="w-full">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#5c0632] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#450425]"
        >
          Claim this school
        </button>
      ) : (
        <form onSubmit={submit} className="space-y-3 rounded-xl border border-[#ecd8e1] bg-[#fdf9fb] p-4 text-left">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-[#2a0a1a]">Claim “{name}”</p>
              <p className="mt-0.5 text-xs text-[#8a6b7b]">
                {domain
                  ? `Use an email on @${domain} for instant approval after confirming the link. Other emails are reviewed by our team.`
                  : 'We verify every claim manually. Use your official school email if you have one.'}
              </p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Cancel" className="rounded-md p-1 text-[#8a6b7b] hover:bg-[#fbf2f5]">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[#5c2a45]">
              Your role at the school
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#dcc3cf] bg-white px-3 py-2 text-sm font-normal text-[#2a0a1a] focus:border-[#5c0632] focus:outline-none focus:ring-2 focus:ring-[#5c0632]/15"
              >
                {ROLES.map((r) => <option key={r}>{r}</option>)}
              </select>
            </label>
            <label className="block text-xs font-semibold text-[#5c2a45]">
              Work email <span className="text-[#c8a45c]">*</span>
              <input
                type="email"
                required
                value={workEmail}
                onChange={(e) => setWorkEmail(e.target.value)}
                placeholder={domain ? `you@${domain}` : 'you@school.ac.tz'}
                className="mt-1 w-full rounded-lg border border-[#dcc3cf] bg-white px-3 py-2 text-sm font-normal text-[#2a0a1a] focus:border-[#5c0632] focus:outline-none focus:ring-2 focus:ring-[#5c0632]/15"
              />
            </label>
            <label className="block text-xs font-semibold text-[#5c2a45]">
              Phone (optional)
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+255 7xx xxx xxx"
                className="mt-1 w-full rounded-lg border border-[#dcc3cf] bg-white px-3 py-2 text-sm font-normal text-[#2a0a1a] focus:border-[#5c0632] focus:outline-none focus:ring-2 focus:ring-[#5c0632]/15"
              />
            </label>
            <label className="block text-xs font-semibold text-[#5c2a45]">
              Anything we should know (optional)
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. school phone or registration number"
                className="mt-1 w-full rounded-lg border border-[#dcc3cf] bg-white px-3 py-2 text-sm font-normal text-[#2a0a1a] focus:border-[#5c0632] focus:outline-none focus:ring-2 focus:ring-[#5c0632]/15"
              />
            </label>
            <label className="block text-xs font-semibold text-[#5c2a45] sm:col-span-2">
              Proof link (optional)
              <input
                type="url"
                value={evidenceUrl}
                onChange={(e) => setEvidenceUrl(e.target.value)}
                placeholder="https://… (school letter, registration or staff page)"
                className="mt-1 w-full rounded-lg border border-[#dcc3cf] bg-white px-3 py-2 text-sm font-normal text-[#2a0a1a] focus:border-[#5c0632] focus:outline-none focus:ring-2 focus:ring-[#5c0632]/15"
              />
            </label>
          </div>

          {error && <p className="text-xs font-semibold text-[#b0243f]">{error}</p>}

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#5c0632] px-4 py-2 text-sm font-semibold text-white hover:bg-[#450425] disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />} Submit claim
            </button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#5c2a45] hover:bg-[#fbf2f5]">
              Cancel
            </button>
          </div>
          <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-[#8a6b7b]">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c8a45c]" />
            ZevPdf never hands a profile to someone who can&apos;t prove they work at the school. Claims that don&apos;t
            match are rejected.
          </p>
        </form>
      )}
    </div>
  );
}
