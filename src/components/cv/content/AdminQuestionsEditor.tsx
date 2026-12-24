'use client';

import { useCallback, useEffect, useState } from 'react';
import { CV_COUNTRIES, CV_LOCALES, COUNTRY_CONFIG, LOCALE_CONFIG } from '@/lib/cv/countries';
import { INTERVIEW_JOBS, isJobSlug } from '@/lib/cv-interview/jobs';

interface QuestionFileSummary {
  country: string;
  locale: string;
  job: string;
  size: number;
  updatedAt: string;
}

function formatError(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong';
}

export function AdminQuestionsEditor() {
  const [files, setFiles] = useState<QuestionFileSummary[]>([]);
  const [country, setCountry] = useState<string>('tz');
  const [locale, setLocale] = useState<string>('sw');
  const [job, setJob] = useState<string>('teacher');
  const [jsonText, setJsonText] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [loadingFile, setLoadingFile] = useState(false);
  const [status, setStatus] = useState<string>('');
  const [error, setError] = useState<string>('');

  const refreshList = useCallback(async () => {
    try {
      const response = await fetch('/api/cv/admin/questions?list=1', { cache: 'no-store' });
      const payload = (await response.json()) as { files?: QuestionFileSummary[]; error?: string };
      if (!response.ok) throw new Error(payload.error || 'Could not load the file list');
      setFiles(payload.files ?? []);
    } catch (err) {
      setError(formatError(err));
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/cv/admin/questions?list=1', { cache: 'no-store' })
      .then(async (response) => {
        const payload = (await response.json()) as { files?: QuestionFileSummary[]; error?: string };
        if (cancelled) return;
        if (!response.ok) {
          setError(payload.error || 'Could not load the file list');
          return;
        }
        setFiles(payload.files ?? []);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(formatError(err));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function loadFile(nextCountry = country, nextLocale = locale, nextJob = job) {
    setError('');
    setStatus('');
    if (!isJobSlug(nextJob)) {
      setError('Job must be a lowercase slug such as "teacher" or "graduate".');
      return;
    }
    setLoadingFile(true);
    try {
      const params = new URLSearchParams({ country: nextCountry, locale: nextLocale, job: nextJob });
      const response = await fetch(`/api/cv/admin/questions?${params.toString()}`, { cache: 'no-store' });
      const payload = (await response.json()) as { data?: unknown; error?: string };
      if (!response.ok) throw new Error(payload.error || 'Could not load the question file');
      setCountry(nextCountry);
      setLocale(nextLocale);
      setJob(nextJob);
      setJsonText(JSON.stringify(payload.data, null, 2));
      setStatus(`Loaded ${nextCountry}/${nextLocale}/${nextJob}.json`);
    } catch (err) {
      setError(formatError(err));
    } finally {
      setLoadingFile(false);
    }
  }

  function startNew() {
    setError('');
    setStatus('');
    setJsonText(
      JSON.stringify(
        {
          title: '',
          seoTitle: '',
          seoDescription: '',
          intro: '',
          job,
          country,
          locale,
          questions: [{ q: '', a: '' }],
          faqs: [],
          tips: [],
        },
        null,
        2,
      ),
    );
  }

  function validateText(text: string): { ok: true; data: Record<string, unknown> } | { ok: false; message: string } {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch (err) {
      return { ok: false, message: `Invalid JSON: ${formatError(err)}` };
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, message: 'The JSON root must be an object.' };
    }
    const data = parsed as Record<string, unknown>;
    if (typeof data.title !== 'string' || data.title.trim().length === 0) {
      return { ok: false, message: 'A non-empty "title" field is required.' };
    }
    if (!Array.isArray(data.questions) || data.questions.length === 0) {
      return { ok: false, message: '"questions" must be a non-empty array of { q, a } objects.' };
    }
    for (let i = 0; i < data.questions.length; i += 1) {
      const item = data.questions[i] as Record<string, unknown> | null;
      if (
        !item ||
        typeof item !== 'object' ||
        typeof item.q !== 'string' ||
        item.q.trim().length === 0 ||
        typeof item.a !== 'string' ||
        item.a.trim().length === 0
      ) {
        return { ok: false, message: `Question ${i + 1} must have non-empty q and a strings.` };
      }
    }
    if (data.faqs !== undefined) {
      if (!Array.isArray(data.faqs)) {
        return { ok: false, message: '"faqs" must be an array.' };
      }
      for (let i = 0; i < data.faqs.length; i += 1) {
        const item = data.faqs[i] as Record<string, unknown> | null;
        if (
          !item ||
          typeof item !== 'object' ||
          typeof item.q !== 'string' ||
          typeof item.a !== 'string'
        ) {
          return { ok: false, message: `FAQ ${i + 1} must have q and a strings.` };
        }
      }
    }
    if (data.tips !== undefined && (!Array.isArray(data.tips) || !data.tips.every((tip) => typeof tip === 'string'))) {
      return { ok: false, message: '"tips" must be an array of strings.' };
    }
    return { ok: true, data };
  }

  async function saveFile() {
    setError('');
    setStatus('');
    if (!isJobSlug(job)) {
      setError('Job must be a lowercase slug such as "teacher" or "graduate".');
      return;
    }
    const checked = validateText(jsonText);
    if (!checked.ok) {
      setError(checked.message);
      return;
    }
    setBusy(true);
    try {
      const response = await fetch('/api/cv/admin/questions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ country, locale, job, data: checked.data }),
      });
      const payload = (await response.json()) as { data?: unknown; error?: string };
      if (!response.ok) throw new Error(payload.error || 'Could not save the question file');
      setJsonText(JSON.stringify(payload.data, null, 2));
      setStatus(`Saved ${country}/${locale}/${job}.json`);
      await refreshList();
    } catch (err) {
      setError(formatError(err));
    } finally {
      setBusy(false);
    }
  }

  async function deleteFile() {
    setError('');
    setStatus('');
    if (!isJobSlug(job)) {
      setError('Job must be a lowercase slug such as "teacher" or "graduate".');
      return;
    }
    if (!window.confirm(`Delete ${country}/${locale}/${job}.json permanently?`)) return;
    setBusy(true);
    try {
      const params = new URLSearchParams({ country, locale, job });
      const response = await fetch(`/api/cv/admin/questions?${params.toString()}`, { method: 'DELETE' });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || 'Could not delete the question file');
      setStatus(`Deleted ${country}/${locale}/${job}.json`);
      setJsonText('');
      await refreshList();
    } catch (err) {
      setError(formatError(err));
    } finally {
      setBusy(false);
    }
  }

  const disabled = busy || loadingFile;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-white p-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
            Country
            <select
              value={country}
              onChange={(event) => {
                setCountry(event.target.value);
                setStatus('');
              }}
              className="h-11 rounded-lg border border-border bg-white px-2 text-sm text-foreground"
            >
              {CV_COUNTRIES.map((code) => (
                <option key={code} value={code}>
                  {COUNTRY_CONFIG[code].name} ({code})
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
            Locale
            <select
              value={locale}
              onChange={(event) => {
                setLocale(event.target.value);
                setStatus('');
              }}
              className="h-11 rounded-lg border border-border bg-white px-2 text-sm text-foreground"
            >
              {CV_LOCALES.map((code) => (
                <option key={code} value={code}>
                  {LOCALE_CONFIG[code].nativeLabel} ({code})
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
            Job slug
            <input
              value={job}
              onChange={(event) => {
                setJob(event.target.value.trim().toLowerCase());
                setStatus('');
              }}
              list="cv-interview-job-slugs"
              className="h-11 w-44 rounded-lg border border-border bg-white px-2 text-sm text-foreground"
            />
            <datalist id="cv-interview-job-slugs">
              {INTERVIEW_JOBS.map((slug) => (
                <option key={slug} value={slug} />
              ))}
            </datalist>
          </label>
          <button
            type="button"
            onClick={() => void loadFile()}
            disabled={disabled}
            className="h-11 rounded-lg border border-border px-3 text-sm font-semibold hover:border-primary disabled:opacity-50"
          >
            {loadingFile ? 'Loading…' : 'Load'}
          </button>
          <button
            type="button"
            onClick={startNew}
            disabled={disabled}
            className="h-11 rounded-lg border border-border px-3 text-sm font-semibold hover:border-primary disabled:opacity-50"
          >
            New skeleton
          </button>
          <button
            type="button"
            onClick={() => void saveFile()}
            disabled={disabled}
            className="h-11 rounded-lg bg-[#5c0632] px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? 'Saving…' : 'Save'}
          </button>
          <button
            type="button"
            onClick={() => void deleteFile()}
            disabled={disabled}
            className="h-11 rounded-lg border border-red-200 px-3 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            Delete
          </button>
        </div>

        {status && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{status}</p>}
        {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}

        <label className="mt-4 block text-xs font-medium text-muted-foreground">
          JSON for {country}/{locale}/{job}.json
        </label>
        <textarea
          value={jsonText}
          onChange={(event) => setJsonText(event.target.value)}
          spellCheck={false}
          rows={22}
          placeholder='Click "Load" to edit an existing file or "New skeleton" to start one.'
          className="mt-1 w-full rounded-xl border border-border bg-white p-3 font-mono text-xs leading-relaxed text-foreground"
        />
        <p className="mt-2 text-xs text-muted-foreground">
          Content files are published only when they have at least 15 questions. Save runs a basic shape check before writing.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-white p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-foreground">
            Question files ({files.length})
          </h2>
          <button
            type="button"
            onClick={() => void refreshList()}
            disabled={disabled}
            className="text-xs font-semibold text-[#5c0632] hover:underline disabled:opacity-50"
          >
            Refresh
          </button>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="py-2 pr-3">Country</th>
                <th className="py-2 pr-3">Locale</th>
                <th className="py-2 pr-3">Job</th>
                <th className="py-2 pr-3">Size</th>
                <th className="py-2 pr-3">Updated</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {files.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-muted-foreground">
                    No question files found.
                  </td>
                </tr>
              ) : (
                files.map((file) => {
                  const active = file.country === country && file.locale === locale && file.job === job;
                  return (
                    <tr
                      key={`${file.country}/${file.locale}/${file.job}`}
                      className={`border-b last:border-0 ${active ? 'bg-[#faf3f7]' : ''}`}
                    >
                      <td className="py-2 pr-3">{file.country}</td>
                      <td className="py-2 pr-3">{file.locale}</td>
                      <td className="py-2 pr-3 font-medium">{file.job}</td>
                      <td className="py-2 pr-3 text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</td>
                      <td className="py-2 pr-3 text-xs text-muted-foreground">
                        {new Date(file.updatedAt).toLocaleDateString('en-GB')}
                      </td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() => void loadFile(file.country, file.locale, file.job)}
                          disabled={disabled}
                          className="text-xs font-semibold text-[#5c0632] hover:underline disabled:opacity-50"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
