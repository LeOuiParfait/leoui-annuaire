import { NextRequest } from 'next/server';
import { handle, requireAdmin } from '@/features/billing-admin/server';
import { getRankingService } from '@/features/vendor-admin/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return handle(async () => {
    await requireAdmin(req);
    return { vendors: await getRankingService().listVendors() };
  });
}

export async function PUT(req: NextRequest) {
  return handle(async () => {
    await requireAdmin(req);
    const { key, order } = (await req.json().catch(() => ({}))) as { key?: unknown; order?: unknown };
    return getRankingService().saveOrder(key, order);
  });
}

export async function DELETE(req: NextRequest) {
  return handle(async () => {
    await requireAdmin(req);
    const { key } = (await req.json().catch(() => ({}))) as { key?: unknown };
    await getRankingService().reset(key);
    return {};
  });
}
