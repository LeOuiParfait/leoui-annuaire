import type { VendorAccount, VendorRecord, VendorReviewSummary, VendorStats } from '../domain/types';
import type { VendorProfile } from '../domain/vendor-profile';
import type { VendorAdminRepository } from './vendor-admin.repository.interface';

export class InMemoryVendorRepository implements VendorAdminRepository {
  vendors = new Map<string, VendorRecord>();
  async getVendor(id: string) { return this.vendors.get(id) ?? null; }
  async getStats(): Promise<VendorStats> {
    return { conversations: 3, couples: 2, reviews: 1, reviewsPublished: 1, averageRating: 5, contracts: 2, contractsSigned: 1, plannedEvents: 0 };
  }
  async getAccount(uid: string): Promise<VendorAccount | null> {
    return { uid, email: 'v@x.fr', phone: '+33612345678', emailVerified: true, disabled: false, createdAt: null, lastSignInAt: null };
  }
  async listRecentReviews(): Promise<VendorReviewSummary[]> { return []; }
  async updateVendor(id: string, patch: Partial<VendorProfile> & { updatedAt: string }) {
    const v = this.vendors.get(id);
    if (v) Object.assign(v, patch);
  }
}
