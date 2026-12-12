import type { VendorAccount, VendorRecord, VendorReviewSummary, VendorStats } from '../domain/types';
import type { VendorProfile } from '../domain/vendor-profile';

export interface VendorAdminReader {
  getVendor(id: string): Promise<VendorRecord | null>;
  getStats(vendorId: string): Promise<VendorStats>;
  getAccount(uid: string): Promise<VendorAccount | null>;
  listRecentReviews(vendorId: string, limit: number): Promise<VendorReviewSummary[]>;
}

export interface VendorAdminWriter {
  updateVendor(id: string, patch: Partial<VendorProfile> & { updatedAt: string }): Promise<void>;
}

export type VendorAdminRepository = VendorAdminReader & VendorAdminWriter;
