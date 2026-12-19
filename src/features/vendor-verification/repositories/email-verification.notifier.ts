import { adminDb } from '@/lib/firebase-admin';
import { getAdminEmail, sendEmailServer } from '@/lib/email.server';
import {
  esc, renderAdminAlertEmail, renderVerificationChangesEmail, renderVerificationRejectedEmail, renderVerificationValidatedEmail,
} from '@/lib/email-template';
import type { VendorContact, VendorVerification } from '../domain/types';
import type { VerificationNotifier } from './verification.repository.interface';

async function notify(uid: string, title: string, message: string, link: string) {
  await adminDb.collection('notifications').add({ recipient_id: uid, type: 'document', title, message, link, read: false, created_at: new Date() });
}

export class EmailVerificationNotifier implements VerificationNotifier {
  async submitted(vendor: VendorContact, v: VendorVerification) {
    const admin = getAdminEmail();
    if (!admin) return;
    await sendEmailServer({
      to: admin,
      subject: `Nouveau dossier à vérifier : ${vendor.name}`,
      html: renderAdminAlertEmail({
        title: 'Un dossier professionnel attend votre vérification',
        lines: [
          `<strong>Prestataire</strong> : ${esc(vendor.name)}`,
          `<strong>Entreprise</strong> : ${esc(v.company.legal_name || '')}`,
          `<strong>SIRET</strong> : ${esc(v.company.siret || '')}`,
        ],
        ctaLabel: 'Examiner le dossier',
        ctaPath: `/gestion-627394ec/verifications/${v.vendor_id}`,
      }),
    });
  }

  async changesRequested(vendor: VendorContact, items: { label: string; note?: string }[], message?: string) {
    await notify(vendor.uid, 'Corrections demandées sur votre dossier', 'Quelques éléments sont à corriger pour finaliser votre vérification.', '/espace-prestataire/verification');
    if (vendor.email) {
      await sendEmailServer({
        to: vendor.email,
        subject: 'Votre dossier LeOui.net : quelques ajustements à faire',
        html: renderVerificationChangesEmail({ name: vendor.name, items, message }),
      });
    }
  }

  async validated(vendor: VendorContact) {
    await notify(vendor.uid, 'Compte professionnel validé', 'Votre compte est officiellement activé. Bienvenue !', '/espace-prestataire');
    if (vendor.email) {
      await sendEmailServer({
        to: vendor.email,
        subject: 'Votre compte professionnel LeOui.net est validé',
        html: renderVerificationValidatedEmail({ name: vendor.name }),
      });
    }
  }

  async rejected(vendor: VendorContact, reason: string, deletionDate: string) {
    if (vendor.email) {
      await sendEmailServer({
        to: vendor.email,
        subject: 'Votre dossier LeOui.net n’a pas pu être validé',
        html: renderVerificationRejectedEmail({ name: vendor.name, reason, deletionDate }),
      });
    }
  }
}
