// Persistance des demandes de location (Admin SDK). Collection fermée aux clients : tout passe par l'API.
import type { Firestore } from 'firebase-admin/firestore';
import type { MarketRentalRequest, RentalStatus } from './rental';
import type { RentalStore } from './rental-service';
import { stripUndefined } from './utils';

export const MARKET_RENTALS = 'market_rentals';

const toRental = (d: { id: string; data: () => Record<string, any> }): MarketRentalRequest => ({ ...d.data(), id: d.id }) as MarketRentalRequest;
const recent = (a: MarketRentalRequest, b: MarketRentalRequest) => (b.created_at || '').localeCompare(a.created_at || '');

export function createFirestoreRentalStore(db: Firestore): RentalStore {
  const col = () => db.collection(MARKET_RENTALS);
  return {
    async create(data) {
      const ref = await col().add(stripUndefined(data) as any);
      return { ...data, id: ref.id };
    },
    async getById(id) {
      const snap = await col().doc(id).get();
      return snap.exists ? toRental(snap as any) : null;
    },
    async listByOwner(ownerId) {
      return (await col().where('owner_id', '==', ownerId).get()).docs.map((d) => toRental(d as any)).sort(recent);
    },
    async listByRenter(renterId) {
      return (await col().where('renter_id', '==', renterId).get()).docs.map((d) => toRental(d as any)).sort(recent);
    },
    async listByListing(listingId, statuses: RentalStatus[]) {
      const snap = await col().where('listing_id', '==', listingId).get();
      return snap.docs.map((d) => toRental(d as any)).filter((r) => statuses.includes(r.status));
    },
    async update(id, patch) {
      await col().doc(id).update(stripUndefined(patch) as any);
    },
  };
}
