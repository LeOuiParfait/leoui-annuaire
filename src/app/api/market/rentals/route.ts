import { NextResponse } from 'next/server';
import { errorResponse, requireAuth } from '@/lib/api-auth';
import { getRentalService } from '@/lib/market/server';

export const dynamic = 'force-dynamic';

// GET /api/market/rentals : mes demandes reçues (en tant que propriétaire) et envoyées (en tant que locataire)
export async function GET(req: Request) {
  try {
    const decoded = await requireAuth(req);
    return NextResponse.json({ ok: true, ...(await getRentalService().listMine(decoded.uid)) });
  } catch (e) {
    return errorResponse(e);
  }
}

// POST /api/market/rentals { listing_id, start_date, end_date, message } : demande de location
export async function POST(req: Request) {
  try {
    const decoded = await requireAuth(req);
    const body = await req.json().catch(() => ({}));
    const name = decoded.name || decoded.email?.split('@')[0] || 'Un membre LeOui Market';
    const rental = await getRentalService().request(decoded.uid, String(name), body);
    return NextResponse.json({ ok: true, rental }, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
