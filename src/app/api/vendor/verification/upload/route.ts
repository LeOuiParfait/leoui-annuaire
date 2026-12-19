import { NextRequest } from 'next/server';
import { requireVendor, respond, verificationFolder } from '@/features/vendor-verification/api';
import { getVendorVerificationService } from '@/features/vendor-verification/server';
import { VerificationError } from '@/features/vendor-verification/domain/types';
import { cloudinaryPrivateConfigured, signedPrivateUpload } from '@/lib/cloudinary-private';

export const dynamic = 'force-dynamic';

/** GET : paramètres signés pour envoyer un justificatif en privé, directement du navigateur vers Cloudinary. */
export async function GET(req: NextRequest) {
  return respond(async () => {
    const { uid } = await requireVendor(req);
    if (!cloudinaryPrivateConfigured()) throw new VerificationError('L’envoi de documents n’est pas encore configuré. Contactez-nous.');
    return signedPrivateUpload(verificationFolder(uid));
  });
}

/** POST { kind, public_id, resource_type, format, original_name } : rattache le fichier envoyé au dossier. */
export async function POST(req: NextRequest) {
  return respond(async () => {
    const { uid } = await requireVendor(req);
    const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const verification = await getVendorVerificationService().attachDocument(
      uid,
      b.kind,
      {
        public_id: String(b.public_id || ''),
        resource_type: String(b.resource_type || 'image'),
        format: String(b.format || ''),
        original_name: String(b.original_name || '').slice(0, 120),
      },
      verificationFolder(uid),
    );
    return { verification };
  });
}
