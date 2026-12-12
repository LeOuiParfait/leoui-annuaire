export const fmtDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
export const fmtEur = (n: number) => `${n.toLocaleString('fr-FR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })} €`;
export const PROVIDER_LABEL: Record<string, string> = { stripe: 'Carte (Stripe)', paypal: 'PayPal', admin_trial: 'Essai offert', admin_gift: 'Formule offerte' };
export const STATE_LABEL: Record<string, string> = {
  active: 'Actif', trial: 'Essai offert', gifted: 'Formule offerte', past_due: 'Impayé', canceling: 'Résiliation prévue', canceled: 'Résilié',
};
export const EVENT_LABEL: Record<string, string> = {
  trial_granted: 'Essai offert', period_extended: 'Échéance prolongée',
  trial_ending_reminder: 'Rappel de fin d’essai envoyé', trial_expired: 'Essai terminé',
  gift_granted: 'Formule offerte', gift_revoked: 'Accès offert retiré',
  gift_ending_reminder: 'Rappel de fin de formule offerte envoyé', gift_expired: 'Formule offerte terminée',
};
