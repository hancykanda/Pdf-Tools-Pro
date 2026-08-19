/**
 * `POST /api/subscription/sonicpesa` — start a SonicPesa Push USSD checkout.
 *
 * SonicPesa auth is a single API key sent as the `X-API-KEY` header (no JWT
 * token exchange). Creating an order sends a USSD push to the customer's phone;
 * the customer approves it on-device. There is no hosted checkout link/iframe,
 * so we return the order reference and let the UI poll status while the customer
 * approves the USSD prompt. When the payment succeeds, SonicPesa sends a
 * `X-SonicPesa-Signature`-signed webhook to `POST /api/webhooks/payment?gateway=sonicpesa`,
 * which flips the row to ACTIVE.
 *
 * Requires the SonicPesa admin settings: API Key (Secret Key) and the webhook
 * signing secret (Webhook Secret). The customer phone is required for the USSD
 * push and is collected in the subscription UI.
 */
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getGatewayApiKey } from '@/lib/settings';
import { createSubscription, ensureDefaultPlan } from '@/lib/subscription';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SONICPESA_API_BASE = (process.env.SONICPESA_API_BASE || 'https://api.sonicpesa.com/api/v1').replace(/\/+$/, '');
const CREATE_ORDER_PATH = '/payment/create_order';
const MIN_AMOUNT = 500; // SonicPesa minimum collection amount (TZS).

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const apiKey = (await getGatewayApiKey('SONICPESA')).trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: 'SonicPesa gateway is not configured (set API Key in Payment Gateway settings)' },
        { status: 501 },
      );
    }

    let body: { planId?: unknown; phone?: unknown } = {};
    try {
      body = (await request.json()) as { planId?: unknown; phone?: unknown };
    } catch {
      body = {};
    }
    const requestedPlanId = typeof body.planId === 'string' ? body.planId : '';
    // Phone is mandatory: SonicPesa delivers the payment prompt via USSD push.
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    if (!phone) {
      return NextResponse.json({ error: 'Phone number is required for SonicPesa USSD payment' }, { status: 400 });
    }

    let plan = requestedPlanId ? await prisma.plan.findUnique({ where: { id: requestedPlanId } }) : null;
    if (!plan) {
      const anyPlan = await prisma.plan.count();
      if (requestedPlanId && anyPlan > 0) {
        return NextResponse.json({ error: 'Plan not found' }, { status: 400 });
      }
      plan = await prisma.plan.findUnique({ where: { id: await ensureDefaultPlan() } });
    }
    if (!plan || !plan.active) {
      return NextResponse.json({ error: 'Plan is not active' }, { status: 400 });
    }

    const amount = Math.max(MIN_AMOUNT, Math.round(plan.priceMonthly));
    const currency = plan.currency || 'TZS';

    // Create the SonicPesa order — this triggers the USSD push to the customer.
    const res = await fetch(`${SONICPESA_API_BASE}${CREATE_ORDER_PATH}`, {
      method: 'POST',
      headers: { 'X-API-KEY': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        buyer_email: user.email,
        buyer_name: user.name ?? 'Customer',
        buyer_phone: phone,
        amount,
        currency,
      }),
    });

    const raw = await res.text();
    if (!res.ok) {
      console.error('[sonicpesa] create order failed', res.status, raw);
      return NextResponse.json({ error: 'Failed to create SonicPesa order', detail: raw }, { status: 502 });
    }

    let parsed: { order_id?: string; data?: { order_id?: string } } = {};
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = {};
    }
    const orderId =
      (typeof parsed.order_id === 'string' && parsed.order_id) ||
      (parsed.data && typeof parsed.data.order_id === 'string' ? parsed.data.order_id : '') ||
      '';
    if (!orderId) {
      console.error('[sonicpesa] response missing order_id', raw.slice(0, 1000));
      return NextResponse.json({ error: 'SonicPesa response missing order_id' }, { status: 502 });
    }

    const { id } = await createSubscription({
      userId: user.id,
      planId: plan.id,
      gateway: 'SONICPESA',
      gatewayRef: orderId,
    });

    return NextResponse.json(
      {
        subscriptionId: id,
        gatewayRef: orderId,
        status: 'PENDING',
        instructions: 'Approve the USSD prompt on your phone to complete the payment.',
      },
      { status: 201 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to start SonicPesa checkout';
    const isClientError = /plan|gateway|user|phone/i.test(message);
    console.error('[sonicpesa] subscription error:', error);
    return NextResponse.json({ error: message }, { status: isClientError ? 400 : 500 });
  }
}
