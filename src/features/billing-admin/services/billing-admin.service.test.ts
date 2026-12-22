import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { BillingAdminService, BillingRuleError } from './billing-admin.service';
import { InMemoryBillingRepository } from '../repositories/in-memory-billing.repository';
import { prorate, quoteExtension } from '../domain/billing-rules';
import type { BillingMailer, PaymentGateway } from '../repositories/billing.repository.interface';
import type { VendorBillingRecord } from '../domain/billing-rules';

const NOW = '2026-12-10T10:00:00.000Z';

const vendor = (o: Partial<VendorBillingRecord> = {}): VendorBillingRecord => ({
  id: 'v1', uid: 'v1', name: 'Studio Lumière', email: 'v@x.fr', category: 'Photo mariage', tier: 'free', status: '',
  provider: null, periodEnd: null, cancelAtPeriodEnd: false, stripeSubscriptionId: null, stripeCustomerId: null,
  paypalSubscriptionId: null, trialReminderSent: false, ...o,
});

const make = (v: VendorBillingRecord, now = NOW) => {
  const repo = new InMemoryBillingRepository();
  repo.vendors.set(v.id, v);
  const mails: string[] = [];
  const shifts: unknown[] = [];
  const mailer: BillingMailer = {
    trialGranted: async () => void mails.push('granted'),
    trialEndingSoon: async () => void mails.push('ending'),
    trialExpired: async () => void mails.push('expired'),
    giftGranted: async () => void mails.push('gift_granted'),
    giftEndingSoon: async () => void mails.push('gift_ending'),
    giftExpired: async () => void mails.push('gift_expired'),
    periodExtended: async () => void mails.push('extended'),
  };
  const gateway: PaymentGateway = {
    getPeriodEnd: async () => v.periodEnd,
    shiftNextBilling: async (i) => { shifts.push(i); return { periodEnd: i.newEndIso, chargeApplied: i.extraChargeEur > 0 }; },
  };
  return { repo, mails, shifts, svc: new BillingAdminService({ repo, gateway, mailer, now: () => now }) };
};

describe('billing-rules', () => {
  test('1. prorata sur un mois de 30 jours', () => {
    assert.equal(prorate(149, 10), 49.67);
    assert.equal(prorate(299, 30), 299);
  });
  test('2. prolongation facturée : prochain prélèvement = mensualité + jours au prorata', () => {
    const q = quoteExtension({ monthlyPrice: 149, currentEnd: '2026-12-31T00:00:00.000Z', days: 10, billExtraDays: true, now: NOW });
    assert.equal(q.newEnd, '2027-01-10T00:00:00.000Z');
    assert.equal(q.extraCharge, 49.67);
    assert.equal(q.nextInvoice, 198.67);
  });
  test('3. prolongation offerte et échéance dépassée : repart de maintenant', () => {
    const q = quoteExtension({ monthlyPrice: 49, currentEnd: '2026-11-01T00:00:00.000Z', days: 5, billExtraDays: false, now: NOW });
    assert.equal(q.previousEnd, NOW);
    assert.equal(q.extraCharge, 0);
    assert.equal(q.nextInvoice, 49);
  });
  test('4. nombre de jours borné', () => {
    assert.throws(() => quoteExtension({ monthlyPrice: 49, currentEnd: null, days: 0, billExtraDays: false, now: NOW }));
    assert.throws(() => quoteExtension({ monthlyPrice: 49, currentEnd: null, days: 91, billExtraDays: false, now: NOW }));
  });
});

