import { stripe } from '@/lib/stripe';
import type { PaymentGateway } from './billing.repository.interface';

const toIso = (unix?: number | null) => (unix ? new Date(unix * 1000).toISOString() : null);

export class StripePaymentGateway implements PaymentGateway {
  async getPeriodEnd(subscriptionId: string) {
    const sub = (await stripe.subscriptions.retrieve(subscriptionId)) as any;
    return toIso(sub.trial_end) ?? toIso(sub.items?.data?.[0]?.current_period_end) ?? toIso(sub.current_period_end);
  }

  async shiftNextBilling(input: Parameters<PaymentGateway['shiftNextBilling']>[0]) {
    const sub = (await stripe.subscriptions.update(input.subscriptionId, {
      trial_end: Math.floor(new Date(input.newEndIso).getTime() / 1000),
      proration_behavior: 'none',
    })) as any;

    let chargeApplied = false;
    if (input.extraChargeEur > 0 && input.customerId) {
      try {
        await stripe.invoiceItems.create({
          customer: input.customerId,
          subscription: input.subscriptionId,
          amount: Math.round(input.extraChargeEur * 100),
          currency: 'eur',
          description: input.description,
        } as any);
        chargeApplied = true;
      } catch (e) {
        console.error('[billing-admin] supplément Stripe non créé:', e);
      }
    }
    return { periodEnd: toIso(sub.trial_end) ?? input.newEndIso, chargeApplied };
  }
}
