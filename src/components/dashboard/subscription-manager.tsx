'use client';

import * as React from 'react';
import { Loader2, CreditCard, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/components/ui/sonner';
import { formatCurrency } from '@/lib/format';
import { summarizeFeatures } from '@/lib/planFeatures';

type Plan = {
  id: string;
  name: string;
  description: string | null;
  priceMonthly: number;
  currency: string;
  features: string;
  active: boolean;
};

type FreeTrialView = {
  enabled: boolean;
  durationDays: number;
  terms: string;
};

type StatusView = {
  active: boolean;
  status: string | null;
  planId: string | null;
  gateway: string | null;
  isTrial?: boolean;
  trialEndsAt?: string | null;
  role?: string;
};

const GATEWAYS = [
  { value: 'SNIPPE', label: 'Snippe (Mobile Money)' },
  { value: 'CLICKPESA', label: 'ClickPesa (Hosted)' },
  { value: 'SONICPESA', label: 'SonicPesa (USSD)' },
  { value: 'MANUAL', label: 'Manual / Bank transfer' },
] as const;

export function SubscriptionManager({ initialActive }: { initialActive: boolean }) {
  const [plans, setPlans] = React.useState<Plan[]>([]);
  const [status, setStatus] = React.useState<StatusView | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [planId, setPlanId] = React.useState<string>('');
  const [gateway, setGateway] = React.useState<string>('SNIPPE');
  const [submitting, setSubmitting] = React.useState(false);
  const [gatewayRef, setGatewayRef] = React.useState<string | null>(null);
  const [checkoutUrl, setCheckoutUrl] = React.useState<string | null>(null);
  const [phone, setPhone] = React.useState('');
  const [backendReady, setBackendReady] = React.useState(true);
  const [freeTrial, setFreeTrial] = React.useState<FreeTrialView | null>(null);
  const [startingTrial, setStartingTrial] = React.useState(false);
  const [pollingTrial, setPollingTrial] = React.useState(false);
  const [waiting, setWaiting] = React.useState(false);
  const [success, setSuccess] = React.useState(false);
  const [secondsLeft, setSecondsLeft] = React.useState(120);
  const waitInterval = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const waitTimeout = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  function stopWaitingTimers() {
    if (waitInterval.current) clearInterval(waitInterval.current);
    if (waitTimeout.current) clearTimeout(waitTimeout.current);
    waitInterval.current = null;
    waitTimeout.current = null;
  }

  // SonicPesa Push USSD: show a "waiting for payment" modal with a 2-minute
  // auto-close. The gateway webhook flips the subscription to ACTIVE, which the
  // status poll detects and turns into the success screen.
  function startWaiting() {
    setWaiting(true);
    setSecondsLeft(120);
    stopWaitingTimers();
    waitInterval.current = setInterval(() => {
      setSecondsLeft((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    waitTimeout.current = setTimeout(() => {
      setWaiting(false);
      stopWaitingTimers();
    }, 120_000);
  }

  function handleCancelWaiting() {
    stopWaitingTimers();
    setWaiting(false);
    setGatewayRef(null);
    // Best-effort: ask the server to cancel the pending subscription.
    fetch('/api/subscription/manage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'cancel' }),
    }).catch(() => {});
  }

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [plansRes, statusRes] = await Promise.all([
          fetch('/api/subscription'),
          fetch('/api/subscription/status'),
        ]);

        if (!plansRes.ok || !statusRes.ok) {
          if (!cancelled) setBackendReady(false);
          return;
        }

        const plansData = (await plansRes.json()) as {
          plans?: Plan[];
          freeTrial?: FreeTrialView;
        } | Plan[];
        const statusData = (await statusRes.json()) as StatusView;

        if (cancelled) return;

        const list = Array.isArray(plansData)
          ? plansData
          : ((plansData as { plans?: Plan[] }).plans ?? []);
        setPlans(list);
        setStatus(statusData);
        const ft = !Array.isArray(plansData) ? plansData.freeTrial : undefined;
        if (ft) setFreeTrial(ft);
        if (list.length > 0) setPlanId(list[0].id);
      } catch {
        if (!cancelled) setBackendReady(false);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Poll subscription status while a free trial is starting (the DB row is
  // written immediately, so polling just refreshes the UI state).
  React.useEffect(() => {
    if (!pollingTrial) return;
    let active = true;
    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/subscription/status');
        if (!res.ok) return;
        const data = (await res.json()) as StatusView;
        if (!active) return;
        setStatus((prev) =>
          prev
            ? { ...prev, active: data.active, status: data.status, isTrial: data.isTrial, trialEndsAt: data.trialEndsAt, gateway: data.gateway ?? prev.gateway }
            : { ...data },
        );
        if (data.active) {
          clearInterval(interval);
          setPollingTrial(false);
        }
      } catch {
        /* keep polling */
      }
    }, 3000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [pollingTrial]);

  async function handleStartTrial() {
    setStartingTrial(true);
    try {
      const res = await fetch('/api/subscription/trial', { method: 'POST' });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        toast(data.error ?? 'Could not start free trial', { variant: 'error' });
        return;
      }
      setPollingTrial(true);
      toast('Free trial started', { variant: 'success' });
    } catch {
      toast('Could not reach the subscription service', { variant: 'error' });
    } finally {
      setStartingTrial(false);
    }
  }

  async function handleSubscribe() {
    if (!planId) {
      toast('Select a plan first', { variant: 'error' });
      return;
    }
    setSubmitting(true);
    try {
      // Snippe/ClickPesa use their own endpoint that creates the embedded
      // checkout session; MANUAL uses the generic endpoint.
      const endpoint =
        gateway === 'SNIPPE'
          ? '/api/subscription/snippe'
          : gateway === 'CLICKPESA'
            ? '/api/subscription/clickpesa'
            : gateway === 'SONICPESA'
              ? '/api/subscription/sonicpesa'
              : '/api/subscription';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId, gateway, ...(gateway === 'SONICPESA' ? { phone } : {}) }),
      });
      const data = (await res.json()) as {
        gatewayRef?: string;
        checkoutUrl?: string;
        ok?: boolean;
        error?: string;
      };
      if (!res.ok) {
        toast(data.error ?? 'Subscription request failed', { variant: 'error' });
        return;
      }
      setGatewayRef(data.gatewayRef ?? null);
      setCheckoutUrl(data.checkoutUrl ?? null);
      if (gateway === 'SONICPESA') startWaiting();
      toast('Subscription request created', { variant: 'success' });
    } catch {
      toast('Could not reach the subscription service', { variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  }

  // Poll subscription status after a checkout starts; the gateway webhook is
  // what flips PENDING -> ACTIVE, so we just watch for it.
  React.useEffect(() => {
    if (!gatewayRef) return;
    let active = true;
    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/subscription/status');
        if (!res.ok) return;
        const data = (await res.json()) as StatusView & { gateway?: string | null };
        if (!active) return;
        setStatus((prev) =>
          prev
            ? { ...prev, active: data.active, status: data.status, gateway: data.gateway ?? prev.gateway }
            : { active: data.active, status: data.status, planId: null, gateway: data.gateway ?? null },
        );
        if (data.active) {
          clearInterval(interval);
          setCheckoutUrl(null);
          setGatewayRef(null);
          setWaiting(false);
          stopWaitingTimers();
          setSuccess(true);
        }
      } catch {
        /* keep polling */
      }
    }, 3000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [gatewayRef]);

  // Clear any pending waiting-modal timers on unmount.
  React.useEffect(() => () => stopWaitingTimers(), []);

  async function handleCancel() {
    setSubmitting(true);
    try {
      const res = await fetch('/api/subscription/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel' }),
      });
      if (!res.ok) {
        toast('Could not cancel subscription', { variant: 'error' });
        return;
      }
      toast('Subscription cancelled', { variant: 'success' });
      setStatus((s) => (s ? { ...s, active: false, status: 'CANCELLED' } : s));
    } catch {
      toast('Could not reach the subscription service', { variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  }

  function parseFeatures(raw: string): string[] {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return raw ? [raw] : [];
    }
  }

  const isActive = status?.active ?? initialActive;

  return (
    <div className="space-y-6">
      {loading ? (
        <Card>
          <CardContent className="flex items-center justify-center py-12 text-muted-foreground">
            <Loader2 className="w-5 h-5 mr-2 animate-spin" /> Loading subscription…
          </CardContent>
        </Card>
      ) : !backendReady ? (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center text-muted-foreground">
            <AlertCircle className="w-8 h-8 mx-auto mb-3 text-amber-500" />
            <p className="font-medium text-foreground">Subscription service is not connected yet</p>
            <p className="text-sm mt-1">
              The plans listed below are illustrative. Wire up the subscription backend to enable
              checkout.
            </p>
          </CardContent>
        </Card>
      ) : null}

      {status && (
        <Card>
          <CardHeader>
            <CardTitle>Current status</CardTitle>
            <CardDescription>Your active subscription details</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              {isActive ? (
                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
              ) : (
                <AlertCircle className="w-8 h-8 text-amber-500" />
              )}
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">
                    {isActive
                      ? status.isTrial
                        ? 'Free trial'
                        : 'Active'
                      : status.status ?? 'No active plan'}
                  </span>
                  <Badge variant={isActive ? (status.isTrial ? 'info' : 'success') : 'warning'}>
                    {status.status ?? 'NONE'}
                  </Badge>
                </div>
                {status.gateway && !status.isTrial && (
                  <p className="text-sm text-muted-foreground">Gateway: {status.gateway}</p>
                )}
                {status.isTrial && status.trialEndsAt && (
                  <p className="text-sm text-muted-foreground">
                    Trial ends {new Date(status.trialEndsAt).toLocaleDateString()}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
          {isActive && (
            <CardFooter>
              <Button variant="outline" onClick={handleCancel} disabled={submitting}>
                {status.isTrial ? 'End trial' : 'Cancel subscription'}
              </Button>
            </CardFooter>
          )}
        </Card>
      )}

      {freeTrial?.enabled && status?.role === 'TEACHER' && !isActive && !pollingTrial && (
        <Card className="border-primary/40 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              Start your free trial
            </CardTitle>
            <CardDescription>
              Try every premium teacher tool free for {freeTrial.durationDays} days. No payment
              required to start.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {freeTrial.terms && (
              <div className="rounded-lg border border-border bg-white p-4">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Trial terms
                </p>
                <p className="text-sm text-foreground whitespace-pre-wrap mt-1">
                  {freeTrial.terms}
                </p>
              </div>
            )}
            <Button onClick={handleStartTrial} disabled={startingTrial} className="w-full sm:w-auto">
              {startingTrial ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              Start {freeTrial.durationDays}-day free trial
            </Button>
          </CardContent>
        </Card>
      )}

      {pollingTrial && (
        <Card>
          <CardContent className="flex items-center justify-center py-8 text-muted-foreground">
            <Loader2 className="w-5 h-5 mr-2 animate-spin" /> Activating your free trial…
          </CardContent>
        </Card>
      )}

      {gatewayRef && (
        <Card className="border-primary/40 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              {checkoutUrl ? 'Complete payment' : 'Complete your payment'}
            </CardTitle>
            <CardDescription>
              {checkoutUrl
                ? `Pay with mobile money in the widget below. It activates automatically once ${gateway} confirms the payment.`
                : 'Use the reference below when paying via the selected gateway. Status updates automatically via webhook.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {checkoutUrl && (
              <div className="overflow-hidden rounded-xl border border-border bg-white">
                  <iframe
                    src={checkoutUrl}
                    title={`${gateway} secure checkout`}
                    className="h-[560px] w-full"
                    allow="payment"
                  />
              </div>
            )}
            <div className="rounded-lg bg-white border border-border p-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Gateway Reference</p>
              <p className="font-mono text-lg font-semibold text-foreground break-all">{gatewayRef}</p>
            </div>
            <div className="text-sm text-muted-foreground">
              {checkoutUrl ? (
                <>
                  Prefer a separate tab?{' '}
                  <a
                    href={checkoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline"
                  >
                    Open {gateway} checkout
                  </a>
                  . Payment is handled by {gateway}; no Stripe involved.
                </>
              ) : (
                <>
                  After paying through {gateway}, our server receives a webhook callback that marks this
                  subscription <Badge variant="success">ACTIVE</Badge>. No Stripe is involved — payment is
                  handled by the {gateway} gateway.
                </>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {!loading && backendReady && plans.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Available plans</CardTitle>
            <CardDescription>Subscribe to unlock all premium teacher tools.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              {plans.map((plan) => {
                const features = summarizeFeatures(parseFeatures(plan.features));
                return (
                  <div
                    key={plan.id}
                    className={`rounded-xl border p-4 ${
                      planId === plan.id ? 'border-primary ring-1 ring-primary' : 'border-border'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-foreground">{plan.name}</span>
                      <span className="text-sm text-muted-foreground">
                        {formatCurrency(plan.priceMonthly, plan.currency)}/mo
                      </span>
                    </div>
                    {plan.description && (
                      <p className="text-xs text-muted-foreground mt-1">{plan.description}</p>
                    )}
                    {features.length > 0 && (
                      <ul className="mt-3 space-y-1">
                        {features.map((f) => (
                          <li key={f} className="flex items-center gap-2 text-xs text-muted-foreground">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                            {f}
                          </li>
                        ))}
                      </ul>
                    )}
                    <Button
                      type="button"
                      variant={planId === plan.id ? 'default' : 'outline'}
                      size="sm"
                      className="mt-3 w-full"
                      onClick={() => setPlanId(plan.id)}
                    >
                      {planId === plan.id ? 'Selected' : 'Select'}
                    </Button>
                  </div>
                );
              })}
            </div>

            <Separator />

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="gateway">Payment gateway</Label>
                <Select value={gateway} onValueChange={setGateway}>
                  <SelectTrigger id="gateway">
                    <SelectValue placeholder="Select gateway" />
                  </SelectTrigger>
                  <SelectContent>
                    {GATEWAYS.map((g) => (
                      <SelectItem key={g.value} value={g.value}>
                        {g.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {gateway === 'SONICPESA' && (
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone number</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="2557XXXXXXX"
                  />
                  <p className="text-xs text-muted-foreground">
                    SonicPesa sends a USSD prompt to this number to approve the payment.
                  </p>
                </div>
              )}
            </div>

            <Button onClick={handleSubscribe} disabled={submitting || !planId} className="w-full sm:w-auto">
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
              Subscribe via {gateway}
            </Button>

            <p className="text-xs text-muted-foreground">
              We don&apos;t use Stripe. After you subscribe, complete payment through the chosen
              gateway using the generated reference. The gateway sends a webhook to{' '}
              <code className="text-foreground">/api/webhooks/payment</code> which flips your
              status to ACTIVE automatically.
            </p>
          </CardContent>
        </Card>
      )}

      {waiting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 text-center shadow-xl">
            <Loader2 className="w-10 h-10 animate-spin mx-auto text-primary" />
            <h3 className="mt-4 font-display font-semibold text-lg text-brand-dark">Waiting for payment</h3>
            <p className="text-sm text-muted-foreground mt-2">
              Please approve the USSD prompt on your phone to complete the payment.
            </p>
            <p className="text-xs text-muted-foreground mt-3">
              This window closes automatically in {Math.floor(secondsLeft / 60)}:
              {String(secondsLeft % 60).padStart(2, '0')}.
            </p>
            <button
              type="button"
              onClick={handleCancelWaiting}
              className="mt-5 w-full rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel payment
            </button>
          </div>
        </div>
      )}

      {success && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 text-center shadow-xl">
            <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-500" />
            <h3 className="mt-4 font-display font-semibold text-lg text-brand-dark">Payment successful</h3>
            <p className="text-sm text-muted-foreground mt-2">
              Your subscription is now active. Enjoy all premium teacher tools.
            </p>
            <button
              type="button"
              onClick={() => setSuccess(false)}
              className="mt-5 w-full rounded-xl bg-brand-red px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Continue
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
