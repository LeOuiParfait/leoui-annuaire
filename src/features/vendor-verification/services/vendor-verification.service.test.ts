import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { VendorVerificationService } from './vendor-verification.service';
import type { VendorVerification } from '../domain/types';
import type { PrivateFileStore, VerificationNotifier, VerificationRepository } from '../repositories/verification.repository.interface';

const FOLDER = 'leoui_private/verifications/v1';
const doc = (n: string) => ({ public_id: `${FOLDER}/${n}`, resource_type: 'image', format: 'jpg', original_name: `${n}.jpg` });

const make = () => {
  const store = new Map<string, VendorVerification>();
  const events: string[] = [];
  const destroyed: string[] = [];
  let validated: boolean | null = null;
  let erased: string[] = [];
  const repo: VerificationRepository = {
    get: async (id) => store.get(id) ?? null,
    save: async (v) => { store.set(v.vendor_id, JSON.parse(JSON.stringify(v))); },
    list: async () => [],
    vendorContact: async () => ({ uid: 'v1', name: 'Atelier', email: 'a@b.fr' }),
    vendorCreatedAt: async (id) => (id === 'old' ? '2025-01-01T00:00:00.000Z' : '2026-12-25T00:00:00.000Z'),
    prefill: async () => ({ legal_name: 'Atelier', email: 'a@b.fr' }),
    setVendorValidated: async (_id, ok) => { validated = ok; },
    eraseVendor: async (id) => { erased.push(id); },
    dueForDeletion: async (now) => [...store.values()].filter((v) => v.status === 'rejected' && (v.deletion_scheduled_at || '') <= now).map((v) => v.vendor_id),
  };
  const notifier: VerificationNotifier = {
    submitted: async () => { events.push('submitted'); },
    changesRequested: async (_v, items) => { events.push(`changes:${items.map((i) => i.label).length}`); },
    validated: async () => { events.push('validated'); },
    rejected: async () => { events.push('rejected'); },
  };
  const files: PrivateFileStore = { destroy: async (d) => { destroyed.push(d.public_id); } };
  let clock = new Date('2026-03-01T10:00:00Z');
  const svc = new VendorVerificationService({ repo, notifier, files, now: () => clock });
  return { svc, repo, store, events, destroyed, setClock: (d: string) => { clock = new Date(d); }, get validated() { return validated; }, get erased() { return erased; } };
};

const fill = async (svc: VendorVerificationService) => {
  await svc.saveDraft('v1', {
    company: { representative_name: 'Jean Dupont', legal_name: 'Atelier', siren: '123 456 789', siret: '123 456 789 00012', address: '1 rue X, Paris', email: 'a@b.fr', phone: '06 12 34 56 78', category: 'Photographe' },
    registration_type: 'kbis',
    rc_pro: 'no',
  });
  await svc.attachDocument('v1', 'identity', doc('id'), FOLDER);
  await svc.attachDocument('v1', 'registration', doc('kbis'), FOLDER);
};

