import { VendorAdminService } from './services/vendor-admin.service';
import { AdminVendorRepository } from './repositories/admin-vendor.repository';

let service: VendorAdminService | null = null;
export function getVendorAdminService(): VendorAdminService {
  return (service ??= new VendorAdminService({ repo: new AdminVendorRepository() }));
}

import { AdminRankingRepository } from './repositories/admin-ranking.repository';
import { RankingService } from './services/ranking.service';

let ranking: RankingService | null = null;
export function getRankingService(): RankingService {
  return (ranking ??= new RankingService(new AdminRankingRepository()));
}

import { AdminVendorErasureRepository } from './repositories/admin-vendor-erasure.repository';
import { PaymentSubscriptionCanceller } from './repositories/payment-subscription.canceller';
import { VendorErasureService } from './services/vendor-erasure.service';

let erasure: VendorErasureService | null = null;
export function getVendorErasureService(): VendorErasureService {
  return (erasure ??= new VendorErasureService({ repo: new AdminVendorErasureRepository(), canceller: new PaymentSubscriptionCanceller() }));
}
