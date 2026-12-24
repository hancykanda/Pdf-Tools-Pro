'use client';

/**
 * CV builder editor (tool screen — no ads).
 * All state lives in the browser; nothing is persisted server-side. PDF/DOCX
 * exports POST the rendered HTML to /api/cv/render-pdf and /api/cv/render-docx.
 */
import { useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Crown, Download, FileText, Plus, Trash2, Upload, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { CvHero } from '@/components/cv/CvShell';
import { CvToolNav } from '@/components/cv/CvToolNav';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { builderStrings } from '@/lib/cv-templates/builder-strings';
import type { TemplateIndexEntry } from '@/lib/cv-templates/content-types';
import {
  buildSampleData,
  buildTzPublicSample,
  getTemplate,
  SAMPLE_ROLE_BY_SLUG,
} from '@/lib/cv-templates';
import {
  EMPTY_CV_DATA,
  emptyCertification,
  emptyEducation,
  emptyExperience,
  emptyReferee,
  type CvCertification,
  type CvCountry,
  type CvData,
  type CvEducation,
  type CvExperience,
  type CvFont,
  type CvLocale,
  type CvPaper,
  type CvReferee,
} from '@/lib/cv-templates/types';

export interface CvBuilderClientProps {
  country: CvCountry;
  locale: CvLocale;
  countryName: string;
  defaultPaper: CvPaper;
  isPremium: boolean;
  templates: TemplateIndexEntry[];
  initialTemplate?: string;
  /** Optional prefill: base64-encoded JSON CV data (?data=). */
  initialDataB64?: string;
}

const PALETTE_PRESETS = ['#1f4e79', '#0f766e', '#450425', '#7c2d12', '#1d4ed8', '#111827'];
const MAX_PHOTO_BYTES = 1024 * 1024; // keep the rendered HTML well under the 2 MB API cap

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/** Defensive normalization of ?data= payloads into CvData. */
function normalizeData(raw: unknown): CvData | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const arr = (key: string): Record<string, unknown>[] =>
    Array.isArray(obj[key]) ? (obj[key] as Record<string, unknown>[]) : [];
  return {
    ...EMPTY_CV_DATA,
    fullName: str(obj.fullName),
    jobTitle: str(obj.jobTitle),
    email: str(obj.email),
    phone: str(obj.phone),
    address: str(obj.address),
    website: str(obj.website),
    linkedin: str(obj.linkedin),
    photo: str(obj.photo).startsWith('data:image/') ? str(obj.photo) : undefined,
    registrationNumber: str(obj.registrationNumber),
    dateOfBirth: str(obj.dateOfBirth),
    maritalStatus: str(obj.maritalStatus),
    nationality: str(obj.nationality),
    summary: str(obj.summary),
    experience: arr('experience').map((job) => ({
      role: str(job.role),
      employer: str(job.employer),
      location: str(job.location),
      start: str(job.start),
      end: str(job.end),
      bullets: Array.isArray(job.bullets) ? job.bullets.map(str) : [''],
    })),
    education: arr('education').map((ed) => ({
      qualification: str(ed.qualification),
      institution: str(ed.institution),
      location: str(ed.location),
      start: str(ed.start),
      end: str(ed.end),
      details: str(ed.details),
    })),
    skills: Array.isArray(obj.skills) ? obj.skills.map(str) : [],
    languages: arr('languages').map((l) => ({ name: str(l.name), level: str(l.level) })),
    certifications: arr('certifications').map((c) => ({
      name: str(c.name),
      issuer: str(c.issuer),
      year: str(c.year),
    })),
    referees: arr('referees').map((r) => ({
      name: str(r.name),
      title: str(r.title),
      organization: str(r.organization),
      phone: str(r.phone),
      email: str(r.email),
    })),
  };
}

function decodePrefill(b64: string): CvData | null {
  try {
    const bytes = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    return normalizeData(JSON.parse(json));
  } catch {
    return null;
  }
}

