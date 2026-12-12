import type { RankableVendor } from '../domain/ranking';

export interface RankingRepository {
  listVendors(): Promise<RankableVendor[]>;
  /** Pose le rang 1..n pour la liste `key`, dans l'ordre fourni. */
  setRanks(key: string, orderedIds: string[]): Promise<void>;
  /** Retire le classement manuel de la liste `key` pour tous les prestataires. */
  clearRanks(key: string): Promise<void>;
}
