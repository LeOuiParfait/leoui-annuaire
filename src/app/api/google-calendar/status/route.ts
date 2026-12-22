import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, errorResponse } from '@/lib/api-auth';
import { getGoogleCalendarService } from '@/features/google-calendar/server';

export const dynamic = 'force-dynamic';

/** GET → { ok, connected, email?, lastSyncAt? } */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    const status = await getGoogleCalendarService().status(auth.uid);
    return NextResponse.json({ ok: true, ...status });
  } catch (e) {
    return errorResponse(e);
  }
}
