import { NextRequest } from 'next/server';
import { handle, requireAdmin } from '@/features/billing-admin/server';
import { getArticlesAdminService } from '@/features/articles-admin/server';
import { ValidationError } from '@/lib/market/errors';

export const dynamic = 'force-dynamic';
type Ctx = { params: { id: string } };

export async function GET(req: NextRequest, { params }: Ctx) {
  return handle(async () => {
    await requireAdmin(req);
    return { article: await getArticlesAdminService().get(params.id) };
  });
}

export async function PUT(req: NextRequest, { params }: Ctx) {
  return handle(async () => {
    await requireAdmin(req);
    return getArticlesAdminService().update(params.id, await req.json().catch(() => null));
  });
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  return handle(async () => {
    await requireAdmin(req);
    const { status } = (await req.json().catch(() => ({}))) as { status?: string };
    if (status !== 'published' && status !== 'draft') throw new ValidationError('Statut invalide');
    await getArticlesAdminService().setStatus(params.id, status);
    return {};
  });
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  return handle(async () => {
    await requireAdmin(req);
    await getArticlesAdminService().remove(params.id);
    return {};
  });
}
