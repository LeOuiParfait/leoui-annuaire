import { ValidationError } from '@/lib/market/errors';

export interface RankableVendor {
  id: string;
  name: string;
  category: string;
  location: string;
  tier: string;
  rating: number;
  score: number;
  scoreAdjustment: number;
  status: string;
  imageUrl: string;
  adminRanks: Record<string, number>;
}

const KEY_RE = /^[a-z0-9-]+__[a-z0-9-]+$/;
export const MAX_RANKED = 200;

export class RankingError extends ValidationError {}

export function assertScopeKey(key: unknown): string {
  if (typeof key !== 'string' || !KEY_RE.test(key)) throw new RankingError('Liste de classement invalide');
  return key;
}

export function assertOrder(ids: unknown): string[] {
  if (!Array.isArray(ids) || ids.some((i) => typeof i !== 'string' || !i)) throw new RankingError('Ordre invalide');
  if (new Set(ids).size !== ids.length) throw new RankingError('Un prestataire apparaît deux fois');
  if (ids.length === 0 || ids.length > MAX_RANKED) throw new RankingError(`Classez entre 1 et ${MAX_RANKED} prestataires`);
  return ids as string[];
}
