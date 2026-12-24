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
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from '@/components/ui/sonner';
import { CvPremiumBadge } from '@/components/cv/CvPremiumBadge';
import { CvUpgradeNote } from '@/components/cv/CvUpgradeNote';
import type { CvLocale } from '@/lib/cv/countries';
import type { FormalAddressing } from '@/lib/cv-formal/addressing';
import {
  buildFormalBody,
  buildFormalHtml,
  buildFormalPlain,
  extractTokens,
  formatDate,
  type FormalFormValues,
} from '@/lib/cv-formal/build';
import { formalSamples } from '@/lib/cv-formal/samples';
import type { FormalLetterEntry, FormalLetterType } from '@/lib/cv-formal/types';
import { fieldLabel, formalUi } from '@/lib/cv-formal/ui';

interface LetterEditorProps {
  country: string;
  locale: string;
  type: FormalLetterType;
  entry: FormalLetterEntry;
  addressing: FormalAddressing;
}

/** Fields that hold longer prose → rendered as textareas. */
const LONG_FIELDS = new Set([
  'reason',
  'issue',
  'desiredAction',
  'achievement',
  'remedy',
  'purpose',
  'paymentPlan',
  'senderAddress',
  'recipientAddress',
  'organization',
  'senderContact',
  'noticePeriod',
  'period',
  'travelDates',
]);

/** Loosely typed aliases: shared chrome is owned by another agent. */
const PremiumBadge = CvPremiumBadge as unknown as React.ComponentType<Record<string, unknown>>;
const UpgradeNote = CvUpgradeNote as unknown as React.ComponentType<Record<string, unknown>>;

const HEADER_FIELDS = ['recipientName', 'recipientTitle', 'recipientAddress', 'greetingName'] as const;