describe('VendorVerificationService', () => {
  test('1. premier accès : dossier pré-rempli depuis le profil', async () => {
    const { svc } = make();
    const v = await svc.getOrCreate('v1');
    assert.equal(v.status, 'incomplete');
    assert.equal(v.company.legal_name, 'Atelier');
  });

  test('1b. compte antérieur à la vérification : validé d’office, sans justificatif', async () => {
    const { svc } = make();
    const v = await svc.getOrCreate('old');
    assert.equal(v.status, 'validated');
    assert.equal(v.grandfathered, true);
  });

  test('1c. dossier « incomplet » d’un compte ancien : validé d’office à la prochaine visite', async () => {
    const { svc, repo } = make();
    await repo.save({ vendor_id: 'old', status: 'incomplete', company: {}, documents: {}, review: {}, updated_at: 'x' } as any);
    const v = await svc.getOrCreate('old');
    assert.equal(v.status, 'validated');
    assert.equal(v.grandfathered, true);
  });

  test('2. impossible de soumettre un dossier incomplet', async () => {
    const { svc } = make();
    await svc.getOrCreate('v1');
    await assert.rejects(() => svc.submit('v1'), /incomplet/);
  });

  test('3. SIREN/SIRET invalides bloquent la soumission ; RC Pro « non » ne bloque pas', async () => {
    const { svc } = make();
    await fill(svc);
    await svc.saveDraft('v1', { company: { siren: '12' } });
    await assert.rejects(() => svc.submit('v1'), /incomplet/);
    await svc.saveDraft('v1', { company: { siren: '123456789' } });
    const v = await svc.submit('v1');
    assert.equal(v.status, 'submitted');
  });

  test('4. refuse un fichier hors du dossier privé du prestataire', async () => {
    const { svc } = make();
    await assert.rejects(() => svc.attachDocument('v1', 'identity', { ...doc('x'), public_id: 'leoui_private/verifications/AUTRE/x' }, FOLDER), /non autorisé/);
  });

  test('5. corrections : éléments validés verrouillés, éléments à corriger modifiables, e-mail envoyé', async () => {
    const { svc, events } = make();
    await fill(svc);
    await svc.submit('v1');
    await svc.mark('v1', 'siret', 'approved');
    await svc.mark('v1', 'identity', 'approved');
    await assert.rejects(() => svc.mark('v1', 'registration', 'to_fix'), /corriger/);
    await svc.mark('v1', 'registration', 'to_fix', 'Kbis illisible');
    const v = await svc.requestChanges('v1', 'Merci !');
    assert.equal(v.status, 'changes_requested');
    assert.ok(events.includes('changes:1'));

    // le SIRET validé est verrouillé : la modification est ignorée
    await svc.saveDraft('v1', { company: { siret: '99999999999999', phone: '07 00 00 00 00' } });
    const after = (await svc.getOrCreate('v1'));
    assert.equal(after.company.siret, '123 456 789 00012');
    assert.equal(after.company.phone, '07 00 00 00 00');
    await assert.rejects(() => svc.attachDocument('v1', 'identity', doc('id2'), FOLDER), /déjà validé/);

    await svc.attachDocument('v1', 'registration', doc('kbis2'), FOLDER);
    const re = await svc.submit('v1');
    assert.equal(re.status, 'submitted');
    assert.equal(re.review.siret?.status, 'approved');
    assert.equal(re.review.registration, undefined);
  });

  test('6. validation : compte activé + e-mail ; impossible tant qu’un élément est à corriger', async () => {
    const ctx = make();
    await fill(ctx.svc);
    await ctx.svc.submit('v1');
    await ctx.svc.mark('v1', 'phone', 'to_fix', 'Numéro incorrect');
    await assert.rejects(() => ctx.svc.validate('v1'), /à corriger/);
    await ctx.svc.mark('v1', 'phone', 'approved');
    const v = await ctx.svc.validate('v1');
    assert.equal(v.status, 'validated');
    assert.equal(ctx.validated, true);
    assert.ok(ctx.events.includes('validated'));
  });

  test('7. refus : motif obligatoire, suppression programmée à 30 jours puis purge', async () => {
    const ctx = make();
    await fill(ctx.svc);
    await ctx.svc.submit('v1');
    await assert.rejects(() => ctx.svc.reject('v1', ' '), /motif/);
    const v = await ctx.svc.reject('v1', 'Entreprise introuvable');
    assert.equal(v.status, 'rejected');
    assert.equal(v.deletion_scheduled_at, '2026-03-31T10:00:00.000Z');
    assert.equal(ctx.validated, false);

    ctx.setClock('2026-03-15T00:00:00Z');
    assert.deepEqual((await ctx.svc.purgeDue()).deleted, []);
    ctx.setClock('2026-04-01T00:00:00Z');
    assert.deepEqual((await ctx.svc.purgeDue()).deleted, ['v1']);
    assert.deepEqual(ctx.erased, ['v1']);
    assert.equal(ctx.destroyed.length, 2);
  });

  test('8. dossier en cours de vérification : modification refusée', async () => {
    const { svc } = make();
    await fill(svc);
    await svc.submit('v1');
    await assert.rejects(() => svc.saveDraft('v1', { rc_pro: 'yes' }), /cours de vérification/);
  });
});
