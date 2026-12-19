import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { VendorAdminService } from './vendor-admin.service';
import { InMemoryVendorRepository } from '../repositories/in-memory-vendor.repository';
import { VendorProfileError, sanitizeVendorPatch } from '../domain/vendor-profile';
import type { VendorRecord } from '../domain/types';

const base = (): VendorRecord => ({
  id: 'v1', uid: 'v1', name: 'Studio Lumière', tagline: '', category: 'Photo mariage', location: 'Lyon', description: '',
  experience: '', weddingsCompleted: 12, startingPrice: '', responseTime: '24h', website: '', instagram: '', linkedin: '',
  email: 'v@x.fr', phone: '', status: 'active', tags: [], images: [], videos: [], faqs: [], team: [], packages: [], reportages: [],
  rating: 4.8, createdAt: null, updatedAt: null,
  scoreAdjustment: 0, subscriptionTier: 'pro', reviewCount: 3,
});

const make = () => {
  const repo = new InMemoryVendorRepository();
  repo.vendors.set('v1', base());
  return { repo, svc: new VendorAdminService({ repo, now: () => '2026-12-10T10:00:00.000Z' }) };
};

describe('sanitizeVendorPatch', () => {
  test('1. ne laisse passer que les champs autorisés et nettoie les textes', () => {
    const p = sanitizeVendorPatch({ name: '  Nouveau nom ', uid: 'hack', subscriptionTier: 'elite', tags: ['a', ''] });
    assert.deepEqual(p, { name: 'Nouveau nom', tags: ['a'] });
  });
  test('2. refuse catégorie inconnue, statut invalide, e-mail invalide et URL non http', () => {
    assert.throws(() => sanitizeVendorPatch({ category: 'Inconnue' }), /Catégorie/);
    assert.throws(() => sanitizeVendorPatch({ status: 'banni' }), /Statut/);
    assert.throws(() => sanitizeVendorPatch({ email: 'pas-un-mail' }), /E-mail/);
    assert.throws(() => sanitizeVendorPatch({ images: ['javascript:alert(1)'] }), /http/);
  });
  test('3. accepte une ancienne catégorie déjà en base', () => {
    assert.deepEqual(sanitizeVendorPatch({ category: 'Photographes' }), { category: 'Photographes' });
  });
  test('4. nettoie formules, FAQ, équipe et reportages', () => {
    const p = sanitizeVendorPatch({
      packages: [{ name: 'Or', price: '1200 €', items: ['Album', ''], popular: 1 }, { name: '' }],
      faqs: [{ q: 'Délai ?', a: '4 semaines' }, { q: '', a: 'x' }],
    });
    assert.deepEqual(p.packages, [{ name: 'Or', price: '1200 €', items: ['Album'], popular: true }]);
    assert.equal(p.faqs?.length, 1);
  });
  test('5. refuse un patch vide ou un nom vide', () => {
    assert.throws(() => sanitizeVendorPatch({}), VendorProfileError);
    assert.throws(() => sanitizeVendorPatch({ name: ' ' }), /nom/);
  });
});

describe('VendorAdminService', () => {
  test('6. détail : fiche, stats et compte', async () => {
    const { svc } = make();
    const d = await svc.getDetail('v1');
    assert.equal(d.vendor.name, 'Studio Lumière');
    assert.equal(d.stats.couples, 2);
    assert.equal(d.account?.emailVerified, true);
  });
  test('7. mise à jour : applique le patch et horodate', async () => {
    const { svc, repo } = make();
    const r = await svc.updateProfile('v1', { location: 'Paris', weddingsCompleted: '20' });
    assert.deepEqual(r.updated.sort(), ['location', 'weddingsCompleted']);
    const v = repo.vendors.get('v1')!;
    assert.equal(v.location, 'Paris');
    assert.equal(v.weddingsCompleted, 20);
    assert.equal(v.updatedAt, '2026-12-10T10:00:00.000Z');
  });
  test('8. prestataire introuvable', async () => {
    const { svc } = make();
    await assert.rejects(() => svc.updateProfile('nope', { name: 'x' }), /introuvable/);
  });
});
