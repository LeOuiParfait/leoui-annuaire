import { NextResponse } from 'next/server';
import { getBillingAdminService } from '@/features/billing-admin/server';

export const dynamic = 'force-dynamic';

/** Tâche planifiée (Vercel Cron) : rappels J-3 et fin des accès offerts (essais + formules offertes). */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const result = await getBillingAdminService().processGrants();
  return NextResponse.json({ ok: true, ...result });
}
