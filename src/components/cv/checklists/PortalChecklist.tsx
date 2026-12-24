'use client';

/**
 * Interactive portal application checklist.
 *
 * This is a TOOL: it never renders an ad (see `CvAdSlot` rules), keeps ticks in
 * `localStorage` only, and shows the official source plus the verification date
 * of every single item so the accuracy policy stays visible to the reader.
 */
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { CheckCircle2, ExternalLink, RotateCcw } from 'lucide-react';
import { fillTemplate } from '@/lib/cv/locales';

export interface ChecklistEntry {
  id: string;
  section: string;
  required: boolean;
  label: string;
  help: string;
  sourceUrl: string;
  lastVerified: string;
}

export interface ChecklistSectionCopy {
  id: string;
  heading: string;
}

export interface ChecklistUi {
  checklistHeading: string;
  progressLabel: string;
  resetLabel: string;
  allDoneLabel: string;
  requiredLabel: string;
  recommendedLabel: string;
  sourceLabel: string;
  verifiedLabel: string;
  openPortalLabel: string;
  sections: ChecklistSectionCopy[];
}

function storageKey(portal: string, locale: string) {
  return `cv-checklist:${portal}:${locale}`;
}

/**
 * `localStorage` exposed as an external store so ticks hydrate without a
 * setState-in-effect (no hydration mismatch, no cascading render).
 */
const listeners = new Map<string, Set<() => void>>();

function subscribeKey(key: string, callback: () => void) {
  let set = listeners.get(key);
  if (!set) {
    set = new Set();
    listeners.set(key, set);
  }
  set.add(callback);
  return () => {
    set?.delete(callback);
  };
}

function readKey(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeKey(key: string, value: Record<string, boolean>) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: ticks simply will not persist.
  }
  listeners.get(key)?.forEach((notify) => notify());
}

/** Hostname of a source URL; never throws (the URL came from validated content). */
function sourceHost(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function PortalChecklist({
  portal,
  locale,
  ui,
  items,
  officialName,
  officialUrl,
}: {
  portal: string;
  locale: string;
  ui: ChecklistUi;
  items: ChecklistEntry[];
  officialName: string;
  officialUrl: string;
}) {
  const storeKey = storageKey(portal, locale);

  const subscribe = useCallback(
    (callback: () => void) => subscribeKey(storeKey, callback),
    [storeKey],
  );
  const getSnapshot = useCallback(() => readKey(storeKey), [storeKey]);
  const getServerSnapshot = useCallback(() => null, []);

  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const checked = useMemo(() => {
    const next: Record<string, boolean> = {};
    if (!raw) return next;
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      for (const item of items) {
        if (parsed[item.id] === true) next[item.id] = true;
      }
    } catch {
      // Corrupted storage: start from an empty checklist.
    }
    return next;
  }, [raw, items]);

  const toggle = useCallback(
    (id: string) => {
      const next = { ...checked };
      if (next[id]) delete next[id];
      else next[id] = true;
      writeKey(storeKey, next);
    },
    [checked, storeKey],
  );

  const reset = useCallback(() => writeKey(storeKey, {}), [storeKey]);

  const done = useMemo(
    () => items.filter((item) => checked[item.id]).length,
    [items, checked],
  );
  const total = items.length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  const allDone = total > 0 && done === total;

  const sections = ui.sections
    .map((section) => ({
      ...section,
      entries: items.filter((item) => item.section === section.id),
    }))
    .filter((section) => section.entries.length > 0);
  const grouped = new Set(sections.map((section) => section.id));
  const orphans = items.filter((item) => !grouped.has(item.section));
  if (orphans.length > 0) {
    sections.push({ id: '__rest', heading: '', entries: orphans });
  }

  return (
    <section aria-labelledby="portal-checklist-heading" className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="portal-checklist-heading" className="text-xl font-semibold text-brand-dark">
          {ui.checklistHeading}
        </h2>
        <span className="text-sm text-gray-600" aria-live="polite">
          {fillTemplate(ui.progressLabel, { done: String(done), total: String(total) })}
        </span>
      </div>

      <div
        className="mt-3 h-2 w-full overflow-hidden rounded-full bg-gray-100"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-label={ui.checklistHeading}
      >
        <div
          className="h-2 rounded-full bg-primary transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <a
          href={officialUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          {ui.openPortalLabel}: {officialName}
        </a>
        <button
          type="button"
          onClick={reset}
          disabled={done === 0}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          {ui.resetLabel}
        </button>
      </div>

      {allDone && (
        <p className="mt-3 flex items-start gap-2 rounded-lg bg-primary/5 p-3 text-sm font-medium text-brand-dark">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          {ui.allDoneLabel}
        </p>
      )}

      <div className="mt-5 space-y-6">
        {sections.map((section) => (
          <div key={section.id}>
            {section.heading && (
              <h3 className="text-sm font-bold uppercase tracking-wide text-gray-500">
                {section.heading}
              </h3>
            )}
            <ul className="mt-2 space-y-3">
              {section.entries.map((item) => {
                const inputId = `checklist-${portal}-${item.id}`;
                const isDone = Boolean(checked[item.id]);
                return (
                  <li
                    key={item.id}
                    className={`rounded-lg border p-3 transition-colors ${
                      isDone ? 'border-primary/40 bg-primary/5' : 'border-gray-200 bg-white'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        id={inputId}
                        type="checkbox"
                        checked={isDone}
                        onChange={() => toggle(item.id)}
                        className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-primary"
                      />
                      <div className="min-w-0 flex-1">
                        <label
                          htmlFor={inputId}
                          className={`block cursor-pointer text-sm font-semibold ${
                            isDone ? 'text-gray-500 line-through' : 'text-brand-dark'
                          }`}
                        >
                          {item.label}
                          <span
                            className={`ml-2 inline-block rounded-full px-2 py-0.5 align-middle text-[11px] font-semibold ${
                              item.required
                                ? 'bg-primary/10 text-primary'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {item.required ? ui.requiredLabel : ui.recommendedLabel}
                          </span>
                        </label>
                        <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{item.help}</p>
                        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                          <a
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-10 items-center gap-1 font-medium text-primary hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            {ui.sourceLabel}: {sourceHost(item.sourceUrl)}
                          </a>
                          <span>
                            {fillTemplate(ui.verifiedLabel, { date: item.lastVerified })}
                          </span>
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
