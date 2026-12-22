import { adminAuth, adminDb } from '@/lib/firebase-admin';
import type { VendorBillingRecord, BillingProvider } from '../domain/billing-rules';
import type { BillingEvent, VendorSubscriptionPatch } from '../domain/types';
import type { BillingRepository } from './billing.repository.interface';

const VENDORS = 'vendors';
const EVENTS = 'subscription_events';
const PAID = ['starter', 'pro', 'elite'];
const FIELDS = [
  'name', 'email', 'uid', 'category', 'subscriptionTier', 'subscriptionStatus', 'subscriptionProvider',
  'subscriptionCurrentPeriodEnd', 'subscriptionCancelAtPeriodEnd', 'stripeSubscriptionId',
  'stripeCustomerId', 'paypalSubscriptionId', 'subscriptionTrialReminderSent',
];

const iso = (v: unknown): string | null => {
  if (!v) return null;
  if (typeof v === 'string') return v;
  const d = (v as { toDate?: () => Date }).toDate?.() ?? new Date(v as number);
  return isNaN(d.getTime()) ? null : d.toISOString();
};

function toRecord(d: FirebaseFirestore.DocumentSnapshot): VendorBillingRecord {
  const x = (d.data() ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof x[k] === 'string' ? (x[k] as string) : '');
  return {
    id: d.id,
    uid: str('uid') || d.id,
    name: str('name'),
    email: str('email'),
    category: str('category'),
    tier: (str('subscriptionTier') || 'free') as VendorBillingRecord['tier'],
    status: str('subscriptionStatus'),
    provider: (str('subscriptionProvider') || null) as BillingProvider | null,
    periodEnd: iso(x.subscriptionCurrentPeriodEnd),
    cancelAtPeriodEnd: Boolean(x.subscriptionCancelAtPeriodEnd),
    stripeSubscriptionId: str('stripeSubscriptionId') || null,
    stripeCustomerId: str('stripeCustomerId') || null,
    paypalSubscriptionId: str('paypalSubscriptionId') || null,
    trialReminderSent: Boolean(x.subscriptionTrialReminderSent),
  };
}

export class AdminBillingRepository implements BillingRepository {
  /** Complète l'e-mail depuis Firebase Auth quand la fiche vendors n'en a pas (fiches anciennes). */
  private async ensureEmail(v: VendorBillingRecord): Promise<VendorBillingRecord> {
    if (v.email || !v.uid) return v;
    try {
      const u = await adminAuth.getUser(v.uid);
      return u.email ? { ...v, email: u.email } : v;
    } catch {
      return v;
    }
  }

  private ensureEmails(list: VendorBillingRecord[]) {
    return Promise.all(list.map((v) => this.ensureEmail(v)));
  }

  async listSubscribers(): Promise<VendorBillingRecord[]> {
    const [paid, pastDue] = await Promise.all([
      adminDb.collection(VENDORS).where('subscriptionTier', 'in', PAID).select(...FIELDS).limit(500).get(),
      adminDb.collection(VENDORS).where('subscriptionStatus', '==', 'past_due').select(...FIELDS).limit(200).get(),
    ]);
    const map = new Map<string, VendorBillingRecord>();
    [...paid.docs, ...pastDue.docs].forEach((d) => map.set(d.id, toRecord(d)));
    return this.ensureEmails([...map.values()]);
  }

  async searchVendors(query: string, limit: number) {
    const q = query.trim().toLowerCase();
    const snap = await adminDb.collection(VENDORS).select(...FIELDS).limit(1000).get();
    return snap.docs
      .map(toRecord)
      .filter((v) => !q || v.name.toLowerCase().includes(q) || v.email.toLowerCase().includes(q))
      .slice(0, limit);
  }

  async getVendor(id: string) {
    const snap = await adminDb.collection(VENDORS).doc(id).get();
    return snap.exists ? this.ensureEmail(toRecord(snap)) : null;
  }

  async listGrantsEndingBefore(beforeIso: string) {
    const snap = await adminDb.collection(VENDORS)
      .where('subscriptionProvider', 'in', ['admin_trial', 'admin_gift'])
      .select(...FIELDS)
      .limit(500)
      .get();
    return this.ensureEmails(snap.docs.map(toRecord).filter((v) => v.periodEnd && v.periodEnd <= beforeIso));
  }

  async listEvents(vendorId: string, limit = 30): Promise<BillingEvent[]> {
    const snap = await adminDb.collection(EVENTS).where('vendor_id', '==', vendorId).limit(200).get();
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<BillingEvent, 'id'>), id: d.id }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, limit);
  }

  async updateVendorSubscription(id: string, patch: VendorSubscriptionPatch) {
    await adminDb.collection(VENDORS).doc(id).set({ ...patch }, { merge: true });
  }

  async addEvent(event: Omit<BillingEvent, 'id'>) {
    await adminDb.collection(EVENTS).add(event);
  }
}
