import { auth } from './firebase';

/**
 * Helper côté client : envoie un email via l'API route /api/send-email.
 * La route exige un utilisateur connecté : le jeton Firebase est joint automatiquement.
 * Non-bloquant : ne throw jamais, retourne juste un booléen.
 */
export async function sendEmail(params: {
  to: string;
  subject: string;
  html?: string;
  text?: string;
}): Promise<boolean> {
  try {
    if (!params.to) return false;
    const token = await auth.currentUser?.getIdToken();
    if (!token) return false;
    const res = await fetch('/api/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(params),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Notifie par e-mail le destinataire d'un message de messagerie.
 * L'adresse est résolue côté serveur à partir de la conversation. Non-bloquant.
 */
export async function notifyMessageEmail(conversationId: string, message: string): Promise<boolean> {
  try {
    const token = await auth.currentUser?.getIdToken();
    if (!token || !conversationId) return false;
    const res = await fetch('/api/notify/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ conversationId, message }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Envoie l'e-mail de vérification d'adresse via notre route serveur
 * (template + SMTP maison). Remplace sendEmailVerification de Firebase.
 */
export async function requestVerificationEmail(): Promise<boolean> {
  try {
    const token = await auth.currentUser?.getIdToken();
    if (!token) return false;
    const res = await fetch('/api/auth/verify-email-request', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}

// Passe la fiche prestataire de `pending` a `active` une fois l'e-mail verifie.
// Idempotent, a appeler apres confirmation ou au chargement de l'espace pro.
export async function markEmailVerified(): Promise<boolean> {
  try {
    const token = await auth.currentUser?.getIdToken();
    if (!token) return false;
    const res = await fetch('/api/auth/email-verified', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}
