import { NextRequest } from 'next/server';
import { handle, requireAdmin } from '@/features/billing-admin/server';
import { getArticlesAdminService } from '@/features/articles-admin/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return handle(async () => {
    await requireAdmin(req);
    return { articles: await getArticlesAdminService().list() };
  });
}

export async function POST(req: NextRequest) {
  return handle(async () => {
    await requireAdmin(req);
    return getArticlesAdminService().create(await req.json().catch(() => null));
  });
}
