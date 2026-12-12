export interface ErasureTarget {
  collection: string;
  field: string;
}

/** Collections liées à un prestataire (clé = id de fiche ET uid Auth, qui peuvent différer). */
export const ERASURE_TARGETS: readonly ErasureTarget[] = [
  { collection: 'collaborations', field: 'vendor_id' },
  { collection: 'reviews', field: 'vendor_id' },
  { collection: 'review_invitations', field: 'vendor_id' },
  { collection: 'promotions', field: 'vendor_id' },
  { collection: 'promo_usages', field: 'vendor_id' },
  { collection: 'contracts', field: 'vendor_id' },
  { collection: 'client_vendors', field: 'vendor_id' },
  { collection: 'planning_events', field: 'uid' },
  { collection: 'notifications', field: 'recipient_id' },
  { collection: 'subscriptions', field: 'userId' },
  { collection: 'subscription_events', field: 'vendor_id' },
];

export class VendorErasureError extends Error {}

export const erasureKeys = (vendor: { id: string; uid: string }): string[] =>
  Array.from(new Set([vendor.id, vendor.uid].filter(Boolean)));

export const isConfirmationValid = (vendorName: string, typed: unknown): boolean =>
  typeof typed === 'string' && typed.trim().toLowerCase() === vendorName.trim().toLowerCase() && vendorName.trim() !== '';

export interface ErasureReport {
  deleted: Record<string, number>;
  authDeleted: boolean;
  subscriptionsCancelled: string[];
}
