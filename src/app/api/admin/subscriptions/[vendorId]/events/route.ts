import { NextRequest } from 'next/server';
import { getBillingAdminService, handle, requireAdmin } from '@/features/billing-admin/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: { vendorId: string } }) {
  return handle(async () => {
    await requireAdmin(req);
    return { events: await getBillingAdminService().listEvents(params.vendorId) };
  });
}
