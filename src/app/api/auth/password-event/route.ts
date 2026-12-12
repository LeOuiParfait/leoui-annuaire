import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { errorResponse } from '@/lib/api-auth';
import { consumeRateLimit } from '@/lib/rate-limit';
import { sendEmailServer } from '@/lib/email.server';
import { renderPasswordChangedEmail } from '@/lib/email-template';

export const dynamic = 'force-dynamic';

const EMAIL_RE = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/;

// POST /api/auth/password-event { email }
// Envoie le mail « votre mot de passe a été modifié » après un reset non authentifié.
// Limité : 5 / heure / couple IP+email - ne confirme jamais si le compte existe.
export async function POST(req: NextRequest) {
  try {
    const { email } = (await req.json().catch(() => ({}))) as { email?: unknown };
    if (typeof email !== 'string' || !EMAIL_RE.test(email) || email.length > 254) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    const ip = (req.headers.get('x-forwarded-for') || 'anon').split(',')[0].trim();
    const key = `pwd_event_${ip}_${email}`.replace(/[^a-zA-Z0-9_@.-]/g, '_').slice(0, 120);
    const allowed = await consumeRateLimit(adminDb, key, Date.now(), { limit: 5, windowMs: 3600_000 });
    if (allowed) {
      const name = email.split('@')[0].replace(/[._-]+/g, ' ').trim() || 'Membre';
      await sendEmailServer({
        to: email,
        subject: 'Votre mot de passe LeOui.net a été modifié',
        html: renderPasswordChangedEmail({ name, email }),
      });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
