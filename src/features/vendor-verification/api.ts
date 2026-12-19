import { NextResponse } from 'next/server';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { errorResponse, requireAuth } from '@/lib/api-auth';
import { ForbiddenError } from '@/lib/market/errors';
import { VerificationError } from './domain/types';

/** Dossier de vérification : réservé aux comptes prestataire (ou organisateur). */
export async function requireVendor(req: Request): Promise<DecodedIdToken> {
  const decoded = await requireAuth(req);
  if (decoded.role !== 'vendor' && decoded.role !== 'planner') throw new ForbiddenError('Réservé aux professionnels');
  return decoded;
}

/** Enveloppe commune : erreurs métier → 400 lisible, le reste → errorResponse. */
export async function respond(fn: () => Promise<Record<string, unknown>>): Promise<NextResponse> {
  try {
    return NextResponse.json({ ok: true, ...(await fn()) });
  } catch (e) {
    if (e instanceof VerificationError) return NextResponse.json({ ok: false, error: e.message }, { status: 400 });
    return errorResponse(e);
  }
}

/** Dossier privé Cloudinary d'un prestataire. */
export const verificationFolder = (uid: string) => `leoui_private/verifications/${uid}`;
