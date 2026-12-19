import { NextRequest } from 'next/server';
import { requireVendor, respond } from '@/features/vendor-verification/api';
import { getVendorVerificationService } from '@/features/vendor-verification/server';
import { cloudinaryPrivateConfigured } from '@/lib/cloudinary-private';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return respond(async () => {
    const { uid } = await requireVendor(req);
    return { verification: await getVendorVerificationService().getOrCreate(uid), uploadsEnabled: cloudinaryPrivateConfigured() };
  });
}

/** PUT { company?, registration_type?, rc_pro? } : enregistrement du brouillon. */
export async function PUT(req: NextRequest) {
  return respond(async () => {
    const { uid } = await requireVendor(req);
    const body = await req.json().catch(() => ({}));
    return { verification: await getVendorVerificationService().saveDraft(uid, body) };
  });
}
