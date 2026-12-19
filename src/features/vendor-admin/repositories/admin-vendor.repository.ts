import { adminAuth, adminDb } from '@/lib/firebase-admin';
import type { VendorAccount, VendorRecord, VendorReviewSummary, VendorStats } from '../domain/types';
import type { VendorProfile } from '../domain/vendor-profile';
import type { VendorAdminRepository } from './vendor-admin.repository.interface';

const iso = (v: unknown): string | null => {
  if (!v) return null;
  if (typeof v === 'string') return v;
  const d = (v as { toDate?: () => Date }).toDate?.() ?? new Date(v as number);
  return isNaN(d.getTime()) ? null : d.toISOString();
};

const count = async (q: FirebaseFirestore.Query) => (await q.count().get()).data().count;
const byVendor = (collection: string, vendorId: string, field = 'vendor_id') =>
  adminDb.collection(collection).where(field, '==', vendorId);

function toRecord(id: string, x: Record<string, any>): VendorRecord {
  const s = (k: string) => (typeof x[k] === 'string' ? (x[k] as string) : '');
  const arr = <T,>(k: string): T[] => (Array.isArray(x[k]) ? x[k] : []);
  return {
    id,
    uid: s('uid') || id,
    name: s('name'), tagline: s('tagline'), category: s('category'), location: s('location'),
    description: s('description'), experience: s('experience'), startingPrice: s('startingPrice'),
    responseTime: s('responseTime') || '24h', website: s('website'), instagram: s('instagram'),
    linkedin: s('linkedin'), email: s('email'), phone: s('phone'),
    weddingsCompleted: Number(x.weddingsCompleted) || 0,
    status: x.status === 'inactive' ? 'inactive' : 'active',
    tags: arr<string>('tags'), images: arr<string>('images'), videos: arr<string>('videos'),
    faqs: arr('faqs'), team: arr('team'), packages: arr('packages'), reportages: arr('reportages'),
    scoreAdjustment: Number(x.scoreAdjustment) || 0,
    subscriptionTier: s('subscriptionTier') || 'free',
    reviewCount: Number(x.reviewCount) || 0,
    rating: typeof x.rating === 'number' ? x.rating : null,
    createdAt: iso(x.createdAt), updatedAt: iso(x.updatedAt),
  };
}

export class AdminVendorRepository implements VendorAdminRepository {
  async getVendor(id: string) {
    const snap = await adminDb.collection('vendors').doc(id).get();
    return snap.exists ? toRecord(snap.id, snap.data() as Record<string, any>) : null;
  }

  async getStats(vendorId: string): Promise<VendorStats> {
    const [conversations, couples, reviews, reviewsPublished, contracts, contractsSigned, plannedEvents, ratings] = await Promise.all([
      count(byVendor('conversations', vendorId)),
      count(byVendor('collaborations', vendorId).where('status', '==', 'active')),
      count(byVendor('reviews', vendorId)),
      count(byVendor('reviews', vendorId).where('status', '==', 'published')),
      count(byVendor('contracts', vendorId)),
      count(byVendor('contracts', vendorId).where('status', '==', 'signed')),
      count(byVendor('planning_events', vendorId, 'uid')),
      byVendor('reviews', vendorId).where('status', '==', 'published').select('rating').limit(500).get(),
    ]);
    const values = ratings.docs.map((d) => Number(d.get('rating'))).filter((n) => n > 0);
    const averageRating = values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 : null;
    return { conversations, couples, reviews, reviewsPublished, averageRating, contracts, contractsSigned, plannedEvents };
  }

  async getAccount(uid: string): Promise<VendorAccount | null> {
    try {
      const [u, profileSnap] = await Promise.all([
        adminAuth.getUser(uid),
        adminDb.collection('profiles').doc(uid).get(),
      ]);
      const phone = profileSnap.exists ? (profileSnap.get('phone') as string | undefined) : undefined;
      return {
        uid: u.uid, email: u.email || '', phone: phone || null, emailVerified: u.emailVerified, disabled: u.disabled,
        createdAt: iso(u.metadata.creationTime), lastSignInAt: iso(u.metadata.lastSignInTime),
      };
    } catch {
      return null;
    }
  }

  async listRecentReviews(vendorId: string, limit: number): Promise<VendorReviewSummary[]> {
    const snap = await byVendor('reviews', vendorId).limit(100).get();
    return snap.docs
      .map((d) => {
        const x = d.data();
        return {
          id: d.id, rating: Number(x.rating) || 0, comment: String(x.comment || ''),
          author: String(x.client_name || x.author || 'Couple'), status: String(x.status || ''),
          createdAt: iso(x.created_at || x.createdAt) || '', reply: String(x.vendor_reply || ''),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  async updateVendor(id: string, patch: Partial<VendorProfile> & { updatedAt: string }) {
    await adminDb.collection('vendors').doc(id).update({ ...patch });
  }
}
