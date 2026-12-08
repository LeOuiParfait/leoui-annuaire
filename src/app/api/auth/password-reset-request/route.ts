import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { errorResponse } from '@/lib/api-auth';
import { consumeRateLimit } from '@/lib/rate-limit';
import { sendEmailServer } from '@/lib/email.server';
import { renderPasswordResetEmail } from '@/lib/email-template';
import { SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';

const EMAIL_RE = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/;

// POST /api/auth/password-reset-request { email }
// Génère le code Firebase côté serveur, mais envoie NOTRE e-mail (template + SMTP)
// avec un lien direct vers /reset-password — jamais la page firebaseapp.com.
// Répond toujours ok : ne révèle pas si le compte existe.
export async function POST(req: NextRequest) {
  try {
    const { email } = (await req.json().catch(() => ({}))) as { email?: unknown };
    if (typeof email !== 'string' || !EMAIL_RE.test(email) || email.length > 254) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    const ip = (req.headers.get('x-forwarded-for') || 'anon').split(',')[0].trim();
    const key = `pwd_reset_${ip}_${email}`.replace(/[^a-zA-Z0-9_@.-]/g, '_').slice(0, 120);
    const allowed = await consumeRateLimit(adminDb, key, Date.now(), { limit: 5, windowMs: 3600_000 });
    if (!allowed) return NextResponse.json({ ok: true });

    try {
      const firebaseLink = await adminAuth.generatePasswordResetLink(email);
      const code = new URL(firebaseLink).searchParams.get('oobCode');
      if (code) {
        const link = `${SITE_URL}/reset-password?mode=resetPassword&oobCode=${encodeURIComponent(code)}`;
        const name = email.split('@')[0].replace(/[._-]+/g, ' ').trim() || 'Membre';
        await sendEmailServer({
          to: email,
          subject: 'Réinitialisez votre mot de passe LeOui.net',
          html: renderPasswordResetEmail({ name, link }),
        });
      }
    } catch {
      /* compte inexistant ou envoi impossible : réponse identique */
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