describe('BillingAdminService', () => {
  test('5. accorde un essai : offre, échéance, email et journal', async () => {
    const { svc, repo, mails } = make(vendor());
    const r = await svc.grantTrial('admin1', 'v1', 'pro', 14);
    assert.equal(r.endsAt, '2026-12-24T10:00:00.000Z');
    const v = repo.vendors.get('v1')!;
    assert.equal(v.tier, 'pro');
    assert.equal(v.provider, 'admin_trial');
    assert.deepEqual(mails, ['granted']);
    assert.equal(repo.events[0].type, 'trial_granted');
  });

  test('6. refuse un essai sur un abonnement payant actif', async () => {
    const { svc } = make(vendor({ tier: 'starter', status: 'active', provider: 'stripe', periodEnd: '2027-01-01T00:00:00.000Z' }));
    await assert.rejects(() => svc.grantTrial('a', 'v1', 'pro', 7), BillingRuleError);
  });

  test('7. prolongation Stripe : décale l’échéance et ajoute le supplément au prorata', async () => {
    const { svc, shifts, mails, repo } = make(vendor({
      tier: 'pro', status: 'active', provider: 'stripe', stripeSubscriptionId: 'sub_1', stripeCustomerId: 'cus_1', periodEnd: '2026-12-31T00:00:00.000Z',
    }));
    const r = await svc.extend('admin1', 'v1', 10, true);
    assert.equal(r.quote.newEnd, '2027-01-10T00:00:00.000Z');
    assert.equal((shifts[0] as { extraChargeEur: number }).extraChargeEur, 49.67);
    assert.equal(repo.vendors.get('v1')!.periodEnd, '2027-01-10T00:00:00.000Z');
    assert.deepEqual(mails, ['extended']);
    assert.equal(repo.events[0].extra_charge, 49.67);
  });

  test('8. prolongation PayPal : locale, sans appel Stripe, avec avertissement', async () => {
    const { svc, shifts } = make(vendor({ tier: 'starter', status: 'active', provider: 'paypal', paypalSubscriptionId: 'I-1', periodEnd: '2026-12-31T00:00:00.000Z' }));
    const r = await svc.extend('admin1', 'v1', 7, true);
    assert.equal(shifts.length, 0);
    assert.match(r.note ?? '', /PayPal/);
  });

  test('9. refuse de prolonger un impayé Stripe ou un compte gratuit', async () => {
    const a = make(vendor({ tier: 'free', status: 'past_due', provider: 'stripe', stripeSubscriptionId: 'sub_1' }));
    await assert.rejects(() => a.svc.extend('x', 'v1', 5, false), /échec/);
    const b = make(vendor());
    await assert.rejects(() => b.svc.extend('x', 'v1', 5, false), /pas d’abonnement/);
  });

  test('10. tâche planifiée : rappel J-3 une seule fois, puis retour en gratuit', async () => {
    const soon = make(vendor({ tier: 'pro', status: 'active', provider: 'admin_trial', periodEnd: '2026-12-12T10:00:00.000Z' }));
    assert.deepEqual(await soon.svc.processGrants(), { reminded: 1, expired: 0 });
    assert.deepEqual(await soon.svc.processGrants(), { reminded: 0, expired: 0 });

    const over = make(vendor({ tier: 'pro', status: 'active', provider: 'admin_trial', periodEnd: '2026-12-09T10:00:00.000Z' }));
    assert.deepEqual(await over.svc.processGrants(), { reminded: 0, expired: 1 });
    const v = over.repo.vendors.get('v1')!;
    assert.equal(v.tier, 'free');
    assert.equal(v.provider, null);
    assert.deepEqual(over.mails, ['expired']);
  });

  test('11. totaux : MRR sur les abonnements payants, essais et impayés comptés à part', async () => {
    const { svc, repo } = make(vendor({ tier: 'pro', status: 'active', provider: 'stripe', periodEnd: '2027-01-01T00:00:00.000Z' }));
    repo.vendors.set('v2', vendor({ id: 'v2', tier: 'elite', status: 'active', provider: 'admin_trial', periodEnd: '2026-12-20T00:00:00.000Z' }));
    repo.vendors.set('v3', vendor({ id: 'v3', tier: 'free', status: 'past_due', provider: 'stripe' }));
    const { totals } = await svc.listSubscribers();
    assert.deepEqual(totals, { mrr: 149, paying: 1, trials: 1, gifted: 0, pastDue: 1, canceling: 0 });
  });
});

describe('Formule offerte (grantGift / revokeGrant)', () => {
  test('offre une formule avec durée : provider admin_gift, échéance, mail et journal', async () => {
    const { svc, repo, mails } = make(vendor());
    const r = await svc.grantGift('admin1', 'v1', 'pro', 6);
    const v = repo.vendors.get('v1')!;
    assert.equal(v.provider, 'admin_gift');
    assert.equal(v.tier, 'pro');
    assert.equal(v.status, 'active');
    assert.equal(r.endsAt, '2027-06-08T10:00:00.000Z');
    assert.deepEqual(mails, ['gift_granted']);
    assert.equal(repo.events.at(-1)!.type, 'gift_granted');
  });

  test('offre illimitée : pas d’échéance, ignorée par le cron', async () => {
    const { svc, repo } = make(vendor());
    const r = await svc.grantGift('admin1', 'v1', 'elite', null);
    assert.equal(r.endsAt, null);
    assert.equal(repo.vendors.get('v1')!.periodEnd, null);
    assert.deepEqual(await svc.processGrants(), { reminded: 0, expired: 0 });
  });

  test('formule offerte à durée limitée : rappel J-3 puis expiration via le cron', async () => {
    const { svc, repo, mails } = make(vendor());
    await svc.grantGift('a', 'v1', 'starter', 1);
    const soon = make(vendor({ tier: 'starter', status: 'active', provider: 'admin_gift', periodEnd: '2026-12-12T10:00:00.000Z' }));
    const over = make(vendor({ tier: 'starter', status: 'active', provider: 'admin_gift', periodEnd: '2026-12-01T10:00:00.000Z' }));
    assert.deepEqual(await soon.svc.processGrants(), { reminded: 1, expired: 0 });
    assert.deepEqual(soon.mails, ['gift_ending']);
    assert.deepEqual(await over.svc.processGrants(), { reminded: 0, expired: 1 });
    assert.equal(over.repo.vendors.get('v1')!.tier, 'free');
    assert.equal(over.repo.vendors.get('v1')!.provider, null);
    assert.deepEqual(over.mails, ['gift_expired']);
  });

  test('refuse d’offrir si un abonnement payant actif existe', async () => {
    const { svc } = make(vendor({ tier: 'pro', status: 'active', provider: 'stripe', periodEnd: '2027-01-01T00:00:00.000Z' }));
    await assert.rejects(() => svc.grantGift('a', 'v1', 'pro', 3), /paie déjà/);
  });

  test('retirer l’accès offert repasse en gratuit avec journal et mail', async () => {
    const { svc, repo, mails } = make(vendor({ tier: 'pro', status: 'active', provider: 'admin_gift', periodEnd: '2027-06-08T10:00:00.000Z' }));
    await svc.revokeGrant('a', 'v1');
    const v = repo.vendors.get('v1')!;
    assert.equal(v.tier, 'free');
    assert.equal(v.provider, null);
    assert.equal(repo.events.at(-1)!.type, 'gift_revoked');
    assert.deepEqual(mails, ['gift_expired']);
  });

  test('retirer refuse un prestataire sans accès offert', async () => {
    const { svc } = make(vendor({ tier: 'pro', status: 'active', provider: 'stripe' }));
    await assert.rejects(() => svc.revokeGrant('a', 'v1'), /pas d’accès offert/);
  });
});
