import { NextResponse } from 'next/server';
import { loadPublicVendors } from '@/lib/public-vendors';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { vendors, cities } = await loadPublicVendors();
    return NextResponse.json({ ok: true, vendors, cities });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || String(e), vendors: [], cities: [] }, { status: 500 });
  }
}
