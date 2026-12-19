import { NextRequest, NextResponse } from 'next/server';
import { handle, requireAdmin } from '@/features/billing-admin/server';
import { getReviewModerationService } from '@/features/review-moderation/server';
import { ReviewModerationError } from '@/features/review-moderation/domain/types';

export const dynamic = 'force-dynamic';

/** PATCH { action: 'approve' } | { action: 'reject', reason? } : modération d'un avis. */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdmin(req);
    const body = (await req.json().catch(() => ({}))) as { action?: string; reason?: unknown };
    const svc = getReviewModerationService();
    if (body.action === 'approve') return NextResponse.json({ ok: true, review: await svc.approve(params.id) });
    if (body.action === 'reject') return NextResponse.json({ ok: true, review: await svc.reject(params.id, body.reason) });
    return NextResponse.json({ ok: false, error: 'Action inconnue.' }, { status: 400 });
  } catch (e) {
    if (e instanceof ReviewModerationError) return NextResponse.json({ ok: false, error: e.message }, { status: 400 });
    return handle(async () => {
      throw e;
    });
  }
}
