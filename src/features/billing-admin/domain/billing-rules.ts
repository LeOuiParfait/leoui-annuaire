import { PAID_PLANS, type SubscriptionTier } from '@/lib/subscription-plans';

export type PaidTier = Exclude<SubscriptionTier, 'free'>;
export type BillingProvider = 'stripe' | 'paypal' | 'admin_trial' | 'admin_gift';

export const PAID_TIERS: PaidTier[] = ['starter', 'pro', 'elite'];
export const BILLING_CYCLE_DAYS = 30;
export const MAX_GRANT_DAYS = 90;
export const TRIAL_REMINDER_DAYS = 3;
const DAY_MS = 86_400_000;

export const isPaidTier = (t: unknown): t is PaidTier => PAID_TIERS.includes(t as PaidTier);

export function planPrice(tier: unknown): number {
  return PAID_PLANS.find((p) => p.id === tier)?.price ?? 0;
}

export function planName(tier: unknown): string {
  return PAID_PLANS.find((p) => p.id === tier)?.name ?? 'Gratuit';
}

export const addDays = (iso: string, days: number): string => new Date(new Date(iso).getTime() + days * DAY_MS).toISOString();

export const daysBetween = (fromIso: string, toIso: string): number =>
  Math.ceil((new Date(toIso).getTime() - new Date(fromIso).getTime()) / DAY_MS);

/** Montant au prorata d'un mois de 30 jours, arrondi au centime. */
export function prorate(monthlyPrice: number, days: number): number {
  return Math.round(((monthlyPrice * days) / BILLING_CYCLE_DAYS) * 100) / 100;
}

export function assertDays(days: unknown): number {
  const n = Number(days);
  if (!Number.isInteger(n) || n < 1 || n > MAX_GRANT_DAYS) {
    throw new Error(`Le nombre de jours doit être un entier entre 1 et ${MAX_GRANT_DAYS}`);
  }
  return n;
}

export const MAX_GIFT_MONTHS = 36;
/** Durée d'une formule offerte : mois (1-36) ou null = illimitée. */
export const assertGiftMonths = (months: unknown): number | null => {
  if (months === null || months === undefined || months === 0) return null;
  const n = Number(months);
  if (!Number.isInteger(n) || n < 1 || n > MAX_GIFT_MONTHS) {
    throw new Error(`La durée doit être un entier entre 1 et ${MAX_GIFT_MONTHS} mois, ou vide pour une offre illimitée`);
  }
  return n;
};

export interface ExtensionQuote {
  previousEnd: string;
  newEnd: string;
  days: number;
  /** Montant facturé en plus pour les jours de prolongation (0 si offerts). */
  extraCharge: number;
  /** Montant du prochain prélèvement à la nouvelle échéance. */
  nextInvoice: number;
}

/**
 * Prolongation : la période est décalée de `days` jours à partir de l'échéance
 * (ou de maintenant si elle est déjà dépassée). Les jours de prolongation sont
 * soit offerts, soit facturés au prorata et ajoutés au prochain prélèvement.
 */
export function quoteExtension(input: {
  monthlyPrice: number;
  currentEnd: string | null;
  days: number;
  billExtraDays: boolean;
  now: string;
}): ExtensionQuote {
  const days = assertDays(input.days);
  const base = input.currentEnd && new Date(input.currentEnd) > new Date(input.now) ? input.currentEnd : input.now;
  const extraCharge = input.billExtraDays ? prorate(input.monthlyPrice, days) : 0;
  return {
    previousEnd: base,
    newEnd: addDays(base, days),
    days,
    extraCharge,
    nextInvoice: Math.round((input.monthlyPrice + extraCharge) * 100) / 100,
  };
}

export type SubscriberState = 'trial' | 'gifted' | 'active' | 'past_due' | 'canceling' | 'canceled';

export interface VendorBillingRecord {
  id: string;
  uid: string;
  name: string;
  email: string;
  category: string;
  tier: SubscriptionTier;
  status: string;
  provider: BillingProvider | null;
  periodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  stripeSubscriptionId: string | null;
  stripeCustomerId: string | null;
  paypalSubscriptionId: string | null;
  trialReminderSent: boolean;
}

export interface SubscriberView extends VendorBillingRecord {
  state: SubscriberState;
  planName: string;
  monthlyAmount: number;
  daysLeft: number | null;
}

export function toSubscriberView(v: VendorBillingRecord, now: string): SubscriberView {
  const isTrial = v.provider === 'admin_trial';
  const isGift = v.provider === 'admin_gift';
  let state: SubscriberState = 'active';
  if (v.status === 'past_due') state = 'past_due';
  else if (v.status === 'canceled' || v.status === 'inactive') state = 'canceled';
  else if (isTrial) state = 'trial';
  else if (isGift) state = 'gifted';
  else if (v.cancelAtPeriodEnd) state = 'canceling';
  return {
    ...v,
    state,
    planName: planName(v.tier),
    monthlyAmount: isTrial || isGift || state === 'canceled' ? 0 : planPrice(v.tier),
    daysLeft: v.periodEnd ? daysBetween(now, v.periodEnd) : null,
  };
}

export interface SubscriptionTotals {
  mrr: number;
  paying: number;
  trials: number;
  gifted: number;
  pastDue: number;
  canceling: number;
}

export function computeTotals(views: SubscriberView[]): SubscriptionTotals {
  const t: SubscriptionTotals = { mrr: 0, paying: 0, trials: 0, gifted: 0, pastDue: 0, canceling: 0 };
  for (const v of views) {
    if (v.state === 'trial') t.trials++;
    else if (v.state === 'gifted') t.gifted++;
    else if (v.state === 'past_due') t.pastDue++;
    else if (v.state === 'canceling') { t.canceling++; t.paying++; t.mrr += v.monthlyAmount; }
    else if (v.state === 'active') { t.paying++; t.mrr += v.monthlyAmount; }
  }
  t.mrr = Math.round(t.mrr * 100) / 100;
  return t;
}

export const hasLiveProviderSubscription = (v: VendorBillingRecord, now: string): boolean =>
  (v.provider === 'stripe' || v.provider === 'paypal') &&
  v.status === 'active' &&
  isPaidTier(v.tier) &&
  (!v.periodEnd || new Date(v.periodEnd) > new Date(now));
