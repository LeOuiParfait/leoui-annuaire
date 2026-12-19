import { NextResponse } from 'next/server';
import { getVendorVerificationService } from '@/features/vendor-verification/server';

export const dynamic = 'force-dynamic';

/** Tâche planifiée (Vercel Cron) : supprime les dossiers refusés dont le délai de 30 jours est échu. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  return NextResponse.json({ ok: true, ...(await getVendorVerificationService().purgeDue()) });
}
