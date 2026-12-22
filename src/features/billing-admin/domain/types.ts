import type { PaidTier } from './billing-rules';

export const EVENT_TYPES = ['trial_granted', 'period_extended', 'trial_ending_reminder', 'trial_expired', 'gift_granted', 'gift_revoked', 'gift_ending_reminder', 'gift_expired'] as const;
export type BillingEventType = (typeof EVENT_TYPES)[number];

/** Journal d'audit : `subscription_events/{id}` (snake_case, voir FIRESTORE_SCHEMA.md §11). */
export interface BillingEvent {
  id: string;
  vendor_id: string;
  type: BillingEventType;
  actor_id: string | null;
  tier: PaidTier | null;
  days: number | null;
  previous_end: string | null;
  new_end: string | null;
  extra_charge: number;
  note: string | null;
  created_at: string;
}

export interface VendorSubscriptionPatch {
  subscriptionTier?: string;
  subscriptionStatus?: string;
  subscriptionProvider?: string | null;
  subscriptionCurrentPeriodStart?: string | null;
  subscriptionCurrentPeriodEnd?: string | null;
  subscriptionTrialEnd?: string | null;
  subscriptionEntitlements?: unknown;
  subscriptionCustomPerks?: string[];
  subscriptionTrialReminderSent?: boolean;
  subscriptionGraceUntil?: string | null;
  updatedAt: string;
}
