import { auth } from '@/lib/firebase';
import type { SubscriptionEntitlements } from '@/lib/subscription-access';
import type { ExtensionQuote, SubscriberView, SubscriptionTotals } from '../domain/billing-rules';
import type { BillingEvent } from '../domain/types';

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.ok === false) throw new Error(json.error || 'Une erreur est survenue.');
  return json as T;
}

const base = (id: string) => `/api/admin/subscriptions/${id}`;

export interface GrantOptions {
  entitlements?: SubscriptionEntitlements;
  customPerks?: string[];
}

export const billingAdminApi = {
  list: () => call<{ subscribers: SubscriberView[]; totals: SubscriptionTotals }>('/api/admin/subscriptions'),
  search: (q: string) => call<{ vendors: SubscriberView[] }>(`/api/admin/subscriptions/search?q=${encodeURIComponent(q)}`).then((r) => r.vendors),
  events: (id: string) => call<{ events: BillingEvent[] }>(`${base(id)}/events`).then((r) => r.events),
  grantTrial: (id: string, tier: string, days: number, opts?: GrantOptions) =>
    call<{ endsAt: string }>(`${base(id)}/trial`, { method: 'POST', body: JSON.stringify({ tier, days, ...opts }) }),
  grantGift: (id: string, tier: string, months: number | null, opts?: GrantOptions) =>
    call<{ endsAt: string | null }>(`${base(id)}/gift`, { method: 'POST', body: JSON.stringify({ tier, months, ...opts }) }),
  revokeGrant: (id: string) =>
    call<{ revoked: boolean }>(`${base(id)}/revoke`, { method: 'POST', body: '{}' }),
  quote: (id: string, days: number, bill: boolean) =>
    call<{ quote: ExtensionQuote }>(`${base(id)}/extend?days=${days}&bill=${bill ? 1 : 0}`).then((r) => r.quote),
  extend: (id: string, days: number, billExtraDays: boolean) =>
    call<{ quote: ExtensionQuote; chargeApplied: boolean; note: string | null }>(`${base(id)}/extend`, {
      method: 'POST', body: JSON.stringify({ days, billExtraDays }),
    }),
};
