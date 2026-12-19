import { NextRequest } from 'next/server';
import { handle, requireAdmin } from '@/features/billing-admin/server';
import { getReviewModerationService } from '@/features/review-moderation/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return handle(async () => {
    await requireAdmin(req);
    const s = new URL(req.url).searchParams.get('status');
    const status = s === 'published' || s === 'rejected' ? s : 'pending';
    return { reviews: await getReviewModerationService().list(status) };
  });
}
