import { NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { errorResponse, requireAuth } from '@/lib/api-auth';

// POST /api/auth/email-verified - utilisateur connecte uniquement.
// Si l'e-mail est bien verifie cote Firebase Auth, la fiche prestataire
// creee en `pending` a l'inscription passe `active` (visible publiquement).
export async function POST(req: Request) {
  try {
    const decoded = await requireAuth(req);
    const authUser = await adminAuth.getUser(decoded.uid);
    if (!authUser.emailVerified) {
      return NextResponse.json({ ok: true, activated: false });
    }

    const vendorRef = adminDb.collection('vendors').doc(decoded.uid);
    const snap = await vendorRef.get();
    if (snap.exists && snap.data()?.status === 'pending') {
      await vendorRef.update({ status: 'active', emailVerifiedAt: new Date().toISOString() });
      return NextResponse.json({ ok: true, activated: true });
    }
    return NextResponse.json({ ok: true, activated: false });
  } catch (e) {
    return errorResponse(e);
  }
}
