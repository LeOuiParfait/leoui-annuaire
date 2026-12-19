export type ReviewStatus = 'pending' | 'published' | 'rejected';

/** Statuts historiques comptés comme « publié » (avis créés avant la modération). */
export const isPublishedStatus = (s?: string) => s === 'published' || s === 'verified' || s === undefined;

export interface ModerationReview {
  id: string;
  vendor_id: string;
  vendor_name: string;
  client_id: string;
  client_name: string;
  client_photo: string;
  rating: number;
  comment: string;
  status: ReviewStatus;
  created_at: string;
  rejection_reason?: string;
}

export interface VendorContact {
  uid: string;
  name: string;
  email: string;
}

export class ReviewModerationError extends Error {}
