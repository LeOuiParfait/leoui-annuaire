// Demandes de location LeOui Market - SRP : orchestre règles et transitions.
// DIP : store, annonces et notifications arrivent par injection → testable sans Firestore.
//
// Parcours : demande (dates + message) → le propriétaire accepte ou refuse → remise/retour convenus en messagerie
// → le propriétaire clôture la location au retour de l'article.
// Les dates d'une location acceptée sont bloquées. Paiement et caution : étape ultérieure (non gérée ici).

import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from './errors';
import {
  checkRentalWindow, computeRentalPrice, listingAllowsRent, rangesOverlap,
  type MarketRentalRequest, type RentalStatus,
} from './rental';
import type { MarketListing } from './types';

export interface RentalStore {
  create(data: Omit<MarketRentalRequest, 'id'>): Promise<MarketRentalRequest>;
  getById(id: string): Promise<MarketRentalRequest | null>;
  listByOwner(ownerId: string): Promise<MarketRentalRequest[]>;
  listByRenter(renterId: string): Promise<MarketRentalRequest[]>;
  listByListing(listingId: string, statuses: RentalStatus[]): Promise<MarketRentalRequest[]>;
  update(id: string, patch: Partial<MarketRentalRequest>): Promise<void>;
}

export interface RentalNotifier {
  requested(r: MarketRentalRequest): Promise<void>;
  decided(r: MarketRentalRequest): Promise<void>;
}

export interface RentalDeps {
  store: RentalStore;
  getListing: (id: string) => Promise<MarketListing | null>;
  notifier: RentalNotifier;
  now?: () => Date;
}

const todayOf = (d: Date) => d.toISOString().slice(0, 10);

export function createRentalService(deps: RentalDeps) {
  const { store, getListing, notifier } = deps;
  const now = () => (deps.now ?? (() => new Date()))();

  const assertFree = async (listingId: string, start: string, end: string, ignoreId?: string) => {
    const accepted = await store.listByListing(listingId, ['accepted']);
    if (accepted.some((r) => r.id !== ignoreId && rangesOverlap(start, end, r.start_date, r.end_date))) {
      throw new ConflictError('Ces dates ne sont plus disponibles.');
    }
  };

  const mustOwn = async (ownerId: string, id: string, allowed: RentalStatus[]): Promise<MarketRentalRequest> => {
    const r = await store.getById(id);
    if (!r) throw new NotFoundError('Demande introuvable');
    if (r.owner_id !== ownerId) throw new ForbiddenError('Cette demande ne concerne pas votre annonce');
    if (!allowed.includes(r.status)) throw new ConflictError('Cette demande a déjà été traitée.');
    return r;
  };

  const transition = async (r: MarketRentalRequest, status: RentalStatus, decline_reason?: string): Promise<MarketRentalRequest> => {
    const patch: Partial<MarketRentalRequest> = { status, updated_at: now().toISOString(), ...(decline_reason ? { decline_reason } : {}) };
    await store.update(r.id, patch);
    const next = { ...r, ...patch };
    if (status === 'accepted' || status === 'declined') await notifier.decided(next).catch(() => {});
    return next;
  };

  return {
    /** Périodes déjà réservées (pour l'affichage du calendrier côté locataire). */
    async blockedRanges(listingId: string): Promise<{ start_date: string; end_date: string }[]> {
      const accepted = await store.listByListing(listingId, ['accepted']);
      const today = todayOf(now());
      return accepted.filter((r) => r.end_date >= today).map((r) => ({ start_date: r.start_date, end_date: r.end_date }));
    },

    async request(renterId: string, renterName: string, input: { listing_id: unknown; start_date: unknown; end_date: unknown; message: unknown }): Promise<MarketRentalRequest> {
      const listing = typeof input.listing_id === 'string' ? await getListing(input.listing_id) : null;
      if (!listing || listing.status !== 'active') throw new NotFoundError('Annonce introuvable');
      if (!listingAllowsRent(listing) || !listing.rental) throw new ConflictError('Cet article n’est pas proposé à la location.');
      if (listing.seller_id === renterId) throw new ForbiddenError('Vous ne pouvez pas louer votre propre article.');

      const start = String(input.start_date ?? '');
      const end = String(input.end_date ?? '');
      const message = typeof input.message === 'string' ? input.message.trim().slice(0, 1000) : '';
      if (message.length < 5) throw new ValidationError('Présentez-vous en quelques mots au propriétaire.', { message: 'Message requis' });

      const windowError = checkRentalWindow(listing.rental, start, end, todayOf(now()));
      if (windowError) throw new ValidationError(windowError, { dates: windowError });
      await assertFree(listing.id, start, end);

      const priced = computeRentalPrice(listing.rental, start, end)!;
      const iso = now().toISOString();
      return store.create({
        listing_id: listing.id,
        listing_snapshot: { title: listing.title, image: listing.images?.[0] ?? '', slug: listing.slug, city: listing.location?.city ?? '' },
        owner_id: listing.seller_id,
        renter_id: renterId,
        renter_name: renterName,
        start_date: start,
        end_date: end,
        days: priced.days,
        rental_price: priced.price,
        deposit: listing.rental.deposit,
        message,
        status: 'requested',
        created_at: iso,
        updated_at: iso,
      }).then(async (r) => {
        await notifier.requested(r).catch(() => {});
        return r;
      });
    },

    listMine: async (uid: string) => ({
      received: await store.listByOwner(uid),
      sent: await store.listByRenter(uid),
    }),

    async accept(ownerId: string, id: string): Promise<MarketRentalRequest> {
      const r = await mustOwn(ownerId, id, ['requested']);
      await assertFree(r.listing_id, r.start_date, r.end_date, r.id);
      return transition(r, 'accepted');
    },

    async decline(ownerId: string, id: string, reason?: unknown): Promise<MarketRentalRequest> {
      const r = await mustOwn(ownerId, id, ['requested']);
      return transition(r, 'declined', typeof reason === 'string' ? reason.trim().slice(0, 500) : undefined);
    },

    /** Le locataire annule sa demande (ou sa location à venir). */
    async cancel(renterId: string, id: string): Promise<MarketRentalRequest> {
      const r = await store.getById(id);
      if (!r) throw new NotFoundError('Demande introuvable');
      if (r.renter_id !== renterId) throw new ForbiddenError('Cette demande ne vous appartient pas');
      if (!['requested', 'accepted'].includes(r.status)) throw new ConflictError('Cette demande ne peut plus être annulée.');
      return transition(r, 'cancelled');
    },

    /** Le propriétaire clôture la location une fois l'article restitué. */
    async complete(ownerId: string, id: string): Promise<MarketRentalRequest> {
      const r = await mustOwn(ownerId, id, ['accepted']);
      if (r.start_date > todayOf(now())) throw new ConflictError('La location n’a pas encore commencé.');
      return transition(r, 'completed');
    },
  };
}

export type RentalService = ReturnType<typeof createRentalService>;
