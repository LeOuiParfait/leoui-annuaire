import { ReviewModerationError, type ModerationReview, type ReviewStatus } from '../domain/types';
import type { ReviewModerationNotifier, ReviewModerationRepository } from '../repositories/review-moderation.repository.interface';

const round1 = (n: number) => Math.round(n * 10) / 10;

export class ReviewModerationService {
  constructor(private deps: { repo: ReviewModerationRepository; notifier: ReviewModerationNotifier }) {}

  list(status: ReviewStatus = 'pending'): Promise<ModerationReview[]> {
    return this.deps.repo.list(status);
  }

  /** Valide l'avis : il devient public, la note du prestataire est recalculée, le prestataire est prévenu. */
  async approve(id: unknown): Promise<ModerationReview> {
    const review = await this.load(id);
    if (review.status === 'published') throw new ReviewModerationError('Cet avis est déjà publié.');
    await this.deps.repo.setStatus(review.id, 'published', { rejection_reason: null });
    await this.syncVendorRating(review.vendor_id);
    const vendor = await this.deps.repo.vendorContact(review.vendor_id);
    await this.deps.notifier.reviewPublished(vendor, { ...review, status: 'published' }).catch(() => {});
    return { ...review, status: 'published' };
  }

  /** Refuse l'avis : il ne sera jamais affiché. Un motif est conservé pour l'historique. */
  async reject(id: unknown, reason?: unknown): Promise<ModerationReview> {
    const review = await this.load(id);
    const why = typeof reason === 'string' ? reason.trim().slice(0, 500) : '';
    const wasPublished = review.status === 'published';
    await this.deps.repo.setStatus(review.id, 'rejected', { rejection_reason: why || null });
    if (wasPublished) await this.syncVendorRating(review.vendor_id);
    await this.deps.notifier.reviewRejected({ ...review, status: 'rejected' }, why).catch(() => {});
    return { ...review, status: 'rejected', rejection_reason: why || undefined };
  }

  private async load(id: unknown): Promise<ModerationReview> {
    if (typeof id !== 'string' || !id.trim()) throw new ReviewModerationError('Avis invalide.');
    const review = await this.deps.repo.get(id.trim());
    if (!review) throw new ReviewModerationError('Avis introuvable.');
    return review;
  }

  private async syncVendorRating(vendorId: string) {
    const ratings = await this.deps.repo.publishedRatings(vendorId);
    const avg = ratings.length ? round1(ratings.reduce((s, r) => s + r, 0) / ratings.length) : 0;
    await this.deps.repo.saveVendorRating(vendorId, avg, ratings.length);
  }
}
