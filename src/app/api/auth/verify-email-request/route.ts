import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { errorResponse, requireAuth } from '@/lib/api-auth';
import { consumeRateLimit } from '@/lib/rate-limit';
import { sendEmailServer } from '@/lib/email.server';
import { renderVerifyEmailEmail } from '@/lib/email-template';
import { SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';

// POST /api/auth/verify-email-request - utilisateur connecté uniquement.
// Envoie NOTRE e-mail de vérification (template + SMTP) avec un lien direct
// vers /reset-password?mode=verifyEmail - jamais la page firebaseapp.com.
export async function POST(req: NextRequest) {
  try {
    const decoded = await requireAuth(req);
    const email = decoded.email;
    if (!email) return NextResponse.json({ ok: false, error: 'Compte sans e-mail' }, { status: 400 });

    const allowed = await consumeRateLimit(adminDb, `verify_email_${decoded.uid}`, Date.now(), { limit: 5, windowMs: 3600_000 });
    if (!allowed) return NextResponse.json({ ok: true });

    const firebaseLink = await adminAuth.generateEmailVerificationLink(email);
    const code = new URL(firebaseLink).searchParams.get('oobCode');
    if (code) {
      const link = `${SITE_URL}/reset-password?mode=verifyEmail&oobCode=${encodeURIComponent(code)}`;
      const name = (decoded.name as string) || email.split('@')[0].replace(/[._-]+/g, ' ').trim() || 'Membre';
      const role = (decoded.role as string) || 'client';
      await sendEmailServer({
        to: email,
        subject: role === 'vendor' || role === 'planner'
          ? 'Activez votre espace prestataire — confirmez votre e-mail'
          : 'Confirmez votre adresse e-mail LeOui.net',
        html: renderVerifyEmailEmail({ name, link, role }),
      });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
