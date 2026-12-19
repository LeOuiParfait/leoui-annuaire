import { NextRequest } from 'next/server';
import { requireVendor, respond } from '@/features/vendor-verification/api';
import { getVendorVerificationService } from '@/features/vendor-verification/server';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  return respond(async () => {
    const { uid } = await requireVendor(req);
    return { verification: await getVendorVerificationService().submit(uid) };
  });
}
