import { NextRequest } from 'next/server';
import { getBillingAdminService, handle, requireAdmin } from '@/features/billing-admin/server';

export async function POST(req: NextRequest, { params }: { params: { vendorId: string } }) {
  return handle(async () => {
    const admin = await requireAdmin(req);
    const { tier, days, entitlements, customPerks } = (await req.json()) as { tier?: string; days?: number; entitlements?: unknown; customPerks?: unknown };
    return getBillingAdminService().grantTrial(admin.uid, params.vendorId, tier, days, { entitlements, customPerks });
  });
}
