import { NextResponse } from 'next/server';
import { errorResponse, requireAuth } from '@/lib/api-auth';
import { getRentalService } from '@/lib/market/server';
import { ValidationError } from '@/lib/market/errors';

export const dynamic = 'force-dynamic';

// PATCH { action: 'accept' | 'decline' (reason?) | 'cancel' | 'complete' }
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const decoded = await requireAuth(req);
    const body = (await req.json().catch(() => ({}))) as { action?: string; reason?: unknown };
    const svc = getRentalService();
    const run = {
      accept: () => svc.accept(decoded.uid, params.id),
      decline: () => svc.decline(decoded.uid, params.id, body.reason),
      cancel: () => svc.cancel(decoded.uid, params.id),
      complete: () => svc.complete(decoded.uid, params.id),
    }[body.action || ''];
    if (!run) throw new ValidationError('Action inconnue', { action: 'accept | decline | cancel | complete' });
    return NextResponse.json({ ok: true, rental: await run() });
  } catch (e) {
    return errorResponse(e);
  }
}