function sampleFor(slug: string, country: CvCountry, locale: CvLocale): CvData {
  if (slug === 'tz-public') return buildTzPublicSample(country, locale);
  return buildSampleData(SAMPLE_ROLE_BY_SLUG[slug] ?? 'generic', country, locale);
}

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function ItemShell({
  title,
  onRemove,
  removeLabel,
  children,
}: {
  title: string;
  onRemove: () => void;
  removeLabel: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border p-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">{title}</span>
        <Button type="button" variant="ghost" size="sm" className="h-auto min-h-11 shrink-0 whitespace-normal px-2 py-2 leading-tight" onClick={onRemove}>
          <Trash2 className="h-4 w-4 shrink-0" /> {removeLabel}
        </Button>
      </div>
      {children}
    </div>
  );
}

export default function CvBuilderClient({
  country,
  locale,
  countryName,
  defaultPaper,
  isPremium,
  templates,
  initialTemplate,
  initialDataB64,
}: CvBuilderClientProps) {
  const s = builderStrings(locale);

  const initial = useMemo(() => {
    const validSlugs = new Set(templates.map((tpl) => tpl.slug));
    const requested = initialTemplate && validSlugs.has(initialTemplate) ? initialTemplate : 'ats-classic';
    const prefill = initialDataB64 ? decodePrefill(initialDataB64) : null;
    return {
      slug: requested,
      data: prefill ?? sampleFor(requested, country, locale),
    };
    // Props come from the server once; the editor owns state afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [data, setData] = useState<CvData>(initial.data);
  const [slug, setSlug] = useState(initial.slug);
  const [palette, setPalette] = useState('#1f4e79');
  const [font, setFont] = useState<CvFont>('sans');
  const [paper, setPaper] = useState<CvPaper>(defaultPaper);
  const [busy, setBusy] = useState<'pdf' | 'docx' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showPremiumNotice, setShowPremiumNotice] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const template = getTemplate(slug) ?? getTemplate('ats-classic')!;
  const indexEntry = templates.find((tpl) => tpl.slug === slug);

  const html = useMemo(
    () => template.renderCvHtml(data, { country, locale, palette, font, paper }),
    [template, data, country, locale, palette, font, paper],
  );

  const patch = (partial: Partial<CvData>) => setData((prev) => ({ ...prev, ...partial }));

  const updateExperience = (index: number, partial: Partial<CvExperience>) =>
    setData((prev) => ({
      ...prev,
      experience: prev.experience.map((job, i) => (i === index ? { ...job, ...partial } : job)),
    }));
  const updateEducation = (index: number, partial: Partial<CvEducation>) =>
    setData((prev) => ({
      ...prev,
      education: prev.education.map((ed, i) => (i === index ? { ...ed, ...partial } : ed)),
    }));
  const updateReferee = (index: number, partial: Partial<CvReferee>) =>
    setData((prev) => ({
      ...prev,
      referees: (prev.referees ?? []).map((r, i) => (i === index ? { ...r, ...partial } : r)),
    }));
  const updateCertification = (index: number, partial: Partial<CvCertification>) =>
    setData((prev) => ({
      ...prev,
      certifications: (prev.certifications ?? []).map((c, i) => (i === index ? { ...c, ...partial } : c)),
    }));

  const handlePhoto = (file: File | null) => {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      setError('Photo must be a PNG, JPEG or WebP image.');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setError('Photo is too large (max 1 MB).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => patch({ photo: String(reader.result ?? '') });
    reader.onerror = () => setError(s.errorGeneric);
    reader.readAsDataURL(file);
  };

  const filename = `${(data.fullName || 'cv').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'cv'}-cv`;

  const download = async (kind: 'pdf' | 'docx') => {
    if (kind === 'docx' && !isPremium) {
      setShowPremiumNotice(true);
      return;
    }
    if (!data.fullName.trim()) {
      setError(s.errorEmptyName);
      return;
    }
    setBusy(kind);
    setError(null);
    try {
      const res = await fetch(`/api/cv/render-${kind}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html, filename, country, paper }),
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error || s.errorGeneric);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${filename}.${kind}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      setError(err instanceof Error ? err.message : s.errorGeneric);
    } finally {
      setBusy(null);
    }
  };

  const templateLabel = (entry: TemplateIndexEntry) =>
    `${entry.name[locale] ?? entry.name.en}${entry.premium ? ' ★' : ''}`;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 space-y-4">
        <CvHero eyebrow={countryName} title={s.title} intro={s.subtitle} />
        <CvToolNav country={country} locale={locale} current="cv-builder" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* ------------------------------ Form ------------------------------ */}
        <Card className="min-w-0">
          <CardContent className="p-4 sm:p-6">
            <Tabs defaultValue="personal">
              <TabsList className="flex h-auto w-full flex-wrap justify-start">
                <TabsTrigger className="min-h-11" value="personal">{s.tabPersonal}</TabsTrigger>
                <TabsTrigger className="min-h-11" value="summary">{s.tabSummary}</TabsTrigger>
                <TabsTrigger className="min-h-11" value="experience">{s.tabExperience}</TabsTrigger>
                <TabsTrigger className="min-h-11" value="education">{s.tabEducation}</TabsTrigger>
                <TabsTrigger className="min-h-11" value="skills">{s.tabSkills}</TabsTrigger>
                <TabsTrigger className="min-h-11" value="referees">{s.tabReferees}</TabsTrigger>
                <TabsTrigger className="min-h-11" value="design">{s.tabDesign}</TabsTrigger>
              </TabsList>

              {/* Personal details */}
              <TabsContent value="personal" className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="cv-name" label={s.fullName}>
                    <Input id="cv-name" value={data.fullName} onChange={(e) => patch({ fullName: e.target.value })} />
                  </Field>
                  <Field id="cv-jobtitle" label={s.jobTitle}>
                    <Input id="cv-jobtitle" value={data.jobTitle ?? ''} onChange={(e) => patch({ jobTitle: e.target.value })} />
                  </Field>
                  <Field id="cv-email" label={s.email}>
                    <Input id="cv-email" type="email" value={data.email} onChange={(e) => patch({ email: e.target.value })} />
                  </Field>
                  <Field id="cv-phone" label={s.phone}>
                    <Input id="cv-phone" value={data.phone} onChange={(e) => patch({ phone: e.target.value })} />
                  </Field>
                </div>
                <Field id="cv-address" label={s.address}>
                  <Input id="cv-address" value={data.address ?? ''} onChange={(e) => patch({ address: e.target.value })} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="cv-website" label={s.website}>
                    <Input id="cv-website" value={data.website ?? ''} onChange={(e) => patch({ website: e.target.value })} />
                  </Field>
                  <Field id="cv-linkedin" label={s.linkedin}>
                    <Input id="cv-linkedin" value={data.linkedin ?? ''} onChange={(e) => patch({ linkedin: e.target.value })} />
                  </Field>
                </div>
                <Field id="cv-reg" label={s.registrationNumber} hint={s.registrationHint}>
                  <Input id="cv-reg" value={data.registrationNumber ?? ''} onChange={(e) => patch({ registrationNumber: e.target.value })} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field id="cv-dob" label={`${s.dateOfBirth} (${s.optional})`}>
                    <Input id="cv-dob" placeholder="DD/MM/YYYY" value={data.dateOfBirth ?? ''} onChange={(e) => patch({ dateOfBirth: e.target.value })} />
                  </Field>
                  <Field id="cv-marital" label={`${s.maritalStatus} (${s.optional})`}>
                    <Input id="cv-marital" value={data.maritalStatus ?? ''} onChange={(e) => patch({ maritalStatus: e.target.value })} />
                  </Field>
                  <Field id="cv-nationality" label={`${s.nationality} (${s.optional})`}>
                    <Input id="cv-nationality" value={data.nationality ?? ''} onChange={(e) => patch({ nationality: e.target.value })} />
                  </Field>
                </div>

                <Separator />
                <div className="space-y-2">
                  <Label>{s.photo}</Label>
                  <p className="text-xs text-muted-foreground">{s.photoHint}</p>
                  <div className="flex flex-wrap items-center gap-3">
                    {data.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={data.photo} alt="" className="h-20 w-16 shrink-0 rounded border object-cover" />
                    ) : null}
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => handlePhoto(e.target.files?.[0] ?? null)}
                    />
                    <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={() => photoInputRef.current?.click()}>
                      <Upload className="h-4 w-4 shrink-0" /> {s.uploadPhoto}
                    </Button>
                    {data.photo ? (
                      <Button type="button" variant="ghost" size="sm" className="min-h-11" onClick={() => patch({ photo: undefined })}>
                        <X className="h-4 w-4 shrink-0" /> {s.removePhoto}
                      </Button>
                    ) : null}
                  </div>
                </div>
              </TabsContent>

              {/* Summary */}
              <TabsContent value="summary" className="space-y-4">
                <Field id="cv-summary" label={s.summaryLabel} hint={s.summaryHint}>
                  <Textarea
                    id="cv-summary"
                    rows={7}
                    value={data.summary ?? ''}
                    onChange={(e) => patch({ summary: e.target.value })}
                  />
                </Field>
              </TabsContent>

              {/* Experience */}
              <TabsContent value="experience" className="space-y-4">
                {data.experience.map((job, index) => (
                  <ItemShell
                    key={index}
                    title={`${s.tabExperience} ${index + 1}`}
                    removeLabel={s.remove}
                    onRemove={() =>
                      setData((prev) => ({ ...prev, experience: prev.experience.filter((_, i) => i !== index) }))
                    }
                  >
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field id={`job-role-${index}`} label={s.role}>
                        <Input id={`job-role-${index}`} value={job.role} onChange={(e) => updateExperience(index, { role: e.target.value })} />
                      </Field>
                      <Field id={`job-employer-${index}`} label={s.employer}>
                        <Input id={`job-employer-${index}`} value={job.employer} onChange={(e) => updateExperience(index, { employer: e.target.value })} />
                      </Field>
                      <Field id={`job-start-${index}`} label={s.start}>
                        <Input id={`job-start-${index}`} placeholder="01/2020" value={job.start} onChange={(e) => updateExperience(index, { start: e.target.value })} />
                      </Field>
                      <Field id={`job-end-${index}`} label={s.end} hint={s.endHint}>
                        <Input id={`job-end-${index}`} placeholder="12/2023" value={job.end} onChange={(e) => updateExperience(index, { end: e.target.value })} />
                      </Field>
                    </div>
                    <Field id={`job-location-${index}`} label={s.location}>
                      <Input id={`job-location-${index}`} value={job.location ?? ''} onChange={(e) => updateExperience(index, { location: e.target.value })} />
                    </Field>
                    <div className="space-y-2">
                      <Label>{s.bullets}</Label>
                      {job.bullets.map((bullet, bIndex) => (
                        <div key={bIndex} className="flex gap-2">
                          <Input
                            className="min-w-0 flex-1"
                            value={bullet}
                            onChange={(e) =>
                              updateExperience(index, {
                                bullets: job.bullets.map((b, i) => (i === bIndex ? e.target.value : b)),
                              })
                            }
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={s.remove}
                            onClick={() =>
                              updateExperience(index, { bullets: job.bullets.filter((_, i) => i !== bIndex) })
                            }
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-11"
                        onClick={() => updateExperience(index, { bullets: [...job.bullets, ''] })}
                      >
                        <Plus className="h-4 w-4" /> {s.addBullet}
                      </Button>
                    </div>
                  </ItemShell>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setData((prev) => ({ ...prev, experience: [...prev.experience, emptyExperience()] }))}
                >
                  <Plus className="h-4 w-4" /> {s.addExperience}
                </Button>
              </TabsContent>

              {/* Education + certifications */}
              <TabsContent value="education" className="space-y-4">
                {data.education.map((ed, index) => (
                  <ItemShell
                    key={index}
                    title={`${s.tabEducation} ${index + 1}`}
                    removeLabel={s.remove}
                    onRemove={() =>
                      setData((prev) => ({ ...prev, education: prev.education.filter((_, i) => i !== index) }))
                    }
                  >
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field id={`ed-qual-${index}`} label={s.qualification}>
                        <Input id={`ed-qual-${index}`} value={ed.qualification} onChange={(e) => updateEducation(index, { qualification: e.target.value })} />
                      </Field>
                      <Field id={`ed-inst-${index}`} label={s.institution}>
                        <Input id={`ed-inst-${index}`} value={ed.institution} onChange={(e) => updateEducation(index, { institution: e.target.value })} />
                      </Field>
                      <Field id={`ed-start-${index}`} label={s.start}>
                        <Input id={`ed-start-${index}`} placeholder="2015" value={ed.start} onChange={(e) => updateEducation(index, { start: e.target.value })} />
                      </Field>
                      <Field id={`ed-end-${index}`} label={s.end}>
                        <Input id={`ed-end-${index}`} placeholder="2018" value={ed.end} onChange={(e) => updateEducation(index, { end: e.target.value })} />
                      </Field>
                    </div>
                    <Field id={`ed-details-${index}`} label={s.details}>
                      <Input id={`ed-details-${index}`} value={ed.details ?? ''} onChange={(e) => updateEducation(index, { details: e.target.value })} />
                    </Field>
                  </ItemShell>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setData((prev) => ({ ...prev, education: [...prev.education, emptyEducation()] }))}
                >
                  <Plus className="h-4 w-4" /> {s.addEducation}
                </Button>

                <Separator />
                <Label>{s.certifications}</Label>
                {(data.certifications ?? []).map((cert, index) => (
                  <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_90px_auto]">
                    <Input className="min-w-0" placeholder={s.certName} value={cert.name} onChange={(e) => updateCertification(index, { name: e.target.value })} />
                    <Input className="min-w-0" placeholder={s.issuer} value={cert.issuer} onChange={(e) => updateCertification(index, { issuer: e.target.value })} />
                    <Input className="min-w-0" placeholder={s.year} value={cert.year} onChange={(e) => updateCertification(index, { year: e.target.value })} />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={s.remove}
                      onClick={() =>
                        setData((prev) => ({
                          ...prev,
                          certifications: (prev.certifications ?? []).filter((_, i) => i !== index),
                        }))
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() =>
                    setData((prev) => ({ ...prev, certifications: [...(prev.certifications ?? []), emptyCertification()] }))
                  }
                >
                  <Plus className="h-4 w-4" /> {s.addCertification}
                </Button>
              </TabsContent>

              {/* Skills + languages */}
              <TabsContent value="skills" className="space-y-4">
                <Field id="cv-skills" label={s.skillsLabel} hint={s.skillsHint}>
                  <Textarea
                    id="cv-skills"
                    rows={8}
                    value={data.skills.join('\n')}
                    onChange={(e) => patch({ skills: e.target.value.split('\n') })}
                  />
                </Field>
                <Separator />
                <Label>{s.languages}</Label>
                {(data.languages ?? []).map((lang, index) => (
                  <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                    <Input
                      className="min-w-0"
                      placeholder={s.languageName}
                      value={lang.name}
                      onChange={(e) =>
                        setData((prev) => ({
                          ...prev,
                          languages: (prev.languages ?? []).map((l, i) => (i === index ? { ...l, name: e.target.value } : l)),
                        }))
                      }
                    />
                    <Input
                      className="min-w-0"
                      placeholder={s.languageLevel}
                      value={lang.level}
                      onChange={(e) =>
                        setData((prev) => ({
                          ...prev,
                          languages: (prev.languages ?? []).map((l, i) => (i === index ? { ...l, level: e.target.value } : l)),
                        }))
                      }
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={s.remove}
                      onClick={() =>
                        setData((prev) => ({
                          ...prev,
                          languages: (prev.languages ?? []).filter((_, i) => i !== index),
                        }))
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() =>
                    setData((prev) => ({ ...prev, languages: [...(prev.languages ?? []), { name: '', level: '' }] }))
                  }
                >
                  <Plus className="h-4 w-4" /> {s.addLanguage}
                </Button>
              </TabsContent>

              {/* Referees */}
              <TabsContent value="referees" className="space-y-4">
                {(data.referees ?? []).map((referee, index) => (
                  <ItemShell
                    key={index}
                    title={`${s.tabReferees} ${index + 1}`}
                    removeLabel={s.remove}
                    onRemove={() =>
                      setData((prev) => ({ ...prev, referees: (prev.referees ?? []).filter((_, i) => i !== index) }))
                    }
                  >
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field id={`ref-name-${index}`} label={s.refereeName}>
                        <Input id={`ref-name-${index}`} value={referee.name} onChange={(e) => updateReferee(index, { name: e.target.value })} />
                      </Field>
                      <Field id={`ref-title-${index}`} label={s.refereeTitle}>
                        <Input id={`ref-title-${index}`} value={referee.title} onChange={(e) => updateReferee(index, { title: e.target.value })} />
                      </Field>
                      <Field id={`ref-org-${index}`} label={s.organization}>
                        <Input id={`ref-org-${index}`} value={referee.organization} onChange={(e) => updateReferee(index, { organization: e.target.value })} />
                      </Field>
                      <Field id={`ref-phone-${index}`} label={s.refereePhone}>
                        <Input id={`ref-phone-${index}`} value={referee.phone} onChange={(e) => updateReferee(index, { phone: e.target.value })} />
                      </Field>
                    </div>
                    <Field id={`ref-email-${index}`} label={s.refereeEmail}>
                      <Input id={`ref-email-${index}`} value={referee.email} onChange={(e) => updateReferee(index, { email: e.target.value })} />
                    </Field>
                  </ItemShell>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setData((prev) => ({ ...prev, referees: [...(prev.referees ?? []), emptyReferee()] }))}
                >
                  <Plus className="h-4 w-4" /> {s.addReferee}
                </Button>
              </TabsContent>

              {/* Design */}
              <TabsContent value="design" className="space-y-4">
                <Field id="cv-template" label={s.template}>
                  <Select
                    value={slug}
                    onValueChange={(value) => {
                      setSlug(value);
                      setShowPremiumNotice(false);
                    }}
                  >
                    <SelectTrigger id="cv-template">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {templates.map((entry) => (
                        <SelectItem key={entry.slug} value={entry.slug} disabled={entry.premium && !isPremium}>
                          {templateLabel(entry)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                {indexEntry ? (
                  <div className="flex flex-wrap gap-2">
                    {indexEntry.atsFriendly ? <Badge variant="success">ATS</Badge> : null}
                    {indexEntry.photo ? <Badge variant="info">Photo</Badge> : null}
                    {indexEntry.twoColumn ? <Badge variant="secondary">2-column</Badge> : null}
                    {indexEntry.premium ? (
                      <Badge variant="warning">
                        <Crown className="mr-1 h-3 w-3" /> Premium
                      </Badge>
                    ) : null}
                  </div>
                ) : null}
                {indexEntry?.premium && !isPremium ? (
                  <p className="text-xs text-amber-700">{s.premiumTemplate}</p>
                ) : null}

                <div className="space-y-1.5">
                  <Label htmlFor="cv-color">{s.color}</Label>
                  <div className="flex flex-wrap items-center gap-2">
                    {PALETTE_PRESETS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        aria-label={color}
                        onClick={() => setPalette(color)}
                        className={`h-11 w-11 shrink-0 rounded-full border-2 ${palette === color ? 'border-foreground' : 'border-transparent'}`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                    <input
                      id="cv-color"
                      type="color"
                      value={palette}
                      onChange={(e) => setPalette(e.target.value)}
                      className="h-11 w-14 shrink-0 cursor-pointer rounded-md border bg-background p-1 [&::-webkit-color-swatch]:rounded [&::-webkit-color-swatch]:border-none [&::-moz-color-swatch]:rounded [&::-moz-color-swatch]:border-none"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="cv-font" label={s.font}>
                    <Select value={font} onValueChange={(value) => setFont(value as CvFont)}>
                      <SelectTrigger id="cv-font">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sans">{s.fontSans}</SelectItem>
                        <SelectItem value="serif">{s.fontSerif}</SelectItem>
                        <SelectItem value="modern">{s.fontModern}</SelectItem>
                        <SelectItem value="classic">{s.fontClassic}</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field id="cv-paper" label={s.paper}>
                    <Select value={paper} onValueChange={(value) => setPaper(value as CvPaper)}>
                      <SelectTrigger id="cv-paper">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="a4">{s.a4}</SelectItem>
                        <SelectItem value="letter">{s.letter}</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* ----------------------------- Preview ----------------------------- */}
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" onClick={() => download('pdf')} disabled={busy !== null}>
              <Download className="h-4 w-4" />
              {busy === 'pdf' ? s.working : s.downloadPdf}
            </Button>
            <Button type="button" variant="outline" onClick={() => download('docx')} disabled={busy !== null}>
              {isPremium ? <FileText className="h-4 w-4" /> : <Crown className="h-4 w-4" />}
              {busy === 'docx' ? s.working : s.downloadDocx}
            </Button>
          </div>

          {error ? (
            <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          ) : null}
          {showPremiumNotice && !isPremium ? (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              {s.premiumNotice}{' '}
              <Link href="/upgrade" className="font-semibold underline">
                {s.upgrade}
              </Link>
            </div>
          ) : null}

          <div>
            <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{s.preview}</h2>
            <iframe
              title={s.preview}
              srcDoc={html}
              sandbox=""
              className="h-[1050px] w-full max-w-full rounded-lg border bg-white shadow-sm"
            />
          </div>
        </div>
      </div>
    </div>
  );
}