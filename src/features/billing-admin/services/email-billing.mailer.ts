import { sendEmailServer } from '@/lib/email.server';
import {
  renderGiftEndingEmail, renderGiftExpiredEmail, renderGiftGrantedEmail,
  renderPeriodExtendedEmail, renderTrialEndingEmail, renderTrialExpiredEmail, renderTrialGrantedEmail,
} from '@/lib/email-template';
import type { BillingMailer, VendorContact } from '../repositories/billing.repository.interface';

const send = (to: VendorContact, subject: string, html: string) =>
  to.email ? sendEmailServer({ to: to.email, subject, html }).then(() => undefined) : Promise.resolve();

export class EmailBillingMailer implements BillingMailer {
  trialGranted(to: VendorContact, p: { planName: string; days: number; endsAt: string; perks?: string[] }) {
    return send(to, `${p.days} jours offerts sur LeOui.net`, renderTrialGrantedEmail({ name: to.name, ...p }));
  }
  trialEndingSoon(to: VendorContact, p: { planName: string; endsAt: string }) {
    return send(to, 'Votre période d’essai LeOui.net se termine bientôt', renderTrialEndingEmail({ name: to.name, ...p }));
  }
  trialExpired(to: VendorContact, p: { planName: string }) {
    return send(to, 'Votre période d’essai LeOui.net est terminée', renderTrialExpiredEmail({ name: to.name, ...p }));
  }
  giftGranted(to: VendorContact, p: { planName: string; endsAt: string | null; perks?: string[] }) {
    return send(to, `L’offre ${p.planName} vous est offerte sur LeOui.net`, renderGiftGrantedEmail({ name: to.name, ...p }));
  }
  giftEndingSoon(to: VendorContact, p: { planName: string; endsAt: string }) {
    return send(to, 'Votre formule offerte LeOui.net se termine bientôt', renderGiftEndingEmail({ name: to.name, ...p }));
  }
  giftExpired(to: VendorContact, p: { planName: string }) {
    return send(to, 'Votre formule offerte LeOui.net est terminée', renderGiftExpiredEmail({ name: to.name, ...p }));
  }
  periodExtended(to: VendorContact, p: { planName: string; days: number; newEnd: string; extraCharge: number; nextInvoice: number }) {
    return send(to, 'Votre échéance LeOui.net a été décalée', renderPeriodExtendedEmail({ name: to.name, ...p }));
  }
}
