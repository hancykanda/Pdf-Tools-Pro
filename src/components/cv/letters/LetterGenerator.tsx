'use client';

import * as React from 'react';
import {
  AlertTriangle,
  Copy,
  Download,
  FileText,
  FileType2,
  Printer,
  RefreshCw,
  WandSparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from '@/components/ui/sonner';
import { CvPremiumBadge } from '@/components/cv/CvPremiumBadge';
import { CvUpgradeNote } from '@/components/cv/CvUpgradeNote';
import {
  buildLetterBody,
  buildLetterHtml,
  buildLetterPlain,
  fieldKeysFor,
  filenameFor,
  formatDate,
} from '@/lib/cv-letters/build';
import type { LetterContent, LetterKind, LetterTypeEntry } from '@/lib/cv-letters/types';
import { letterTypeMap } from '@/lib/cv-letters/types';

interface LetterGeneratorProps {
  kind: LetterKind;
  country: string;
  locale: string;
  /** Parsed JSON for this (country, locale) — every visible string comes from here. */
  content: LetterContent;
  /** Ordered list of job/letter types with localized labels. */
  letterTypes: { key: string; label: string }[];
  /** href for the sibling letter tool, shown under the actions row. */
  siblingToolHref: string;
}

const ACCENT_SWATCHES = ['#450425', '#1d4ed8', '#0f766e', '#b45309', '#111827'];

type LetterheadStyle = 'classic' | 'modern' | 'minimal';

/** Loosely typed aliases: shared chrome is owned by another agent and may take extra props. */
const PremiumBadge = CvPremiumBadge as unknown as React.ComponentType<Record<string, unknown>>;
const UpgradeNote = CvUpgradeNote as unknown as React.ComponentType<Record<string, unknown>>;

export default function LetterGenerator({
  kind,
  country,
  locale,
  content,
  letterTypes,
  siblingToolHref,
}: LetterGeneratorProps) {
  const ui = content.ui;
  const typeMap = letterTypes;
  const addressing = content.addressing;

  const initialFields = React.useMemo(() => {
    const out: Record<string, string> = {};
    for (const key of fieldKeysFor(kind)) {
      out[key] = content.samples[key] ?? '';
    }
    out.date = formatDate(new Date(), addressing.dateFormat);
    return out;
  }, [kind, content.samples, addressing.dateFormat]);

  const [fields, setFields] = React.useState<Record<string, string>>(initialFields);
  const [typeKey, setTypeKey] = React.useState<string>(typeMap[0]?.key ?? '');
  const [variant, setVariant] = React.useState(0);
  const [subjectIdx, setSubjectIdx] = React.useState(0);
  const [editedBody, setEditedBody] = React.useState('');
  const [dirty, setDirty] = React.useState(false);
  /** Generated body at the moment editing began — used to detect later form changes. */
  const [editedAgainst, setEditedAgainst] = React.useState('');
  const [dismissedSync, setDismissedSync] = React.useState(false);
  const [letterhead, setLetterhead] = React.useState<LetterheadStyle>('classic');
  const [accent, setAccent] = React.useState(ACCENT_SWATCHES[0]);
  const [busy, setBusy] = React.useState<'pdf' | 'docx' | null>(null);
  const [copied, setCopied] = React.useState(false);
  const [showUpgrade, setShowUpgrade] = React.useState(false);

  const entry: LetterTypeEntry | undefined = React.useMemo(() => {
    const map = letterTypeMap(content);
    return map[typeKey] ?? Object.values(map)[0];
  }, [content, typeKey]);

  const generated = React.useMemo(() => {
    if (!entry) return '';
    return buildLetterBody(kind, addressing, entry, fields, variant, subjectIdx);
  }, [kind, addressing, entry, fields, variant, subjectIdx]);

  // Derived preview: when the user hasn't edited it, show the generated body
  // directly; once edited, show their text until they choose "Sync to form".
  const body = dirty ? editedBody : generated;
  // Only warn about staleness once form/type/variant changes diverge from the
  // template the user started editing, not on the first keystroke itself.
  const needsSync = dirty && editedBody !== generated && editedAgainst !== generated;

  const syncToForm = () => {
    setEditedBody(generated);
    setEditedAgainst(generated);
    setDirty(false);
    setDismissedSync(false);
  };

  const setField = (key: string, value: string) =>
    setFields((prev) => ({ ...prev, [key]: value }));

  const downloadDocument = async (target: 'pdf' | 'docx') => {
    setBusy(target);
    try {
      const html = buildLetterHtml({ kind, locale, content, fields, body, letterhead, accent });
      const base = filenameFor(kind, country, fields.fullName);
      const endpoint = target === 'pdf' ? '/api/cv/render-pdf' : '/api/cv/render-docx';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          html,
          filename: `${base}.${target}`,
          ...(target === 'pdf' ? { country } : {}),
        }),
      });
      if (res.status === 403 && target === 'docx') {
        setShowUpgrade(true);
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${base}.${target}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast(ui.buttons.failed, { variant: 'error' });
    } finally {
      setBusy(null);
    }
  };

  const copyText = async () => {
    const text = buildLetterPlain({ kind, locale, content, fields, body });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast(ui.buttons.failed, { variant: 'error' });
    }
  };

  const renderField = (key: string) => (
    <div key={key} className={key === 'recipientAddress' || key === 'address' || key === 'skills' || key === 'achievement' ? 'min-w-0 sm:col-span-2' : 'min-w-0'}>
      <Label htmlFor={`cv-letter-${key}`} className="text-xs font-semibold text-gray-600">
        {ui.fields[key]}
      </Label>
      {key === 'recipientAddress' || key === 'address' || key === 'skills' || key === 'achievement' ? (
        <Textarea
          id={`cv-letter-${key}`}
          rows={key === 'recipientAddress' || key === 'address' ? 2 : 2}
          value={fields[key] ?? ''}
          onChange={(e) => setField(key, e.target.value)}
          placeholder={content.samples[key]}
          className="mt-1 text-sm"
        />
      ) : (
        <Input
          id={`cv-letter-${key}`}
          type="text"
          value={fields[key] ?? ''}
          onChange={(e) => setField(key, e.target.value)}
          placeholder={content.samples[key]}
          list={key === 'authority' ? 'cv-letter-authorities' : undefined}
          className="mt-1"
        />
      )}
    </div>
  );

  const sections: { title: string | undefined; keys: string[] }[] =
    kind === 'application'
      ? [
          { title: ui.headings.sender, keys: ['fullName', 'address', 'phone', 'email', 'date'] },
          {
            title: ui.headings.recipient,
            keys: ['recipient', 'recipientAddress', 'authority', 'greetingName'],
          },
          { title: ui.headings.job, keys: ['jobTitle', 'refNumber', 'experience', 'skills'] },
        ]
      : [
          {
            title: ui.headings.sender,
            keys: ['fullName', 'refereeTitle', 'refereeOrg', 'address', 'contact', 'date'],
          },
          { title: ui.headings.recipient, keys: ['recipient', 'recipientAddress', 'greetingName'] },
          {
            title: ui.headings.candidate,
            keys: ['candidateName', 'role', 'company', 'relationship', 'duration', 'achievement'],
          },
        ];

  return (
    <div className="cv-letter-generator">
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #cv-letter-sheet, #cv-letter-sheet * { visibility: visible !important; }
          #cv-letter-sheet { position: absolute !important; left: 0; top: 0; width: 100%; border: 0 !important; box-shadow: none !important; }
          #cv-letter-sheet textarea { display: none !important; }
          .cv-letter-print-only { display: block !important; }
          .cv-letter-print-hide { display: none !important; }
        }
      `}</style>

      <datalist id="cv-letter-authorities">
        {content.authorities.map((a) => (
          <option key={a} value={a} />
        ))}
      </datalist>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        {/* ---------------- Form column ---------------- */}
        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{ui.headings.type}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <select
                aria-label={ui.headings.type}
                value={typeKey}
                onChange={(e) => {
                  setTypeKey(e.target.value);
                  setVariant(0);
                  setSubjectIdx(0);
                }}
                className="h-10 w-full rounded-lg border border-[#dcc3cf] bg-white px-3 text-sm font-medium text-[#3a2030] focus:border-[#5c0632] focus:outline-none"
              >
                {typeMap.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>

              {entry && (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-auto min-h-11 min-w-0 whitespace-normal px-2 py-2 text-center leading-tight"
                    onClick={() => setSubjectIdx((i) => i + 1)}
                  >
                    <FileText className="h-4 w-4 shrink-0" /> {ui.help.variant}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-auto min-h-11 min-w-0 whitespace-normal px-2 py-2 text-center leading-tight"
                    onClick={() => setVariant((i) => i + 1)}
                  >
                    <WandSparkles className="h-4 w-4 shrink-0" /> {ui.help.variant}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {sections.map((section) => (
            <Card key={section.title}>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{section.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {section.keys.map(renderField)}
                </div>
              </CardContent>
            </Card>
          ))}

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{ui.headings.letterhead}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {(['classic', 'modern', 'minimal'] as const).map((style) => (
                  <Button
                    key={style}
                    type="button"
                    size="sm"
                    variant={letterhead === style ? 'default' : 'outline'}
                    className="h-auto min-h-11 min-w-0 flex-1 basis-28 whitespace-normal px-2 py-2 text-center leading-tight"
                    onClick={() => setLetterhead(style)}
                  >
                    {ui.letterheads[style]}
                  </Button>
                ))}
              </div>
              <div>
                <Label className="text-xs font-semibold text-gray-600">{ui.headings.accent}</Label>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  {ACCENT_SWATCHES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={c}
                      onClick={() => setAccent(c)}
                      className={`h-11 w-11 shrink-0 rounded-full border-2 ${
                        accent === c ? 'border-gray-900' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                  <input
                    type="color"
                    value={accent}
                    onChange={(e) => setAccent(e.target.value)}
                    aria-label={ui.headings.accent}
                    className="h-11 w-14 shrink-0 cursor-pointer rounded-md border border-input bg-background p-1 [&::-webkit-color-swatch]:rounded [&::-webkit-color-swatch]:border-none [&::-moz-color-swatch]:rounded [&::-moz-color-swatch]:border-none"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {entry && entry.tips.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{ui.headings.tips}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1.5 pl-4 text-sm text-gray-600">
                  {entry.tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>

        {/* ---------------- Preview column ---------------- */}
        <div className="min-w-0 space-y-4">
          {needsSync && !dismissedSync && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span className="min-w-0 flex-1">{ui.help.staleNote}</span>
              <Button size="sm" className="min-h-11" onClick={syncToForm}>
                <RefreshCw className="h-4 w-4 shrink-0" /> {ui.help.regenerate}
              </Button>
              <Button size="sm" variant="ghost" className="min-h-11" onClick={() => setDismissedSync(true)}>
                {ui.help.keepEdits}
              </Button>
            </div>
          )}

          <Card className="overflow-hidden">
            <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 border-b bg-gray-50 py-3">
              <CardTitle className="text-base">{ui.headings.preview}</CardTitle>
              <Button type="button" variant="outline" size="sm" className="min-h-11 shrink-0" onClick={syncToForm}>
                <RefreshCw className="h-4 w-4 shrink-0" /> {ui.help.regenerate}
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <div
                id="cv-letter-sheet"
                className="mx-auto my-4 w-[calc(100%-2rem)] max-w-[780px] bg-white p-6 shadow-sm ring-1 ring-gray-200 [overflow-wrap:anywhere] sm:p-10"
                style={{ fontFamily: letterhead === 'minimal' ? 'Arial, sans-serif' : 'Georgia, serif' }}
              >
                {/* Letterhead (visual mirror of the exported document) */}
                <div
                  className={
                    letterhead === 'classic'
                      ? 'border-b-2 pb-3 text-center'
                      : letterhead === 'modern'
                        ? 'flex flex-wrap items-end justify-between gap-2 border-b-2 pb-3'
                        : 'pb-3'
                  }
                  style={{ borderColor: letterhead === 'minimal' ? 'transparent' : accent }}
                >
                  <div>
                    <div
                      className="text-xl font-bold"
                      style={{ color: letterhead === 'modern' ? accent : undefined }}
                    >
                      {fields.fullName}
                    </div>
                    {kind === 'reference' && (fields.refereeTitle || fields.refereeOrg) && (
                      <div className="text-xs text-gray-600">
                        {[fields.refereeTitle, fields.refereeOrg].filter(Boolean).join(' · ')}
                      </div>
                    )}
                  </div>
                  {letterhead !== 'classic' && (
                    <div className="text-right text-xs text-gray-600">
                      <div style={{ whiteSpace: 'pre-line' }}>
                        {kind === 'application'
                          ? [fields.address, fields.phone, fields.email].filter(Boolean).join('\n')
                          : [fields.address, fields.contact].filter(Boolean).join('\n')}
                      </div>
                    </div>
                  )}
                  {letterhead === 'classic' && (
                    <div className="text-xs text-gray-600" style={{ whiteSpace: 'pre-line' }}>
                      {kind === 'application'
                        ? [fields.address, [fields.phone, fields.email].filter(Boolean).join(' · ')].filter(Boolean).join('\n')
                        : [fields.address, fields.contact].filter(Boolean).join('\n')}
                    </div>
                  )}
                </div>

                {/* Date + recipient block (follows country conventions) */}
                <div className="mt-4 text-sm leading-relaxed">
                  {addressing.dateLabel && (
                    <div>{`${addressing.dateLabel} ${fields.date}`}</div>
                  )}
                  <div className="mt-3" style={{ whiteSpace: 'pre-line' }}>
                    {`${addressing.salutationLabel} ${fields.recipient}\n${fields.recipientAddress}`}
                  </div>
                </div>

                {/* Editable letter body */}
                <Textarea
                  value={body}
                  onChange={(e) => {
                    if (!dirty) setEditedAgainst(generated);
                    setEditedBody(e.target.value);
                    setDirty(true);
                    setDismissedSync(false);
                  }}
                  rows={26}
                  className="mt-4 w-full resize-y rounded-none border-0 p-0 text-sm leading-relaxed shadow-none focus-visible:ring-0"
                  style={{ fontFamily: 'inherit' }}
                />

                {/* Print-only mirror of the editable area */}
                <div
                  className="cv-letter-print-only hidden text-sm leading-relaxed"
                  style={{ whiteSpace: 'pre-wrap' }}
                >
                  {body}
                </div>
              </div>
              <p className="border-t bg-gray-50 px-4 py-2 text-xs text-gray-500">{ui.help.editNote}</p>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="cv-letter-print-hide flex flex-wrap items-center gap-2">
            <Button onClick={() => downloadDocument('pdf')} disabled={busy !== null}>
              {busy === 'pdf' ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {busy === 'pdf' ? ui.buttons.pdfBusy : ui.buttons.pdf}
            </Button>
            <Button variant="outline" onClick={() => downloadDocument('docx')} disabled={busy !== null}>
              {busy === 'docx' ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <FileType2 className="h-4 w-4" />
              )}
              {busy === 'docx' ? ui.buttons.docxBusy : ui.buttons.docx}
              <span className="ml-1">
                <PremiumBadge label={ui.premium.badge}>{ui.premium.badge}</PremiumBadge>
              </span>
            </Button>
            <Button variant="outline" onClick={copyText}>
              <Copy className="h-4 w-4" />
              {copied ? ui.buttons.copied : ui.buttons.copy}
            </Button>
            <Button variant="ghost" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              {ui.buttons.print}
            </Button>
          </div>

          {showUpgrade && (
            <UpgradeNote
              href="/upgrade"
              title={ui.premium.upgradeTitle}
              message={ui.premium.upgradeBody}
              ctaLabel={ui.premium.upgradeCta}
            >
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                <p className="font-semibold">{ui.premium.upgradeTitle}</p>
                <p>{ui.premium.upgradeBody}</p>
                <a href="/upgrade" className="mt-1 inline-block font-semibold underline">
                  {ui.premium.upgradeCta}
                </a>
              </div>
            </UpgradeNote>
          )}

          {siblingToolHref && (
            <p className="text-sm text-gray-600">
              {ui.links.siblingTool}:{' '}
              <a href={siblingToolHref} className="font-semibold text-[#450425] underline-offset-2 hover:underline">
                {ui.links.siblingTool}
              </a>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
