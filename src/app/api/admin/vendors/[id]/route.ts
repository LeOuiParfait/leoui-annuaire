/**
 * GET   /api/admin/vendors/[id] : fiche complète (profil, stats, compte, abonnement)
 * PATCH /api/admin/vendors/[id] : modification de n'importe quelle info du profil (liste blanche validée)
 */

import { NextRequest } from 'next/server';
import { getBillingAdminService, handle, requireAdmin } from '@/features/billing-admin/server';
import { getVendorAdminService } from '@/features/vendor-admin/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  return handle(async () => {
    await requireAdmin(req);
    const detail = await getVendorAdminService().getDetail(params.id);
    const subscription = await getBillingAdminService().getSubscriber(params.id);
    return { ...detail, subscription };
  });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  return handle(async () => {
    await requireAdmin(req);
    const body = await req.json().catch(() => null);
    return getVendorAdminService().updateProfile(params.id, body);
  });
}
