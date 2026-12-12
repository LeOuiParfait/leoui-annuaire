import { NextRequest } from 'next/server';
import { getBillingAdminService, handle, requireAdmin } from '@/features/billing-admin/server';

export const dynamic = 'force-dynamic';

/** GET ?days=10&bill=1 : aperçu sans modification. POST : applique la prolongation. */
export async function GET(req: NextRequest, { params }: { params: { vendorId: string } }) {
  return handle(async () => {
    await requireAdmin(req);
    const q = req.nextUrl.searchParams;
    return { quote: await getBillingAdminService().quote(params.vendorId, q.get('days'), q.get('bill') === '1') };
  });
}

export async function POST(req: NextRequest, { params }: { params: { vendorId: string } }) {
  return handle(async () => {
    const admin = await requireAdmin(req);
    const { days, billExtraDays } = (await req.json()) as { days?: number; billExtraDays?: boolean };
    return getBillingAdminService().extend(admin.uid, params.vendorId, days, Boolean(billExtraDays));
  });
}
