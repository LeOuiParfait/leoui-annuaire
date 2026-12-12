import { stripe } from '@/lib/stripe';
import { getPaypalAccessToken, getPaypalBaseUrl } from '@/lib/paypal';
import type { SubscriptionCanceller } from './vendor-erasure.repository.interface';

export class PaymentSubscriptionCanceller implements SubscriptionCanceller {
  async cancelStripe(subscriptionId: string) {
    try { await stripe.subscriptions.cancel(subscriptionId); } catch (e: any) {
      if (e?.code === 'resource_missing' || e?.statusCode === 404) return;
      throw new Error(`Résiliation Stripe impossible : ${e?.message || e}`);
    }
  }

  async cancelPaypal(subscriptionId: string) {
    const token = await getPaypalAccessToken();
    const res = await fetch(`${getPaypalBaseUrl()}/v1/billing/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'Compte supprimé par LeOui.net' }),
    });
    if (res.ok || res.status === 404 || res.status === 422) return;
    throw new Error(`Résiliation PayPal impossible (HTTP ${res.status})`);
  }
}
