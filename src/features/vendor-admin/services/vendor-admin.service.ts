import type { VendorDetail } from '../domain/types';
import { VendorProfileError, sanitizeVendorPatch } from '../domain/vendor-profile';
import type { VendorAdminRepository } from '../repositories/vendor-admin.repository.interface';

export class VendorAdminService {
  constructor(private readonly deps: { repo: VendorAdminRepository; now?: () => string }) {}

  private now() {
    return (this.deps.now ?? (() => new Date().toISOString()))();
  }

  async getDetail(id: string): Promise<VendorDetail> {
    const vendor = await this.deps.repo.getVendor(id);
    if (!vendor) throw new VendorProfileError('Prestataire introuvable');
    const [stats, account, recentReviews] = await Promise.all([
      this.deps.repo.getStats(id),
      this.deps.repo.getAccount(vendor.uid),
      this.deps.repo.listRecentReviews(id, 5),
    ]);
    return { vendor, stats, account, recentReviews };
  }

  async updateProfile(id: string, body: unknown) {
    if (!(await this.deps.repo.getVendor(id))) throw new VendorProfileError('Prestataire introuvable');
    const patch = sanitizeVendorPatch(body);
    await this.deps.repo.updateVendor(id, { ...patch, updatedAt: this.now() });
    return { updated: Object.keys(patch) };
  }
}
