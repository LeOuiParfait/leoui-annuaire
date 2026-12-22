import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, errorResponse } from '@/lib/api-auth';
import { getGoogleCalendarService } from '@/features/google-calendar/server';
import { GoogleCalendarError } from '@/features/google-calendar/domain/types';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** POST → synchronise les événements LeOui de l'utilisateur vers son agenda Google. */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    const result = await getGoogleCalendarService().sync(auth.uid);
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    if (e instanceof GoogleCalendarError && e.code === 'not_connected') {
      return NextResponse.json({ ok: true, skipped: true }); // non connecté : no-op silencieux
    }
    return errorResponse(e);
  }
}
