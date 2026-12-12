import { NextResponse } from 'next/server';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { requireAuth } from '@/lib/api-auth';
import { ForbiddenError, MarketError } from '@/lib/market/errors';
import { AdminBillingRepository } from './repositories/admin-billing.repository';
import { StripePaymentGateway } from './repositories/stripe-payment.gateway';
import { BillingAdminService, BillingRuleError } from './services/billing-admin.service';
import { EmailBillingMailer } from './services/email-billing.mailer';

let service: BillingAdminService | null = null;
export function getBillingAdminService(): BillingAdminService {
  return (service ??= new BillingAdminService({
    repo: new AdminBillingRepository(),
    gateway: new StripePaymentGateway(),
    mailer: new EmailBillingMailer(),
  }));
}

export async function requireAdmin(req: Request): Promise<DecodedIdToken> {
  const decoded = await requireAuth(req);
  if (decoded.role !== 'admin') throw new ForbiddenError("Accès réservé à l'équipe LeOui.net");
  return decoded;
}

export async function handle(fn: () => Promise<unknown>): Promise<NextResponse> {
  try {
    return NextResponse.json({ ok: true, ...((await fn()) as object) });
  } catch (e) {
    if (e instanceof MarketError) return NextResponse.json({ ok: false, error: e.message }, { status: e.status });
    if (e instanceof BillingRuleError) return NextResponse.json({ ok: false, error: e.message }, { status: 400 });
    console.error('[billing-admin]', e);
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : 'Erreur' }, { status: 500 });
  }
}
