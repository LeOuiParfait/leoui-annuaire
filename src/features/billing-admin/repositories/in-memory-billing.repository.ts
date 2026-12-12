import type { VendorBillingRecord } from '../domain/billing-rules';
import type { BillingEvent, VendorSubscriptionPatch } from '../domain/types';
import type { BillingRepository } from './billing.repository.interface';

export class InMemoryBillingRepository implements BillingRepository {
  vendors = new Map<string, VendorBillingRecord>();
  events: BillingEvent[] = [];

  async listSubscribers() {
    return [...this.vendors.values()].filter((v) => v.tier !== 'free' || v.status === 'past_due');
  }
  async searchVendors(query: string, limit: number) {
    const q = query.trim().toLowerCase();
    return [...this.vendors.values()].filter((v) => !q || v.name.toLowerCase().includes(q)).slice(0, limit);
  }
  async getVendor(id: string) {
    return this.vendors.get(id) ?? null;
  }
  async listGrantsEndingBefore(beforeIso: string) {
    return [...this.vendors.values()].filter((v) => (v.provider === 'admin_trial' || v.provider === 'admin_gift') && v.periodEnd && v.periodEnd <= beforeIso);
  }
  async listEvents(vendorId: string) {
    return this.events.filter((e) => e.vendor_id === vendorId);
  }
  async updateVendorSubscription(id: string, patch: VendorSubscriptionPatch) {
    const v = this.vendors.get(id);
    if (!v) return;
    if (patch.subscriptionTier !== undefined) v.tier = patch.subscriptionTier as VendorBillingRecord['tier'];
    if (patch.subscriptionStatus !== undefined) v.status = patch.subscriptionStatus;
    if (patch.subscriptionProvider !== undefined) v.provider = patch.subscriptionProvider as VendorBillingRecord['provider'];
    if (patch.subscriptionCurrentPeriodEnd !== undefined) v.periodEnd = patch.subscriptionCurrentPeriodEnd;
    if (patch.subscriptionTrialReminderSent !== undefined) v.trialReminderSent = patch.subscriptionTrialReminderSent;
  }
  async addEvent(event: Omit<BillingEvent, 'id'>) {
    this.events.push({ ...event, id: `e${this.events.length + 1}` });
  }
}
