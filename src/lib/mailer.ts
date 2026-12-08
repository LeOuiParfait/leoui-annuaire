// Envoi d'email côté serveur (nodemailer / Gmail). Server-only.
// Délègue à sendEmailServer pour partager le transporteur et le journal email_log.
// Ne throw jamais : renvoie false si la configuration manque ou si l'envoi échoue.

import { sendEmailServer } from './email.server';

export async function sendMailServer(params: { to: string; subject: string; html: string; text?: string }): Promise<boolean> {
  return sendEmailServer(params);
}
