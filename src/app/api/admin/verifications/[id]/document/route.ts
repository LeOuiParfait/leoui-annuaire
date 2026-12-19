import { NextRequest } from 'next/server';
import { requireAdmin } from '@/features/billing-admin/server';
import { respond } from '@/features/vendor-verification/api';
import { getVendorVerificationService } from '@/features/vendor-verification/server';
import { VerificationError } from '@/features/vendor-verification/domain/types';
import { isDocKind } from '@/features/vendor-verification/domain/rules';
import { privateDownloadUrl } from '@/lib/cloudinary-private';

export const dynamic = 'force-dynamic';

/** GET ?kind=identity|registration|insurance : lien signé valable 5 minutes, pour afficher le document dans l'admin. */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  return respond(async () => {
    await requireAdmin(req);
    const kind = new URL(req.url).searchParams.get('kind');
    if (!isDocKind(kind)) throw new VerificationError('Type de document inconnu.');
    const { verification } = await getVendorVerificationService().detail(params.id);
    const doc = verification.documents[kind];
    if (!doc) throw new VerificationError('Document non fourni.');
    return {
      url: privateDownloadUrl({ publicId: doc.public_id, resourceType: doc.resource_type, format: doc.format || undefined, ttlSeconds: 300 }),
      format: doc.format,
      name: doc.original_name,
    };
  });
}
