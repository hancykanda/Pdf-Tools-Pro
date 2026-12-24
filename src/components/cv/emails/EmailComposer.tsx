'use client';

import * as React from 'react';
import { Check, Copy, Mail, RotateCcw, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from '@/components/ui/sonner';
import { COUNTRY_CONFIG, type CvCountry, type CvLocale } from '@/lib/cv/countries';
import {
  composeEmail,
  extractPlaceholders,
  hasUnfilledPlaceholders,
  type EmailTab,
} from '@/lib/cv-emails/build';
import { emailFieldSpecs } from '@/lib/cv-emails/fields';
import { emailUi } from '@/lib/cv-emails/ui';
import type { ApplicationEmailContent } from '@/lib/cv-emails/types';

interface EmailComposerProps {
  country: CvCountry;
  locale: CvLocale;
  /** Localized content for this (country, locale, job). */
  content: ApplicationEmailContent;
  /** Localized job label, used as the sample for the `position` field. */
  jobLabel: string;
}

/**
 * Fill-in composer for the application email and its follow-up.
 *
 * Renders only the placeholders that actually appear in the JSON templates,
 * seeds them with neutral samples and copies the finished text to the
 * clipboard. No ads are rendered here — this is the tool surface.
 */
export default function EmailComposer({ country, locale, content, jobLabel }: EmailComposerProps) {
  const ui = emailUi(locale);
  const specs = React.useMemo(() => {
    const all = emailFieldSpecs(locale, country, {
      jobLabel,
      portalName: COUNTRY_CONFIG[country].portal.name,
    });
    const used = new Set<string>();
    for (const text of [
      content.bodyTemplate,
      content.followUp.subject,
      content.followUp.body,
      ...content.subjectLines,
    ]) {
      for (const key of extractPlaceholders(text)) used.add(key);
    }
    return all.filter((spec) => used.has(spec.key));
  }, [locale, country, jobLabel, content]);

  const initialValues = React.useMemo(() => {
    const out: Record<string, string> = {};
    for (const spec of specs) out[spec.key] = spec.sample;
    return out;
  }, [specs]);

  const [values, setValues] = React.useState<Record<string, string>>(initialValues);
  const [subjectIndex, setSubjectIndex] = React.useState(0);
  const [tab, setTab] = React.useState<EmailTab>('email');
  const [draft, setDraft] = React.useState('');
  const [dirty, setDirty] = React.useState(false);
  const [copiedSubject, setCopiedSubject] = React.useState(false);
  const [copiedEmail, setCopiedEmail] = React.useState(false);

  const generated = React.useMemo(
    () => composeEmail(content, values, { subjectIndex, tab }),
    [content, values, subjectIndex, tab],
  );
  const body = dirty ? draft : generated.body;

  const switchTab = (next: EmailTab) => {
    setTab(next);
    setDirty(false);
    setDraft('');
  };

  const setField = (key: string, value: string) => {
    const nextValues = { ...values, [key]: value };
    setValues(nextValues);
    if (!dirty) setDraft(composeEmail(content, nextValues, { subjectIndex, tab }).body);
  };

  const pickSubject = (index: number) => {
    setSubjectIndex(index);
    if (!dirty && tab === 'email') {
      setDraft(composeEmail(content, values, { subjectIndex: index, tab }).body);
    }
  };

  const reset = () => {
    setValues(initialValues);
    setSubjectIndex(0);
    setDirty(false);
    setDraft('');
  };

  const copyText = async (text: string, mark: 'subject' | 'email') => {
    try {
      await navigator.clipboard.writeText(text);
      if (mark === 'subject') {
        setCopiedSubject(true);
        window.setTimeout(() => setCopiedSubject(false), 1800);
      } else {
        setCopiedEmail(true);
        window.setTimeout(() => setCopiedEmail(false), 1800);
      }
    } catch {
      toast(ui.composer.copyFailed, { variant: 'error' });
    }
  };

  const unfilled = hasUnfilledPlaceholders(body);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-brand-dark">{ui.composer.heading}</h2>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label={ui.composer.heading}>
          <Button
            type="button"
            role="tab"
            aria-selected={tab === 'email'}
            size="sm"
            className="min-h-11"
            variant={tab === 'email' ? 'default' : 'outline'}
            onClick={() => switchTab('email')}
          >
            <Mail className="h-4 w-4 shrink-0" /> {ui.composer.emailTab}
          </Button>
          <Button
            type="button"
            role="tab"
            aria-selected={tab === 'followUp'}
            size="sm"
            className="min-h-11"
            variant={tab === 'followUp' ? 'default' : 'outline'}
            onClick={() => switchTab('followUp')}
          >
            <Send className="h-4 w-4 shrink-0" /> {ui.composer.followUpTab}
          </Button>
        </div>
      </div>

      <p className="text-sm text-gray-600">{ui.composer.fillNote}</p>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        {/* Fields */}
        <Card className="min-w-0">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{ui.composer.fieldsHeading}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {specs.map((spec) => (
              <div key={spec.key}>
                <Label htmlFor={`cv-email-${spec.key}`} className="text-xs font-semibold text-gray-600">
                  {spec.label}
                </Label>
                {spec.multiline ? (
                  <Textarea
                    id={`cv-email-${spec.key}`}
                    rows={2}
                    value={values[spec.key] ?? ''}
                    onChange={(e) => setField(spec.key, e.target.value)}
                    placeholder={spec.sample}
                    className="mt-1 text-sm"
                  />
                ) : (
                  <Input
                    id={`cv-email-${spec.key}`}
                    type="text"
                    value={values[spec.key] ?? ''}
                    onChange={(e) => setField(spec.key, e.target.value)}
                    placeholder={spec.sample}
                    className="mt-1"
                  />
                )}
              </div>
            ))}
            <Button type="button" variant="ghost" size="sm" className="min-h-11" onClick={reset}>
              <RotateCcw className="h-4 w-4 shrink-0" /> {ui.composer.reset}
            </Button>
          </CardContent>
        </Card>

        {/* Preview */}
        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{ui.composer.subjectHeading}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {tab === 'email' ? (
                <ul className="space-y-2">
                  {content.subjectLines.map((line, index) => (
                    <li key={line}>
                      <button
                        type="button"
                        onClick={() => pickSubject(index)}
                        className={`min-h-11 w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                          index === subjectIndex
                            ? 'border-[#450425] bg-[#450425]/5 text-gray-900'
                            : 'border-gray-200 bg-white text-gray-700 hover:border-gray-400'
                        }`}
                      >
                        {composeEmail(content, values, { subjectIndex: index, tab }).subject}
                        {index === subjectIndex && (
                          <Check className="ml-2 inline h-4 w-4 text-[#450425]" aria-hidden="true" />
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-800">
                  {generated.subject}
                </p>
              )}
              <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={() => copyText(generated.subject, 'subject')}>
                {copiedSubject ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copiedSubject ? ui.composer.copied : ui.composer.copySubject}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{ui.composer.bodyHeading}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Label htmlFor="cv-email-preview" className="text-xs font-semibold text-gray-600">
                {ui.composer.previewHeading}
              </Label>
              <Textarea
                id="cv-email-preview"
                rows={16}
                value={body}
                onChange={(e) => {
                  setDraft(e.target.value);
                  setDirty(true);
                }}
                className="font-mono text-sm leading-relaxed"
              />
              {unfilled && (
                <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {ui.composer.requiredNote}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button type="button" onClick={() => copyText(composeEmail(content, values, { subjectIndex, tab }).plain, 'email')}>
                  {copiedEmail ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copiedEmail ? ui.composer.copied : ui.composer.copyEmail}
                </Button>
              </div>
              <p className="text-xs text-gray-500">{ui.composer.editNote}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
