import type Stripe from 'stripe';
import type { SubscriptionTier } from './subscription-plans';

export interface SubscriptionEntitlements {
  canBeListed: boolean;
  canReceiveLeads: boolean;
  boostedRanking: boolean;
  homepageHighlight: boolean;
  prioritySupport: boolean;
  analyticsLevel: 'none' | 'basic' | 'advanced';
}

export function entitlementsFromTier(tier: SubscriptionTier): SubscriptionEntitlements {
  if (tier === 'elite') {
    return {
      canBeListed: true,
      canReceiveLeads: true,
      boostedRanking: true,
      homepageHighlight: true,
      prioritySupport: true,
      analyticsLevel: 'advanced',
    };
  }
  if (tier === 'pro') {
    return {
      canBeListed: true,
      canReceiveLeads: true,
      boostedRanking: true,
      homepageHighlight: false,
      prioritySupport: false,
      analyticsLevel: 'advanced',
    };
  }
  if (tier === 'starter') {
    return {
      canBeListed: true,
      canReceiveLeads: true,
      boostedRanking: false,
      homepageHighlight: false,
      prioritySupport: false,
      analyticsLevel: 'basic',
    };
  }
  return {
    canBeListed: true,
    canReceiveLeads: true,
    boostedRanking: false,
    homepageHighlight: false,
    prioritySupport: false,
    analyticsLevel: 'none',
  };
}

/** Options cochables d'une formule (admin) — libellés affichés dans les e-mails. */
export const ENTITLEMENT_OPTIONS: { key: keyof Omit<SubscriptionEntitlements, 'analyticsLevel'>; label: string }[] = [
  { key: 'canBeListed', label: 'Fiche publique visible dans l’annuaire' },
  { key: 'canReceiveLeads', label: 'Réception des demandes des couples' },
  { key: 'boostedRanking', label: 'Classement prioritaire dans les résultats' },
  { key: 'homepageHighlight', label: 'Mise en avant sur la page d’accueil' },
  { key: 'prioritySupport', label: 'Support prioritaire' },
];

export const ANALYTICS_LABELS: Record<SubscriptionEntitlements['analyticsLevel'], string> = {
  none: 'Pas de statistiques',
  basic: 'Statistiques de base',
  advanced: 'Statistiques avancées',
};

/** Libellés FR des avantages réellement activés (pour l’e-mail). */
export function perkLabels(e: SubscriptionEntitlements): string[] {
  const out = ENTITLEMENT_OPTIONS.filter((o) => e[o.key]).map((o) => o.label);
  if (e.analyticsLevel !== 'none') out.push(ANALYTICS_LABELS[e.analyticsLevel]);
  return out;
}

/** Fusionne une sélection admin sur les valeurs par défaut du tier. */
export function sanitizeEntitlements(input: unknown, tier: SubscriptionTier): SubscriptionEntitlements {
  const base = entitlementsFromTier(tier);
  if (!input || typeof input !== 'object') return base;
  const i = input as Record<string, unknown>;
  const bool = (k: keyof Omit<SubscriptionEntitlements, 'analyticsLevel'>) =>
    typeof i[k] === 'boolean' ? (i[k] as boolean) : base[k];
  const lvl = i.analyticsLevel;
  return {
    canBeListed: bool('canBeListed'),
    canReceiveLeads: bool('canReceiveLeads'),
    boostedRanking: bool('boostedRanking'),
    homepageHighlight: bool('homepageHighlight'),
    prioritySupport: bool('prioritySupport'),
    analyticsLevel: lvl === 'none' || lvl === 'basic' || lvl === 'advanced' ? lvl : base.analyticsLevel,
  };
}

/** Avantages personnalisés saisis par l'admin (affichés dans l'e-mail). */
export function sanitizeCustomPerks(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((s): s is string => typeof s === 'string')
    .map((s) => s.trim())
    .filter((s) => s && s.length <= 120)
    .slice(0, 6);
}

/** Une formule est active si le pro a un tier payant ET un statut actif
 *  (abonnement Stripe/PayPal, essai offert ou formule offerte). */
export function hasActivePlan(vendor: any): boolean {
  const tier = vendor?.subscriptionTier || 'free';
  const status = vendor?.subscriptionStatus || 'inactive';
  return tier !== 'free' && status === 'active';
}

export function getStripeSubscriptionPeriod(sub: Stripe.Subscription): {
  periodStart: string | null;
  periodEnd: string | null;
  cancelAt: string | null;
} {
  const periodStartUnix = (sub as any).current_period_start as number | undefined;
  const periodEndUnix = (sub as any).current_period_end as number | undefined;
  const cancelAtUnix = (sub as any).cancel_at as number | undefined;
  return {
    periodStart: periodStartUnix ? new Date(periodStartUnix * 1000).toISOString() : null,
    periodEnd: periodEndUnix ? new Date(periodEndUnix * 1000).toISOString() : null,
    cancelAt: cancelAtUnix ? new Date(cancelAtUnix * 1000).toISOString() : null,
  };
}
