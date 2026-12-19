import type { VendorProfile } from './vendor-profile';

export interface VendorStats {
  conversations: number;
  couples: number;
  reviews: number;
  reviewsPublished: number;
  averageRating: number | null;
  contracts: number;
  contractsSigned: number;
  plannedEvents: number;
}

export interface VendorAccount {
  uid: string;
  email: string;
  phone: string | null;
  emailVerified: boolean;
  disabled: boolean;
  createdAt: string | null;
  lastSignInAt: string | null;
}

export interface VendorReviewSummary {
  id: string;
  rating: number;
  comment: string;
  author: string;
  status: string;
  createdAt: string;
  reply: string;
}

export interface VendorRecord extends VendorProfile {
  /** Ajustement manuel du score de classement (positif ou négatif), défini par l'équipe. */
  scoreAdjustment: number;
  subscriptionTier: string;
  reviewCount: number;
  id: string;
  uid: string;
  rating: number | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface VendorDetail {
  vendor: VendorRecord;
  stats: VendorStats;
  account: VendorAccount | null;
  recentReviews: VendorReviewSummary[];
}
