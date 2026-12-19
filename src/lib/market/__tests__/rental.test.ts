import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { computeRentalPrice, rangesOverlap, validateRentalTerms, checkRentalWindow, rentalDays } from '../rental';
import { createRentalService, type RentalStore } from '../rental-service';
import type { MarketRentalRequest } from '../rental';
import type { MarketListing } from '../types';

const terms = { price_per_day: 40, price_per_weekend: 90, price_per_week: 200, deposit: 100, min_days: 1, max_days: 14 };

const listing = (over: Partial<MarketListing> = {}): MarketListing => ({
  id: 'l1', seller_id: 'owner', title: 'Arche', slug: 'arche-x', description: 'd', category: 'decoration', price: 40,
  mode: 'both', rental: terms, quantity: 1, quantity_reserved: 0, condition: 'bon_etat', images: ['i.jpg'],
  location: { city: 'Lyon' }, delivery: { shipping: false, pickup: true }, status: 'active', views_count: 0, favorites_count: 0,
  created_at: '', updated_at: '', ...over,
}) as MarketListing;

const make = (l: MarketListing | null = listing()) => {
  const rows = new Map<string, MarketRentalRequest>();
  const events: string[] = [];
  let n = 0;
  const store: RentalStore = {
    create: async (d) => { const r = { ...d, id: `r${++n}` }; rows.set(r.id, r); return r; },
    getById: async (id) => rows.get(id) ?? null,
    listByOwner: async (o) => [...rows.values()].filter((r) => r.owner_id === o),
    listByRenter: async (o) => [...rows.values()].filter((r) => r.renter_id === o),
    listByListing: async (id, st) => [...rows.values()].filter((r) => r.listing_id === id && st.includes(r.status)),
    update: async (id, p) => { rows.set(id, { ...rows.get(id)!, ...p }); },
  };
  const svc = createRentalService({
    store, getListing: async () => l,
    notifier: { requested: async () => { events.push('requested'); }, decided: async (r) => { events.push(`decided:${r.status}`); } },
    now: () => new Date('2026-06-01T10:00:00Z'),
  });
  return { svc, rows, events };
};
const req = (over = {}) => ({ listing_id: 'l1', start_date: '2026-06-10', end_date: '2026-06-13', message: 'Bonjour, pour notre mariage', ...over });

describe('Tarification location', () => {
  test('1. tarif jour ; semaine et week-end appliqués s’ils sont plus avantageux', () => {
    assert.equal(computeRentalPrice(terms, '2026-06-10', '2026-06-12')!.price, 80); // mer→ven : 2 j
    assert.equal(computeRentalPrice(terms, '2026-06-12', '2026-06-14')!.price, 80); // ven→dim : 80 < 90 (forfait)
    assert.equal(computeRentalPrice(terms, '2026-06-12', '2026-06-15')!.price, 90); // ven→lun : 120 → forfait 90
    assert.equal(computeRentalPrice(terms, '2026-06-01', '2026-06-08')!.price, 200); // 7 j → forfait semaine
    assert.equal(computeRentalPrice(terms, '2026-06-01', '2026-06-10')!.price, 200 + 2 * 40);
  });

  test('2. durée, fenêtre et chevauchement', () => {
    assert.equal(rentalDays('2026-06-10', '2026-06-10'), 1);
    assert.equal(rentalDays('2026-06-10', '2026-06-09'), null);
    assert.match(checkRentalWindow(terms, '2026-06-10', '2026-06-30', '2026-06-01')!, /maximale/);
    assert.match(checkRentalWindow(terms, '2026-05-01', '2026-05-03', '2026-06-01')!, /passée/);
    assert.equal(rangesOverlap('2026-06-10', '2026-06-13', '2026-06-13', '2026-06-15'), false); // jour de retour libre
    assert.equal(rangesOverlap('2026-06-10', '2026-06-13', '2026-06-12', '2026-06-15'), true);
  });

  test('3. conditions invalides refusées', () => {
    assert.throws(() => validateRentalTerms({ price_per_day: 0 }), /invalides/);
    assert.throws(() => validateRentalTerms({ price_per_day: 20, min_days: 5, max_days: 2 }), /invalides/);
    const ok = validateRentalTerms({ price_per_day: '25,5', deposit: '50', min_days: 2, price_per_week: '' });
    assert.deepEqual(ok, { price_per_day: 25.5, deposit: 50, min_days: 2 });
  });
});

describe('RentalService', () => {
  test('4. une demande valide calcule le prix côté serveur et prévient le propriétaire', async () => {
    const { svc, events } = make();
    const r = await svc.request('renter', 'Sophie', req());
    assert.equal(r.status, 'requested');
    assert.equal(r.rental_price, 120);
    assert.equal(r.deposit, 100);
    assert.deepEqual(events, ['requested']);
  });

  test('5. refus : propre article, annonce à la vente seule, message vide, durée hors limites', async () => {
    await assert.rejects(() => make().svc.request('owner', 'X', req()), /propre article/);
    await assert.rejects(() => make(listing({ mode: 'sale', rental: null })).svc.request('renter', 'S', req()), /pas proposé à la location/);
    await assert.rejects(() => make().svc.request('renter', 'S', req({ message: '' })), /quelques mots/);
    await assert.rejects(() => make().svc.request('renter', 'S', req({ end_date: '2026-07-30' })), /maximale/);
  });

  test('6. accepter bloque les dates ; une autre demande chevauchante est refusée', async () => {
    const { svc, events } = make();
    const a = await svc.request('renter', 'Sophie', req());
    const b = await svc.request('renter2', 'Lucas', req({ start_date: '2026-06-12', end_date: '2026-06-14' }));
    await svc.accept('owner', a.id);
    assert.deepEqual(await svc.blockedRanges('l1'), [{ start_date: '2026-06-10', end_date: '2026-06-13' }]);
    await assert.rejects(() => svc.accept('owner', b.id), /plus disponibles/);
    await assert.rejects(() => svc.request('renter3', 'Zoé', req({ start_date: '2026-06-11', end_date: '2026-06-12' })), /plus disponibles/);
    assert.ok(events.includes('decided:accepted'));
  });

  test('7. seul le propriétaire décide ; le locataire peut annuler ; clôture après le début', async () => {
    const { svc } = make();
    const r = await svc.request('renter', 'Sophie', req());
    await assert.rejects(() => svc.accept('intrus', r.id), /ne concerne pas/);
    await assert.rejects(() => svc.cancel('intrus', r.id), /ne vous appartient pas/);
    await svc.accept('owner', r.id);
    await assert.rejects(() => svc.complete('owner', r.id), /pas encore commencé/);
    const c = await svc.cancel('renter', r.id);
    assert.equal(c.status, 'cancelled');
    assert.deepEqual(await svc.blockedRanges('l1'), []);
  });

  test('8. refuser une demande conserve le motif', async () => {
    const { svc } = make();
    const r = await svc.request('renter', 'Sophie', req());
    const d = await svc.decline('owner', r.id, ' Déjà prêtée ');
    assert.equal(d.status, 'declined');
    assert.equal(d.decline_reason, 'Déjà prêtée');
    await assert.rejects(() => svc.decline('owner', r.id), /déjà été traitée/);
  });
});