export default function LetterEditor({ country, locale, type, entry, addressing }: LetterEditorProps) {
  const ui = formalUi(locale as CvLocale);
  const tokens = React.useMemo(() => extractTokens(entry.sampleLetter), [entry.sampleLetter]);

  const initialValues = React.useMemo<FormalFormValues>(() => {
    const samples = formalSamples(locale as CvLocale);
    const values: FormalFormValues = {
      date: formatDate(new Date(), addressing.dateFormat),
      recipientName: '',
      recipientTitle: '',
      recipientAddress: '',
      greetingName: '',
    };
    for (const key of [...HEADER_FIELDS, ...tokens]) {
      values[key] = samples[key] ?? '';
    }
    return values;
  }, [locale, addressing.dateFormat, tokens]);

  const [values, setValues] = React.useState<FormalFormValues>(initialValues);
  const [edited, setEdited] = React.useState('');
  const [dirty, setDirty] = React.useState(false);
  /** Body text when editing began — used to detect later form changes. */
  const [editedAgainst, setEditedAgainst] = React.useState('');
  const [dismissedSync, setDismissedSync] = React.useState(false);
  const [busy, setBusy] = React.useState<'pdf' | 'docx' | null>(null);
  const [copied, setCopied] = React.useState(false);
  const [showUpgrade, setShowUpgrade] = React.useState(false);

  const generated = React.useMemo(() => buildFormalBody(entry, addressing, values), [entry, addressing, values]);
  const body = dirty ? edited : generated;
  const needsSync = dirty && edited !== generated && editedAgainst !== generated;

  const syncToForm = () => {
    setEdited(generated);
    setEditedAgainst(generated);
    setDirty(false);
    setDismissedSync(false);
  };

  const resetForm = () => {
    setValues(initialValues);
    setEdited('');
    setEditedAgainst('');
    setDirty(false);
    setDismissedSync(false);
  };

  const setField = (key: string, value: string) => setValues((prev) => ({ ...prev, [key]: value }));

  const downloadDocument = async (target: 'pdf' | 'docx') => {
    setBusy(target);
    try {
      const html = buildFormalHtml({ country, locale, entry, addressing, values, body });
      const base = `${type}-letter-${country}`;
      const endpoint = target === 'pdf' ? '/api/cv/render-pdf' : '/api/cv/render-docx';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html, filename: `${base}.${target}`, country }),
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
    try {
      await navigator.clipboard.writeText(
        buildFormalPlain({ country, addressing, values, body }),
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast(ui.buttons.failed, { variant: 'error' });
    }
  };

  const renderField = (key: string, span = false) => (
    <div key={key} className={span ? 'min-w-0 sm:col-span-2' : 'min-w-0'}>
      <Label htmlFor={`cv-formal-${key}`} className="text-xs font-semibold text-gray-600">
        {fieldLabel(ui, key)}
      </Label>
      {LONG_FIELDS.has(key) ? (
        <Textarea
          id={`cv-formal-${key}`}
          rows={2}
          value={values[key] ?? ''}
          onChange={(e) => setField(key, e.target.value)}
          className="mt-1 text-sm"
        />
      ) : (
        <Input
          id={`cv-formal-${key}`}
          type="text"
          value={values[key] ?? ''}
          onChange={(e) => setField(key, e.target.value)}
          className="mt-1"
        />
      )}
    </div>
  );

  return (
    <div className="cv-formal-editor">
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #cv-formal-sheet, #cv-formal-sheet * { visibility: visible !important; }
          #cv-formal-sheet { position: absolute !important; left: 0; top: 0; width: 100%; border: 0 !important; box-shadow: none !important; }
          #cv-formal-sheet textarea { display: none !important; }
          .cv-formal-print-only { display: block !important; }
          .cv-formal-print-hide { display: none !important; }
        }
      `}</style>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        {/* ---------------- Form column (no ads — this is a tool) ---------------- */}
        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{ui.headings.fields}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs text-gray-500">{ui.help.fieldsHint}</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {HEADER_FIELDS.map((key) => renderField(key))}
                {renderField('date')}
                {renderField('senderName')}
                {renderField('organization')}
                {tokens.map((key) => renderField(key, LONG_FIELDS.has(key)))}
              </div>
              <Button type="button" variant="ghost" size="sm" className="min-h-11" onClick={resetForm}>
                <RefreshCw className="h-4 w-4 shrink-0" /> {ui.help.reset}
              </Button>
            </CardContent>
          </Card>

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
                id="cv-formal-sheet"
                className="mx-auto my-4 w-[calc(100%-2rem)] max-w-[780px] bg-white p-6 shadow-sm ring-1 ring-gray-200 [overflow-wrap:anywhere] sm:p-10"
                style={{ fontFamily: 'Georgia, serif' }}
              >
                <div className="border-b-2 border-[#450425] pb-3">
                  <div className="text-xl font-bold">{values.senderName}</div>
                  <div className="text-xs text-gray-600" style={{ whiteSpace: 'pre-line' }}>
                    {[values.organization, values.senderAddress, values.senderContact].filter(Boolean).join('\n')}
                  </div>
                </div>

                <div className="mt-4 text-sm leading-relaxed">
                  {addressing.dateLabel && <div>{`${addressing.dateLabel} ${values.date}`}</div>}
                  <div className="mt-3" style={{ whiteSpace: 'pre-line' }}>
                    {[
                      `${addressing.salutationLabel} ${[values.recipientName, values.recipientTitle]
                        .map((p) => (p ?? '').trim())
                        .filter(Boolean)
                        .join(', ')}`.trim(),
                      values.recipientAddress ?? '',
                    ]
                      .filter(Boolean)
                      .join('\n')}
                  </div>
                </div>

                <Textarea
                  value={body}
                  onChange={(e) => {
                    if (!dirty) setEditedAgainst(generated);
                    setEdited(e.target.value);
                    setDirty(true);
                    setDismissedSync(false);
                  }}
                  rows={24}
                  className="mt-4 w-full resize-y rounded-none border-0 p-0 text-sm leading-relaxed shadow-none focus-visible:ring-0"
                  style={{ fontFamily: 'inherit' }}
                />

                <div
                  className="cv-formal-print-only hidden text-sm leading-relaxed"
                  style={{ whiteSpace: 'pre-wrap' }}
                >
                  {body}
                </div>
              </div>
              <p className="border-t bg-gray-50 px-4 py-2 text-xs text-gray-500">{ui.help.editNote}</p>
            </CardContent>
          </Card>

          {/* Actions — no ads anywhere inside this editor. */}
          <div className="cv-formal-print-hide flex flex-wrap items-center gap-2">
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
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <FileText className="h-3.5 w-3.5" />
              {ui.premium.pdfNote}
            </span>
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
        </div>
      </div>
    </div>
  );
}
