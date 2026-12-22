import { NextRequest, NextResponse } from 'next/server';
import { getGoogleCalendarService } from '@/features/google-calendar/server';
import { GoogleCalendarError } from '@/features/google-calendar/domain/types';

export const dynamic = 'force-dynamic';

/** GET /api/google-calendar/callback?code&state — retour OAuth Google. */
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const base = process.env.NEXT_PUBLIC_APP_URL || url.origin;
  let back = '/';
  const dest = (suffix: string) => NextResponse.redirect(`${base}${back}${back.includes('?') ? '&' : '?'}${suffix}`);

  if (!code || !state) return dest('gcal=error');
  try {
    back = await getGoogleCalendarService().handleCallback(state, code);
    return dest('gcal=connected');
  } catch (e) {
    const code2 = e instanceof GoogleCalendarError ? e.code : 'error';
    return dest(`gcal=${code2}`);
  }
}
