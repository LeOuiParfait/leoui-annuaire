import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { VendorErasureService } from './vendor-erasure.service';
import type { SubscriptionCanceller, VendorErasureRepository } from '../repositories/vendor-erasure.repository.interface';

function setup(vendor: any = { id: 'v1', uid: 'u1', name: 'Fleurs & Co', stripeSubscriptionId: 'sub_1' }, admin = false) {
  const db: Record<string, Record<string, Record<string, any>>> = {
    conversations: { c1: { vendor_id: 'u1' }, c2: { vendor_id: 'other' } },
    messages: { m1: { conversation_id: 'c1' }, m2: { conversation_id: 'c2' } },
    reviews: { r1: { vendor_id: 'v1' }, r2: { vendor_id: 'zz' } },
    notifications: { n1: { recipient_id: 'u1' } },
    profiles: { u1: {} }, users: { u1: {} }, vendors: { v1: vendor },
  };
  const calls: string[] = [];
  const repo: VendorErasureRepository = {
    getVendor: async (id) => (db.vendors[id] ? { ...db.vendors[id], id, uid: db.vendors[id].uid ?? id } : null) as any,
    isAdminAccount: async () => admin,
    findIds: async (c, f, vals) => Object.entries(db[c] ?? {}).filter(([, d]) => vals.includes(d[f])).map(([id]) => id),
    deleteDocs: async (c, ids) => ids.forEach((i) => delete db[c]?.[i]),
    deleteAuthUser: async () => { calls.push('auth'); return true; },
  };
  const canceller: SubscriptionCanceller = {
    cancelStripe: async (id) => { calls.push(`stripe:${id}`); },
    cancelPaypal: async (id) => { calls.push(`paypal:${id}`); },
  };
  return { db, calls, svc: new VendorErasureService({ repo, canceller }) };
}

describe('VendorErasureService', () => {
  it('supprime toutes les données liées et résilie les abonnements', async () => {
    const { db, calls, svc } = setup();
    const report = await svc.erase('v1', ' fleurs & co ');
    assert.deepEqual(Object.keys(db.vendors), []);
    assert.deepEqual(Object.keys(db.conversations), ['c2']);
    assert.deepEqual(Object.keys(db.messages), ['m2']);
    assert.deepEqual(Object.keys(db.reviews), ['r2']);
    assert.equal(Object.keys(db.notifications).length, 0);
    assert.deepEqual(calls, ['stripe:sub_1', 'auth']);
    assert.equal(report.authDeleted, true);
  });

  it('refuse sans confirmation correcte et ne touche à rien', async () => {
    const { db, calls, svc } = setup();
    await assert.rejects(() => svc.erase('v1', 'autre nom'));
    assert.equal(Object.keys(db.vendors).length, 1);
    assert.deepEqual(calls, []);
  });

  it('refuse de supprimer un compte administrateur', async () => {
    const { db, svc } = setup(undefined, true);
    await assert.rejects(() => svc.erase('v1', 'Fleurs & Co'));
    assert.equal(Object.keys(db.vendors).length, 1);
  });
});
