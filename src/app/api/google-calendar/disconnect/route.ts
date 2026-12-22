import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, errorResponse } from '@/lib/api-auth';
import { getGoogleCalendarService } from '@/features/google-calendar/server';

export const dynamic = 'force-dynamic';

/** POST → déconnecte Google Agenda (supprime connexion + correspondances). */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    await getGoogleCalendarService().disconnect(auth.uid);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
