import { NextRequest } from 'next/server';
import { getBillingAdminService, handle, requireAdmin } from '@/features/billing-admin/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return handle(async () => {
    await requireAdmin(req);
    return { vendors: await getBillingAdminService().searchVendors(req.nextUrl.searchParams.get('q') || '') };
  });
}
