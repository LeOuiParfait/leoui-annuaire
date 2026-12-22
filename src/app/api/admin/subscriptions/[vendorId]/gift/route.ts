import { NextRequest } from 'next/server';
import { getBillingAdminService, handle, requireAdmin } from '@/features/billing-admin/server';

export async function POST(req: NextRequest, { params }: { params: { vendorId: string } }) {
  return handle(async () => {
    const admin = await requireAdmin(req);
    const { tier, months, entitlements, customPerks } = (await req.json()) as { tier?: string; months?: number | null; entitlements?: unknown; customPerks?: unknown };
    return getBillingAdminService().grantGift(admin.uid, params.vendorId, tier, months ?? null, { entitlements, customPerks });
  });
}
