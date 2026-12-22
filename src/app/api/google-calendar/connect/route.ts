import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, errorResponse } from '@/lib/api-auth';
import { getGoogleCalendarService } from '@/features/google-calendar/server';

export const dynamic = 'force-dynamic';

/** POST → { ok, url } : URL d'autorisation Google pour l'utilisateur courant. */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    const body = await req.json().catch(() => ({}));
    const url = await getGoogleCalendarService().connectUrl(auth.uid, typeof body?.back === 'string' ? body.back : '/');
    return NextResponse.json({ ok: true, url });
  } catch (e) {
    return errorResponse(e);
  }
}
