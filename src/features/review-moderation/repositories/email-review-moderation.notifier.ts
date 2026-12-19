import { adminDb } from '@/lib/firebase-admin';
import { sendEmailServer } from '@/lib/email.server';
import { renderNewReviewEmail } from '@/lib/email-template';
import type { ModerationReview, VendorContact } from '../domain/types';
import type { ReviewModerationNotifier } from './review-moderation.repository.interface';

export class EmailReviewModerationNotifier implements ReviewModerationNotifier {
  async reviewPublished(vendor: VendorContact, review: ModerationReview) {
    await adminDb.collection('notifications').add({
      recipient_id: vendor.uid,
      type: 'review',
      title: `Nouvel avis de ${review.client_name}`,
      message: `${review.rating}/5, ${review.comment.slice(0, 80)}`,
      link: '/espace-prestataire/avis',
      read: false,
      created_at: new Date(),
    });
    if (vendor.email) {
      await sendEmailServer({
        to: vendor.email,
        subject: `Nouvel avis de ${review.client_name} (${review.rating}/5)`,
        html: renderNewReviewEmail({ vendorName: vendor.name, clientName: review.client_name, rating: review.rating, comment: review.comment }),
      });
    }
  }

  async reviewRejected(review: ModerationReview, reason: string) {
    if (!review.client_id) return;
    await adminDb.collection('notifications').add({
      recipient_id: review.client_id,
      type: 'review',
      title: 'Votre avis n’a pas pu être publié',
      message: reason ? `Motif : ${reason}` : 'Il ne respecte pas notre charte de publication.',
      link: null,
      read: false,
      created_at: new Date(),
    });
  }
}
