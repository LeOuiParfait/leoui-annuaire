import { NextRequest } from 'next/server';
import { requireAdmin } from '@/features/billing-admin/server';
import { respond } from '@/features/vendor-verification/api';
import { getVendorVerificationService } from '@/features/vendor-verification/server';
import type { VerificationStatus } from '@/features/vendor-verification/domain/types';

export const dynamic = 'force-dynamic';

const GROUPS: Record<string, VerificationStatus[]> = {
  submitted: ['submitted'],
  changes_requested: ['changes_requested', 'incomplete'],
  closed: ['validated', 'rejected'],
};

export async function GET(req: NextRequest) {
  return respond(async () => {
    await requireAdmin(req);
    const g = new URL(req.url).searchParams.get('group') || 'submitted';
    return { items: await getVendorVerificationService().list(GROUPS[g] ?? GROUPS.submitted) };
  });
}
