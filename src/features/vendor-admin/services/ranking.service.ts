import { RankingError, assertOrder, assertScopeKey, type RankableVendor } from '../domain/ranking';
import type { RankingRepository } from '../repositories/ranking.repository.interface';

export class RankingService {
  constructor(private readonly repo: RankingRepository) {}

  listVendors(): Promise<RankableVendor[]> {
    return this.repo.listVendors();
  }

  async saveOrder(key: unknown, ids: unknown) {
    const k = assertScopeKey(key);
    const order = assertOrder(ids);
    const known = new Set((await this.repo.listVendors()).map((v) => v.id));
    if (order.some((id) => !known.has(id))) throw new RankingError('Prestataire inconnu dans le classement');
    await this.repo.clearRanks(k);
    await this.repo.setRanks(k, order);
    return { ranked: order.length };
  }

  async reset(key: unknown) {
    await this.repo.clearRanks(assertScopeKey(key));
  }
}
