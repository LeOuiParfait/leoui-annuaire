import nodemailer from 'nodemailer';
import { emailToText } from './email-template';
import { adminDb } from './firebase-admin';

// SMTP générique si SMTP_HOST est défini (boîte pro : Workspace, OVH, 365…),
// sinon compatibilité avec l'ancienne config Gmail.
const smtpUser = process.env.SMTP_USER || process.env.GMAIL_USER;
const smtpPass = process.env.SMTP_PASSWORD || process.env.GMAIL_APP_PASSWORD;

const transporter = nodemailer.createTransport(
  process.env.SMTP_HOST
    ? {
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 465),
        secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : Number(process.env.SMTP_PORT || 465) === 465,
        auth: { user: smtpUser, pass: smtpPass },
      }
    : { service: 'gmail', auth: { user: smtpUser, pass: smtpPass } }
);

/**
 * Envoi d'email côté serveur (API routes, webhooks).
 * Non-bloquant : log l'erreur et retourne false au lieu de throw.
 */
/** Journalise chaque envoi dans Firestore (email_log). Best-effort : ne bloque jamais l'envoi. */
async function logEmail(entry: { to: string; subject: string; ok: boolean; error?: string }) {
  try {
    await adminDb.collection('email_log').add({ ...entry, created_at: new Date().toISOString() });
  } catch {
    /* journalisation best-effort */
  }
}

export async function sendEmailServer(params: {
  to: string;
  subject: string;
  html?: string;
  text?: string;
}): Promise<boolean> {
  try {
    if (!params.to) return false;
    if (!smtpUser || !smtpPass) {
      console.warn('[email] SMTP_USER/SMTP_PASSWORD (ou GMAIL_*) non configurés');
      return false;
    }
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || `"LeOui.net" <${smtpUser}>`,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text ?? (params.html ? emailToText(params.html) : undefined),
    });
    await logEmail({ to: params.to, subject: params.subject, ok: true });
    return true;
  } catch (err) {
    console.error('[email] send failed:', err);
    await logEmail({ to: params.to, subject: params.subject, ok: false, error: String(err).slice(0, 500) });
    return false;
  }
}

/** Email de l'admin (notifications internes). Fallback sur le compte SMTP. */
export function getAdminEmail(): string {
  return process.env.ADMIN_EMAIL || smtpUser || '';
}
