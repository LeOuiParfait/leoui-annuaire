import { NextResponse } from 'next/server';
import { errorResponse } from '@/lib/api-auth';
import { getRentalService } from '@/lib/market/server';

export const dynamic = 'force-dynamic';

// GET /api/market/listings/[id]/availability : périodes déjà réservées (public, sans donnée personnelle)
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    return NextResponse.json({ ok: true, blocked: await getRentalService().blockedRanges(params.id) });
  } catch (e) {
    return errorResponse(e);
  }
}
