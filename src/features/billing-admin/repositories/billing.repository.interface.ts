import type { VendorBillingRecord } from '../domain/billing-rules';
import type { BillingEvent, VendorSubscriptionPatch } from '../domain/types';

export interface BillingReader {
  /** Prestataires avec une offre payante ou un impayé (bornés). */
  listSubscribers(): Promise<VendorBillingRecord[]>;
  /** Recherche bornée (nom, e-mail) pour choisir un prestataire à qui accorder un essai. */
  searchVendors(query: string, limit: number): Promise<VendorBillingRecord[]>;
  getVendor(id: string): Promise<VendorBillingRecord | null>;
  listEvents(vendorId: string, limit?: number): Promise<BillingEvent[]>;
  /** Essais et formules offertes dont l'échéance est antérieure à `beforeIso`. */
  listGrantsEndingBefore(beforeIso: string): Promise<VendorBillingRecord[]>;
}

export interface BillingWriter {
  updateVendorSubscription(id: string, patch: VendorSubscriptionPatch): Promise<void>;
  addEvent(event: Omit<BillingEvent, 'id'>): Promise<void>;
}

export type BillingRepository = BillingReader & BillingWriter;

/** Passerelle de paiement (Stripe) : décale la prochaine facturation. */
export interface PaymentGateway {
  /** Fin de période courante côté Stripe (source de vérité). */
  getPeriodEnd(subscriptionId: string): Promise<string | null>;
  shiftNextBilling(input: {
    subscriptionId: string;
    customerId: string | null;
    newEndIso: string;
    extraChargeEur: number;
    description: string;
  }): Promise<{ periodEnd: string; chargeApplied: boolean }>;
}

export interface BillingMailer {
  trialGranted(to: VendorContact, p: { planName: string; days: number; endsAt: string; perks?: string[] }): Promise<void>;
  trialEndingSoon(to: VendorContact, p: { planName: string; endsAt: string }): Promise<void>;
  trialExpired(to: VendorContact, p: { planName: string }): Promise<void>;
  giftGranted(to: VendorContact, p: { planName: string; endsAt: string | null; perks?: string[] }): Promise<void>;
  giftEndingSoon(to: VendorContact, p: { planName: string; endsAt: string }): Promise<void>;
  giftExpired(to: VendorContact, p: { planName: string }): Promise<void>;
  periodExtended(to: VendorContact, p: { planName: string; days: number; newEnd: string; extraCharge: number; nextInvoice: number }): Promise<void>;
}

export interface VendorContact {
  email: string;
  name: string;
}
