import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { isPublishedStatus, type ModerationReview, type ReviewStatus, type VendorContact } from '../domain/types';
import type { ReviewModerationRepository } from './review-moderation.repository.interface';

const toIso = (v: any): string => (v?.toDate ? v.toDate().toISOString() : typeof v === 'string' ? v : '');

export class AdminReviewModerationRepository implements ReviewModerationRepository {
  private col = () => adminDb.collection('reviews');

  private async map(id: string, d: any): Promise<ModerationReview> {
    const vendor = d.vendor_id ? ((await adminDb.collection('vendors').doc(d.vendor_id).get()).data() as any) : null;
    return {
      id,
      vendor_id: d.vendor_id || '',
      vendor_name: vendor?.name || 'Prestataire',
      client_id: d.client_id || '',
      client_name: d.client_name || 'Anonyme',
      client_photo: d.client_photo || '',
      rating: Number(d.rating) || 0,
      comment: d.comment || '',
      status: d.status === 'pending' ? 'pending' : d.status === 'rejected' ? 'rejected' : 'published',
      created_at: toIso(d.created_at) || toIso(d.date),
      rejection_reason: d.rejection_reason || undefined,
    };
  }

  async list(status: ReviewStatus) {
    // Avis historiques sans statut = publiés
    const snap =
      status === 'published'
        ? await this.col().get()
        : await this.col().where('status', '==', status).get();
    const docs = status === 'published' ? snap.docs.filter((d) => isPublishedStatus((d.data() as any).status)) : snap.docs;
    const rows = await Promise.all(docs.map((d) => this.map(d.id, d.data())));
    return rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async get(id: string) {
    const d = await this.col().doc(id).get();
    return d.exists ? this.map(d.id, d.data()) : null;
  }

  async setStatus(id: string, status: ReviewStatus, extra?: { rejection_reason?: string | null }) {
    const now = new Date().toISOString();
    await this.col().doc(id).update({
      status,
      moderated_at: now,
      rejection_reason: extra?.rejection_reason ?? null,
      updated_at: now,
    });
  }

  async publishedRatings(vendorId: string) {
    const snap = await this.col().where('vendor_id', '==', vendorId).get();
    return snap.docs
      .map((d) => d.data() as any)
      .filter((r) => isPublishedStatus(r.status) && Number(r.rating) > 0)
      .map((r) => Number(r.rating));
  }

  async saveVendorRating(vendorId: string, rating: number, reviewCount: number) {
    await adminDb.collection('vendors').doc(vendorId).set({ rating, reviewCount }, { merge: true });
  }

  async vendorContact(vendorId: string): Promise<VendorContact> {
    const v = ((await adminDb.collection('vendors').doc(vendorId).get()).data() as any) || {};
    const uid = v.uid || vendorId;
    let email = v.email || '';
    if (!email) {
      try {
        email = (await adminAuth.getUser(uid)).email || '';
      } catch {}
    }
    return { uid, name: v.name || 'Prestataire', email };
  }
}
