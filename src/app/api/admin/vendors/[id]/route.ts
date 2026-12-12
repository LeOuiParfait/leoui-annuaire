/**
 * GET   /api/admin/vendors/[id] : fiche complète (profil, stats, compte, abonnement)
 * PATCH /api/admin/vendors/[id] : modification de n'importe quelle info du profil (liste blanche validée)
 * DELETE /api/admin/vendors/[id] : suppression définitive (compte Auth + toutes les données liées), confirmation par le nom
 */

import { NextRequest } from 'next/server';
import { getBillingAdminService, handle, requireAdmin } from '@/features/billing-admin/server';
import { getVendorAdminService, getVendorErasureService } from '@/features/vendor-admin/server';
import { VendorErasureError } from '@/features/vendor-admin/domain/erasure';
import { NextResponse } from 'next/server';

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

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdmin(req);
    const body = await req.json().catch(() => ({}));
    const report = await getVendorErasureService().erase(params.id, body?.confirm);
    return NextResponse.json({ ok: true, ...report });
  } catch (e) {
    if (e instanceof VendorErasureError) return NextResponse.json({ ok: false, error: e.message }, { status: 400 });
    return handle(async () => { throw e; });
  }
}
