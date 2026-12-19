import type { ModerationReview, ReviewStatus, VendorContact } from '../domain/types';

export interface ReviewModerationRepository {
  list(status: ReviewStatus): Promise<ModerationReview[]>;
  get(id: string): Promise<ModerationReview | null>;
  setStatus(id: string, status: ReviewStatus, extra?: { rejection_reason?: string | null }): Promise<void>;
  /** Notes des avis publiés d'un prestataire (pour recalculer sa moyenne). */
  publishedRatings(vendorId: string): Promise<number[]>;
  saveVendorRating(vendorId: string, rating: number, reviewCount: number): Promise<void>;
  vendorContact(vendorId: string): Promise<VendorContact>;
}

export interface ReviewModerationNotifier {
  reviewPublished(vendor: VendorContact, review: ModerationReview): Promise<void>;
  reviewRejected(review: ModerationReview, reason: string): Promise<void>;
}
