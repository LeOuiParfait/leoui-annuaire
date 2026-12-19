import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebase-admin';
import { computeVendorScore } from '@/lib/subscription-plans';
import type { RankableVendor } from '../domain/ranking';
import type { RankingRepository } from './ranking.repository.interface';

const FIELDS = ['name', 'category', 'location', 'subscriptionTier', 'rating', 'reviewCount', 'weddingsCompleted', 'status', 'images', 'adminRanks', 'scoreAdjustment'];

export class AdminRankingRepository implements RankingRepository {
  async listVendors(): Promise<RankableVendor[]> {
    const snap = await adminDb.collection('vendors').select(...FIELDS).limit(500).get();
    return snap.docs
      .map((d) => d.data() as Record<string, any>)
      .map((x, i) => ({ x, id: snap.docs[i].id }))
      .filter(({ x }) => x.name)
      .map(({ x, id }) => ({
        id, name: String(x.name), category: String(x.category || ''), location: String(x.location || ''),
        tier: String(x.subscriptionTier || 'free'), rating: Number(x.rating || 0), score: computeVendorScore(x), scoreAdjustment: Number(x.scoreAdjustment) || 0,
        status: x.status === 'inactive' ? 'inactive' : 'active',
        imageUrl: (Array.isArray(x.images) && x.images[0]) || '',
        adminRanks: x.adminRanks && typeof x.adminRanks === 'object' ? x.adminRanks : {},
      }));
  }

  async setRanks(key: string, orderedIds: string[]) {
    const batch = adminDb.batch();
    orderedIds.forEach((id, i) => batch.set(adminDb.collection('vendors').doc(id), { adminRanks: { [key]: i + 1 } }, { merge: true }));
    await batch.commit();
  }

  async clearRanks(key: string) {
    const snap = await adminDb.collection('vendors').select('adminRanks').limit(500).get();
    const batch = adminDb.batch();
    let n = 0;
    snap.docs.forEach((d) => {
      if (d.get('adminRanks')?.[key] !== undefined) { batch.update(d.ref, { [`adminRanks.${key}`]: FieldValue.delete() }); n++; }
    });
    if (n) await batch.commit();
  }
}
