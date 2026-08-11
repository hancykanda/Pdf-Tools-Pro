'use client';

import * as React from 'react';
import { Save, Upload, Trash2, Loader2, CreditCard, Palette, Sparkles, Bot, KeyRound, ExternalLink, CheckCircle2, XCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/components/ui/sonner';

const GATEWAYS = ['SNIPPE', 'CLICKPESA', 'MANUAL', 'SONICPESA'] as const;
type GatewayName = (typeof GATEWAYS)[number];

type GatewayConfig = {
  enabled: boolean;
  publicKey?: string;
  secretKey?: string;
  webhookSecret?: string;
  instructions?: string;
};

type FreeTrialConfig = {
  enabled: boolean;
  durationDays: number;
  terms: string;
};

type Settings = {
  siteName: string;
  siteTagline: string;
  siteLogoUrl: string;
  sitePrimaryColor: string;
  defaultGateway: string;
  appUrl: string;
  paymentGateways: Record<string, GatewayConfig>;
  freeTrial: FreeTrialConfig;
  /** Masked Gemini key (e.g. "••••wxyz") — empty when unset. */
  geminiApiKey: string;
  /** Masked Groq key — empty when unset. */
  groqApiKey: string;
  /** Link where admins obtain a Gemini key. */
  geminiApiUrl: string;
  /** Link where admins obtain a Groq key. */
  groqApiUrl: string;
  /** Master on/off for the Gemini provider. */
  geminiEnabled: boolean;
  /** Master on/off for the Groq provider. */
  groqEnabled: boolean;
};

const EMPTY: Settings = {
  siteName: 'PDF Master',
  siteTagline: 'Pro Document Platform',
  siteLogoUrl: '',
  sitePrimaryColor: '#E11D48',
  defaultGateway: 'MANUAL',
  appUrl: '',
  geminiApiKey: '',
  groqApiKey: '',
  geminiApiUrl: 'https://aistudio.google.com/apikey',
  groqApiUrl: 'https://console.groq.com/keys',
  geminiEnabled: true,
  groqEnabled: true,
    paymentGateways: {
      SNIPPE: { enabled: false, publicKey: '', secretKey: '', webhookSecret: '' },
      CLICKPESA: { enabled: false, publicKey: '', secretKey: '', webhookSecret: '' },
      MANUAL: { enabled: true, instructions: '' },
    },
  freeTrial: { enabled: false, durationDays: 14, terms: '' },
};

export function SiteSettingsForm() {
  const [settings, setSettings] = React.useState<Settings>(EMPTY);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  // Typed key values (never pre-filled with the masked stored value).
  const [geminiKeyInput, setGeminiKeyInput] = React.useState('');
  const [groqKeyInput, setGroqKeyInput] = React.useState('');
  const [clearGemini, setClearGemini] = React.useState(false);
  const [clearGroq, setClearGroq] = React.useState(false);
  // Editable "get API key" URLs (initialized from settings on load).
  const [geminiUrl, setGeminiUrl] = React.useState('');
  const [groqUrl, setGroqUrl] = React.useState('');
  // Per-provider master on/off switches.
  const [geminiEnabled, setGeminiEnabled] = React.useState(true);
  const [groqEnabled, setGroqEnabled] = React.useState(true);
  // Per-provider test state.
  const [geminiTest, setGeminiTest] = React.useState<{ testing: boolean; result: { ok: boolean; message: string } | null }>({ testing: false, result: null });
  const [groqTest, setGroqTest] = React.useState<{ testing: boolean; result: { ok: boolean; message: string } | null }>({ testing: false, result: null });

  async function testProvider(provider: 'gemini' | 'groq') {
    const setTest = provider === 'gemini' ? setGeminiTest : setGroqTest;
    setTest({ testing: true, result: null });
    try {
      const res = await fetch('/api/admin/settings/test-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider }),
      });
      const data = await res.json();
      setTest({ testing: false, result: { ok: Boolean(data.ok), message: data.message || (res.ok ? 'OK' : 'Failed') } });
    } catch (e) {
      setTest({ testing: false, result: { ok: false, message: e instanceof Error ? e.message : 'Test request failed' } });
    }
  }

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/admin/settings');
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) {
            setSettings({ ...EMPTY, ...data, paymentGateways: { ...EMPTY.paymentGateways, ...(data.paymentGateways || {}) }, freeTrial: { ...EMPTY.freeTrial, ...(data.freeTrial || {}) } });
            setGeminiUrl(data.geminiApiUrl || EMPTY.geminiApiUrl);
            setGroqUrl(data.groqApiUrl || EMPTY.groqApiUrl);
            setGeminiEnabled(Boolean(data.geminiEnabled ?? true));
            setGroqEnabled(Boolean(data.groqEnabled ?? true));
          }
        } else if (res.status === 403) {
          if (!cancelled) toast('Admins only', { variant: 'error' });
        }
      } catch {
        /* ignore */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function set<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings((s) => ({ ...s, [key]: value }));
  }

  function setGateway(name: GatewayName, patch: Partial<GatewayConfig>) {
    setSettings((s) => ({
      ...s,
      paymentGateways: { ...s.paymentGateways, [name]: { ...s.paymentGateways[name], ...patch } },
    }));
  }

  async function handleLogo(file: File | null) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => set('siteLogoUrl', String(reader.result));
    reader.readAsDataURL(file);
  }

  async function save() {
    setSaving(true);
    try {
      // Override the masked display values with the actual typed inputs, and
      // pass clear flags so the backend can wipe a key when requested.
      const payload = {
        ...settings,
        geminiApiKey: geminiKeyInput,
        groqApiKey: groqKeyInput,
        geminiApiUrl: geminiUrl,
        groqApiUrl: groqUrl,
        geminiEnabled,
        groqEnabled,
        clearGeminiApiKey: clearGemini,
        clearGroqApiKey: clearGroq,
      };
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || `Save failed (${res.status})`);
      }
      // Reflect the server's returned state locally so the "Set" badge updates
      // immediately and the typed key clears (we never echo secrets back).
      const updated = await res.json().catch(() => null);
      if (updated) {
        setSettings((s) => ({
          ...s,
          ...updated,
          paymentGateways: { ...s.paymentGateways, ...(updated.paymentGateways || {}) },
          freeTrial: { ...s.freeTrial, ...(updated.freeTrial || {}) },
        }));
        setGeminiUrl(updated.geminiApiUrl || geminiUrl);
        setGroqUrl(updated.groqApiUrl || groqUrl);
        setGeminiEnabled(Boolean(updated.geminiEnabled ?? true));
        setGroqEnabled(Boolean(updated.groqEnabled ?? true));
      }
      setGeminiKeyInput('');
      setGroqKeyInput('');
      setClearGemini(false);
      setClearGroq(false);
      toast('Settings saved', { variant: 'success' });
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Failed to save settings', { variant: 'error' });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        <Loader2 className="w-5 h-5 mr-2 animate-spin" /> Loading…
      </div>
    );
  }

  return (
    <Tabs defaultValue="general" className="space-y-6">
      <TabsList className="w-full max-w-full shrink-0 overflow-x-auto overflow-y-hidden flex-nowrap justify-start rounded-md bg-muted p-1 text-muted-foreground [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <TabsTrigger value="general" className="shrink-0">
          <Palette className="w-4 h-4 mr-1.5" /> General
        </TabsTrigger>
        <TabsTrigger value="gateways" className="shrink-0">
          <CreditCard className="w-4 h-4 mr-1.5" /> Payment Gateways
        </TabsTrigger>
        <TabsTrigger value="freetrial" className="shrink-0">
          <Sparkles className="w-4 h-4 mr-1.5" /> Free Trial
        </TabsTrigger>
        <TabsTrigger value="ai" className="shrink-0">
          <Bot className="w-4 h-4 mr-1.5" /> AI Providers
        </TabsTrigger>
      </TabsList>

      <TabsContent value="general">
        <Card>
          <CardHeader>
            <CardTitle>Brand &amp; Appearance</CardTitle>
            <CardDescription>These changes apply across the public site and dashboard.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="siteName">Site Name</Label>
                <Input
                  id="siteName"
                  value={settings.siteName}
                  onChange={(e) => set('siteName', e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="siteTagline">Tagline</Label>
                <Input
                  id="siteTagline"
                  value={settings.siteTagline}
                  onChange={(e) => set('siteTagline', e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="primaryColor">Primary Color</Label>
              <div className="flex items-center gap-3 mt-1">
                <input
                  id="primaryColor"
                  type="color"
                  value={settings.sitePrimaryColor}
                  onChange={(e) => set('sitePrimaryColor', e.target.value)}
                  className="h-10 w-16 rounded-md border border-input bg-background p-1"
                />
                <Input
                  value={settings.sitePrimaryColor}
                  onChange={(e) => set('sitePrimaryColor', e.target.value)}
                  className="w-32"
                />
              </div>
            </div>

            <div>
              <Label>Site Logo</Label>
              <div className="mt-2 flex items-center gap-4">
                {settings.siteLogoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={settings.siteLogoUrl} alt="logo" className="h-12 w-auto object-contain border rounded-md p-1" />
                ) : (
                  <div className="h-12 w-32 border rounded-md flex items-center justify-center text-xs text-muted-foreground">
                    No logo — text wordmark
                  </div>
                )}
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" asChild>
                    <label className="cursor-pointer">
                      <Upload className="w-4 h-4" /> Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleLogo(e.target.files?.[0] ?? null)}
                      />
                    </label>
                  </Button>
                  {settings.siteLogoUrl && (
                    <Button variant="ghost" size="sm" onClick={() => set('siteLogoUrl', '')}>
                      <Trash2 className="w-4 h-4" /> Remove
                    </Button>
                  )}
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Stored as a data URL. For production, point this at a CDN/object-storage URL.
              </p>
            </div>

            <div>
              <Label htmlFor="defaultGateway">Default Payment Gateway</Label>
              <select
                id="defaultGateway"
                value={settings.defaultGateway}
                onChange={(e) => set('defaultGateway', e.target.value)}
                className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {GATEWAYS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="gateways">
        <Card>
          <CardHeader>
            <CardTitle>Public URL</CardTitle>
            <CardDescription>
              The public origin Snippe uses to reach your webhook and redirect customers after payment.
              Required for the embedded Snippe checkout to call back correctly.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Label htmlFor="appUrl">App URL</Label>
            <Input
              id="appUrl"
              value={settings.appUrl}
              onChange={(e) => set('appUrl', e.target.value)}
              placeholder="https://pdf-tools.example.com"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Used to build <code className="text-foreground">/api/webhooks/payment?gateway=snippe</code> and
              the post-payment redirect. Falls back to the request origin if empty.
            </p>
          </CardContent>
        </Card>

        <div className="space-y-4">
          {GATEWAYS.map((name) => {
            const g = settings.paymentGateways[name] || (EMPTY.paymentGateways[name] as GatewayConfig);
            return (
              <Card key={name}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {name}
                      {settings.defaultGateway === name && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                          Default
                        </span>
                      )}
                    </CardTitle>
                    <CardDescription>
                      {name === 'MANUAL'
                        ? 'Admin-confirmed bank transfer — no live API.'
                        : 'Webhook-driven payment gateway.'}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor={`enable-${name}`} className="text-xs">
                      Enabled
                    </Label>
                    <Switch
                      id={`enable-${name}`}
                      checked={g.enabled}
                      onCheckedChange={(v) => setGateway(name, { enabled: v })}
                    />
                  </div>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {name === 'MANUAL' ? (
                    <div className="md:col-span-2">
                      <Label htmlFor={`instr-${name}`}>Payment Instructions</Label>
                      <Textarea
                        id={`instr-${name}`}
                        value={g.instructions || ''}
                        onChange={(e) => setGateway(name, { instructions: e.target.value })}
                        placeholder="e.g. Transfer to account 1234… quote your user id."
                      />
                    </div>
                  ) : (
                    <>
                      {name !== 'SONICPESA' && (
                      <div>
                        <Label htmlFor={`pk-${name}`}>
                          {name === 'CLICKPESA' ? 'Client ID' : 'Public Key'}
                        </Label>
                        <Input
                          id={`pk-${name}`}
                          value={g.publicKey || ''}
                          onChange={(e) => setGateway(name, { publicKey: e.target.value })}
                          placeholder={name === 'CLICKPESA' ? 'From ClickPesa app settings' : 'pk_…'}
                        />
                      </div>
                      )}
                      <div>
                        <Label htmlFor={`sk-${name}`}>
                          {name === 'CLICKPESA' ? 'API Key' : 'API Key (Bearer)'}
                        </Label>
                        <Input
                          id={`sk-${name}`}
                          type="password"
                          value={g.secretKey || ''}
                          onChange={(e) => setGateway(name, { secretKey: e.target.value })}
                          placeholder={name === 'CLICKPESA' ? 'From ClickPesa app settings' : 'snp_…'}
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          {name === 'CLICKPESA'
                            ? 'Your ClickPesa API Key — exchanged for a JWT used to create checkout links.'
                            : 'Your Snippe API key — used by the server to create checkout sessions.'}
                        </p>
                      </div>
                      <div className="md:col-span-2">
                        <Label htmlFor={`wh-${name}`}>
                          {name === 'CLICKPESA' ? 'Checksum Key' : 'Webhook Secret'}
                        </Label>
                        <Input
                          id={`wh-${name}`}
                          type="password"
                          value={g.webhookSecret || ''}
                          onChange={(e) => setGateway(name, { webhookSecret: e.target.value })}
                          placeholder="Used to verify gateway webhooks"
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Admin-entered secrets are used for webhook verification (env var is the fallback).
                        </p>
                      </div>
                      <div className="md:col-span-2">
                        <Label>Webhook URL</Label>
                        <code className="block rounded-md bg-muted px-3 py-2 text-xs break-all">
                          {(settings.appUrl || (typeof window !== 'undefined' ? window.location.origin : ''))}/api/webhooks/payment?gateway={name.toLowerCase()}
                        </code>
                        <p className="text-xs text-muted-foreground mt-1">
                          Point this URL at {name}&apos;s webhook settings and set the
                          {name === 'CLICKPESA' ? ' Checksum Key' : ' Webhook Secret'} above to its signing key.
                        </p>
                        {name === 'CLICKPESA' && !g.webhookSecret?.trim() && (
                          <p className="text-xs text-amber-600 mt-1">
                            ⚠ Set the Checksum Key — without it ClickPesa webhook signatures cannot be
                            verified, so payments will be confirmed on ClickPesa but never activate here.
                          </p>
                        )}
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </TabsContent>

      <TabsContent value="freetrial">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" /> Free Trial
              </CardTitle>
              <CardDescription>
                Let teachers try all premium tools free for a limited time. Off by default.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="trial-enabled" className="text-xs">
                Enable free trial
              </Label>
              <Switch
                id="trial-enabled"
                checked={settings.freeTrial.enabled}
                onCheckedChange={(v) =>
                  set('freeTrial', { ...settings.freeTrial, enabled: v })
                }
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <Label htmlFor="trial-days">Trial length (days)</Label>
              <Input
                id="trial-days"
                type="number"
                min={1}
                max={365}
                value={settings.freeTrial.durationDays}
                onChange={(e) =>
                  set('freeTrial', { ...settings.freeTrial, durationDays: Number(e.target.value) })
                }
              />
              <p className="text-xs text-muted-foreground mt-1">
                How many days a teacher keeps premium access after starting a trial (1–365).
              </p>
            </div>

            <div>
              <Label htmlFor="trial-terms">Trial terms &amp; conditions</Label>
              <Textarea
                id="trial-terms"
                rows={6}
                value={settings.freeTrial.terms}
                onChange={(e) =>
                  set('freeTrial', { ...settings.freeTrial, terms: e.target.value })
                }
                placeholder="e.g. The free trial includes all premium tools for 14 days. No payment is taken. After the trial ends, a paid plan is required to keep premium access."
              />
              <p className="text-xs text-muted-foreground mt-1">
                Shown to teachers on the &quot;Start free trial&quot; screen. Supports plain text.
              </p>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="ai">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-primary" /> AI Provider API Keys
            </CardTitle>
            <CardDescription>
              Configure the models used by AI features (e.g. Exam Editor header extraction).
              Keys are stored server-side and take precedence over environment variables.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <ProviderToggle
              label="Gemini"
              description="Used as the fallback model and by summarizer / translator / OCR tools."
              enabled={geminiEnabled}
              onEnabledChange={setGeminiEnabled}
            />
            <ApiKeyField
              label="Gemini API Key"
              description="Used as the Exam Editor fallback model (gemini-3.1-flash-lite) and by summarizer / translator / OCR tools."
              masked={settings.geminiApiKey}
              value={geminiKeyInput}
              onChange={setGeminiKeyInput}
              onClear={() => {
                setGeminiKeyInput('');
                setClearGemini(true);
              }}
              clearable={Boolean(settings.geminiApiKey)}
              url={geminiUrl}
              onUrlChange={setGeminiUrl}
              testing={geminiTest.testing}
              testResult={geminiTest.result}
              onTest={() => testProvider('gemini')}
            />
            <ProviderToggle
              label="Groq"
              description="Primary Exam Editor model (llama-3.1-8b-instant). If disabled, the tool falls back to Gemini."
              enabled={groqEnabled}
              onEnabledChange={setGroqEnabled}
            />
            <ApiKeyField
              label="Groq API Key"
              description="Primary Exam Editor model (llama-3.1-8b-instant). If unset or failing, the tool falls back to Gemini."
              masked={settings.groqApiKey}
              value={groqKeyInput}
              onChange={setGroqKeyInput}
              onClear={() => {
                setGroqKeyInput('');
                setClearGroq(true);
              }}
              clearable={Boolean(settings.groqApiKey)}
              url={groqUrl}
              onUrlChange={setGroqUrl}
              testing={groqTest.testing}
              testResult={groqTest.result}
              onTest={() => testProvider('groq')}
            />
          </CardContent>
        </Card>
      </TabsContent>

      <div className="flex justify-end">
        <Button onClick={save} disabled={saving}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Changes
        </Button>
      </div>
    </Tabs>
  );
}

/** A labelled on/off switch row used to enable/disable an AI provider. */
function ProviderToggle({
  label,
  description,
  enabled,
  onEnabledChange,
}: {
  label: string;
  description: string;
  enabled: boolean;
  onEnabledChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border p-4">
      <div className="space-y-0.5">
        <Label htmlFor={`enable-${label}`}>{label}</Label>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <div className="flex items-center gap-2">
        <span
          className={
            enabled
              ? 'text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700'
              : 'text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-500'
          }
        >
          {enabled ? 'Enabled' : 'Disabled'}
        </span>
        <Switch
          id={`enable-${label}`}
          checked={enabled}
          onCheckedChange={onEnabledChange}
        />
      </div>
    </div>
  );
}

function ApiKeyField({
  label,
  description,
  masked,
  value,
  onChange,
  onClear,
  clearable,
  url,
  onUrlChange,
  testing,
  testResult,
  onTest,
}: {
  label: string;
  description: string;
  masked: string;
  value: string;
  onChange: (v: string) => void;
  onClear: () => void;
  clearable: boolean;
  url?: string;
  onUrlChange?: (v: string) => void;
  testing?: boolean;
  testResult?: { ok: boolean; message: string } | null;
  onTest?: () => void;
}) {
  const safeUrl = (url || '').trim();
  return (
    <div className="space-y-3 rounded-xl border p-4">
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor={`key-${label}`}>{label}</Label>
        <span
          className={
            masked
              ? 'text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700'
              : 'text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-500'
          }
        >
          {masked ? `Set (${masked})` : 'Not set (env fallback)'}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <Input
          id={`key-${label}`}
          type="password"
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Paste a new key to set or update"
        />
        {clearable && (
          <Button variant="outline" size="sm" type="button" onClick={onClear}>
            <Trash2 className="w-4 h-4" /> Clear
          </Button>
        )}
      </div>

      {masked && (
        <p className="text-xs text-emerald-600">
          Key is stored ({masked}). Leave the field blank to keep it, paste a new key to replace it, or
          use <span className="font-medium">Clear</span> to remove it.
        </p>
      )}

      {onUrlChange && (
        <div>
          <Label htmlFor={`url-${label}`} className="text-xs">
            Get API key URL
          </Label>
          <div className="mt-1 flex items-center gap-2">
            <Input
              id={`url-${label}`}
              type="url"
              value={url || ''}
              onChange={(e) => onUrlChange(e.target.value)}
              placeholder="https://…"
            />
            {safeUrl && (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Open
              </a>
            )}
          </div>
        </div>
      )}

      {onTest && (
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" type="button" onClick={onTest} disabled={testing}>
            {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            Test connection
          </Button>
          {testResult && (
            <span
              className={
                testResult.ok
                  ? 'inline-flex items-center gap-1 text-xs font-medium text-emerald-700'
                  : 'inline-flex items-center gap-1 text-xs font-medium text-red-600'
              }
            >
              {testResult.ok ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <XCircle className="w-3.5 h-3.5" />
              )}
              {testResult.message}
            </span>
          )}
        </div>
      )}

      <p className="text-xs text-muted-foreground">{description}</p>
    </div>
  );
}
