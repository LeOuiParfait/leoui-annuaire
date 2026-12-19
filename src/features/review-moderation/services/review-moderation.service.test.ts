import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { ReviewModerationService } from './review-moderation.service';
import type { ModerationReview } from '../domain/types';
import type { ReviewModerationNotifier, ReviewModerationRepository } from '../repositories/review-moderation.repository.interface';

const rev = (id: string, rating: number, status: ModerationReview['status']): ModerationReview => ({
  id, vendor_id: 'v1', vendor_name: 'Atelier', client_id: 'c', client_name: 'Sophie', client_photo: '', rating, comment: 'Top', status, created_at: '2026-01-01',
});

const make = (reviews: ModerationReview[]) => {
  const saved: { rating?: number; count?: number } = {};
  const notified: string[] = [];
  const repo: ReviewModerationRepository = {
    list: async (s) => reviews.filter((r) => r.status === s),
    get: async (id) => reviews.find((r) => r.id === id) ?? null,
    setStatus: async (id, status, extra) => { const r = reviews.find((x) => x.id === id)!; r.status = status; r.rejection_reason = extra?.rejection_reason ?? undefined; },
    publishedRatings: async () => reviews.filter((r) => r.status === 'published').map((r) => r.rating),
    saveVendorRating: async (_v, rating, count) => { saved.rating = rating; saved.count = count; },
    vendorContact: async () => ({ uid: 'v1', name: 'Atelier', email: 'a@b.fr' }),
  };
  const notifier: ReviewModerationNotifier = {
    reviewPublished: async (_v, r) => { notified.push(`pub:${r.id}`); },
    reviewRejected: async (r) => { notified.push(`rej:${r.id}`); },
  };
  return { saved, notified, svc: new ReviewModerationService({ repo, notifier }) };
};

describe('ReviewModerationService', () => {
  test('1. valider un avis le publie, recalcule la note et prévient le prestataire', async () => {
    const { svc, saved, notified } = make([rev('a', 5, 'published'), rev('b', 4, 'pending')]);
    const out = await svc.approve('b');
    assert.equal(out.status, 'published');
    assert.deepEqual(saved, { rating: 4.5, count: 2 });
    assert.deepEqual(notified, ['pub:b']);
  });

  test('2. un avis déjà publié ne peut pas être revalidé', async () => {
    const { svc } = make([rev('a', 5, 'published')]);
    await assert.rejects(() => svc.approve('a'), /déjà publié/);
  });

  test('3. rejeter un avis en attente ne touche pas à la note', async () => {
    const { svc, saved, notified } = make([rev('a', 5, 'published'), rev('b', 1, 'pending')]);
    const out = await svc.reject('b', '  Propos injurieux ');
    assert.equal(out.status, 'rejected');
    assert.equal(out.rejection_reason, 'Propos injurieux');
    assert.deepEqual(saved, {});
    assert.deepEqual(notified, ['rej:b']);
  });

  test('4. rejeter un avis déjà publié recalcule la note', async () => {
    const { svc, saved } = make([rev('a', 5, 'published'), rev('b', 1, 'published')]);
    await svc.reject('b');
    assert.deepEqual(saved, { rating: 5, count: 1 });
  });

  test('5. id invalide ou inconnu refusé', async () => {
    const { svc } = make([]);
    await assert.rejects(() => svc.approve(''), /invalide/);
    await assert.rejects(() => svc.approve('zzz'), /introuvable/);
  });
});
