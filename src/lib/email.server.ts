import nodemailer from 'nodemailer';
import { emailToText } from './email-template';
import { adminDb } from './firebase-admin';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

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
    if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
      console.warn('[email] GMAIL_USER / GMAIL_APP_PASSWORD non configurés');
      return false;
    }
    await transporter.sendMail({
      from: `"LeOui.net" <${process.env.GMAIL_USER}>`,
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

/** Email de l'admin (notifications internes). Fallback sur GMAIL_USER. */
export function getAdminEmail(): string {
  return process.env.ADMIN_EMAIL || process.env.GMAIL_USER || '';
}
