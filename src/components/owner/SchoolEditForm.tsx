'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Check } from 'lucide-react';

type Initial = {
  tagline: string; description: string; phone: string; phone2: string; email: string;
  website: string; facebookUrl: string; twitterUrl: string; address: string;
  foundedYear: string; feePrimary: string; feeNursery: string; curriculum: string;
  studentRatio: string; teachersCount: string; studentsCount: string;
  logoUrl: string; coverUrl: string; gallery: string; subjects: string; combinations: string;
};

function lines(json: string | null | undefined): string {
  if (!json) return '';
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.join('\n') : '';
  } catch {
    return '';
  }
}

export function SchoolEditForm({ initial }: { initial: Initial }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);

  function set<K extends keyof Initial>(k: K, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function uploadImage(file: File, target: 'logoUrl' | 'coverUrl' | 'gallery') {
    setUploading(target);
    setErr(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/owner/upload', { method: 'POST', body: fd });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Upload failed');
      if (target === 'gallery') {
        setForm((f) => ({ ...f, gallery: (f.gallery ? f.gallery + '\n' : '') + d.url }));
      } else {
        set(target, d.url);
      }
      setMsg('Image uploaded.');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(null);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch('/api/owner/school', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          gallery: form.gallery.split('\n').map((s) => s.trim()).filter(Boolean),
          subjects: form.subjects.split('\n').map((s) => s.trim()).filter(Boolean),
          combinations: form.combinations.split('\n').map((s) => s.trim()).filter(Boolean),
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Could not save');
      setMsg('Saved. Your public profile is updated.');
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not save');
    } finally {
      setSaving(false);
    }
  }

  const field = (label: string, key: keyof Initial, opts?: { textarea?: boolean; placeholder?: string; type?: string }) => (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-[#5c2a45]">{label}</span>
      {opts?.textarea ? (
        <textarea
          value={form[key]}
          onChange={(e) => set(key, e.target.value)}
          rows={4}
          placeholder={opts?.placeholder}
          className="w-full rounded-lg border border-[#dcc3cf] px-3 py-2 text-sm focus:border-[#5c0632] focus:outline-none"
        />
      ) : (
        <input
          type={opts?.type || 'text'}
          value={form[key]}
          onChange={(e) => set(key, e.target.value)}
          placeholder={opts?.placeholder}
          className="w-full rounded-lg border border-[#dcc3cf] px-3 py-2 text-sm focus:border-[#5c0632] focus:outline-none"
        />
      )}
    </label>
  );

  return (
    <form onSubmit={save} className="space-y-6">
      <section className="rounded-2xl border border-[#ecd8e1] bg-white p-5">
        <h2 className="mb-4 font-display text-lg font-bold text-[#2a0a1a]">About</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {field('Tagline', 'tagline', { placeholder: 'A short motto or headline' })}
          {field('Curriculum', 'curriculum', { placeholder: 'NECTA O-Level, NECTA A-Level' })}
        </div>
        <div className="mt-4">{field('Description', 'description', { textarea: true, placeholder: 'Tell parents about your school…' })}</div>
      </section>

      <section className="rounded-2xl border border-[#ecd8e1] bg-white p-5">
        <h2 className="mb-4 font-display text-lg font-bold text-[#2a0a1a]">Contact &amp; location</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {field('Phone', 'phone')}
          {field('Second phone', 'phone2')}
          {field('Email', 'email', { type: 'email' })}
          {field('Website', 'website', { placeholder: 'https://…' })}
          {field('Facebook URL', 'facebookUrl')}
          {field('Twitter / X URL', 'twitterUrl')}
          {field('Address / P.O. Box', 'address')}
          {field('Founded year', 'foundedYear', { type: 'number' })}
        </div>
      </section>

      <section className="rounded-2xl border border-[#ecd8e1] bg-white p-5">
        <h2 className="mb-4 font-display text-lg font-bold text-[#2a0a1a]">Fees &amp; class size</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {field('Primary fee', 'feePrimary', { placeholder: 'e.g. TSh 1,200,000 / year' })}
          {field('Nursery / A-Level fee', 'feeNursery')}
          {field('Teachers (count)', 'teachersCount', { type: 'number' })}
          {field('Students (count)', 'studentsCount', { type: 'number' })}
          {field('Student–teacher ratio', 'studentRatio', { placeholder: 'e.g. 1:25' })}
        </div>
      </section>

      <section className="rounded-2xl border border-[#ecd8e1] bg-white p-5">
        <h2 className="mb-4 font-display text-lg font-bold text-[#2a0a1a]">Branding &amp; media</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            {field('Logo URL', 'logoUrl', { placeholder: 'Upload or paste an image URL' })}
            <div className="mt-2 flex items-center gap-3">
              <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && uploadImage(e.target.files[0], 'logoUrl')} className="text-xs" />
              {uploading === 'logoUrl' && <Loader2 className="h-4 w-4 animate-spin text-[#5c0632]" />}
              {form.logoUrl && <img src={form.logoUrl} alt="logo preview" className="h-10 w-10 rounded object-contain border border-[#ecd8e1]" />}
            </div>
          </div>
          <div>
            {field('Cover image URL', 'coverUrl', { placeholder: 'Upload or paste an image URL' })}
            <div className="mt-2 flex items-center gap-3">
              <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && uploadImage(e.target.files[0], 'coverUrl')} className="text-xs" />
              {uploading === 'coverUrl' && <Loader2 className="h-4 w-4 animate-spin text-[#5c0632]" />}
            </div>
          </div>
        </div>
        <div className="mt-4">
          {field('Gallery image URLs (one per line)', 'gallery', { textarea: true })}
          <div className="mt-2 flex items-center gap-3">
            <input type="file" accept="image/*" multiple onChange={(e) => Array.from(e.target.files || []).forEach((f) => uploadImage(f, 'gallery'))} className="text-xs" />
            {uploading === 'gallery' && <Loader2 className="h-4 w-4 animate-spin text-[#5c0632]" />}
            <span className="text-xs text-[#8a6b7b]">Or upload images to add them to the gallery.</span>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[#ecd8e1] bg-white p-5">
        <h2 className="mb-4 font-display text-lg font-bold text-[#2a0a1a]">Academics</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {field('Subjects (one per line)', 'subjects', { textarea: true })}
          {field('A-Level combinations (one per line)', 'combinations', { textarea: true })}
        </div>
      </section>

      <div className="sticky bottom-4 flex items-center gap-3 rounded-xl border border-[#ecd8e1] bg-white/95 p-3 shadow-sm backdrop-blur">
        <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-[#5c0632] px-5 py-2.5 font-semibold text-white hover:bg-[#450425] disabled:opacity-60">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} {saving ? 'Saving…' : 'Save changes'}
        </button>
        {msg && <span className="text-sm font-semibold text-[#8a6a25]">{msg}</span>}
        {err && <span className="text-sm font-semibold text-[#b0243f]">{err}</span>}
      </div>
    </form>
  );
}