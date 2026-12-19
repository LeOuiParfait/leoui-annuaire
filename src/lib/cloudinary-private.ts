// ⚠️ Server-only (utilise CLOUDINARY_API_SECRET). Envois et lectures PRIVÉS (type `authenticated`) :
// jamais d'URL publique ; lecture uniquement via un lien signé à courte durée de vie.
import { createHash } from 'crypto';
import { CLOUDINARY_CLOUD_NAME } from '@/lib/cloudinary-config';

const apiKey = () => process.env.CLOUDINARY_API_KEY || '';
const apiSecret = () => process.env.CLOUDINARY_API_SECRET || '';

export function cloudinaryPrivateConfigured(): boolean {
  return !!(CLOUDINARY_CLOUD_NAME && apiKey() && apiSecret());
}

/** Signature Cloudinary : sha1 des paramètres triés (hors file/cloud_name/resource_type/api_key) + secret. */
export function signParams(params: Record<string, string | number>): string {
  const toSign = Object.keys(params)
    .filter((k) => !['file', 'cloud_name', 'resource_type', 'api_key'].includes(k) && params[k] !== '' && params[k] != null)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return createHash('sha1').update(toSign + apiSecret()).digest('hex');
}

/** Paramètres signés pour un envoi direct navigateur → Cloudinary, en mode privé, dans un dossier imposé. */
export function signedPrivateUpload(folder: string) {
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { folder, timestamp, type: 'authenticated' };
  return {
    url: `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`,
    fields: { ...params, api_key: apiKey(), signature: signParams(params) },
  };
}

/** Lien de téléchargement signé qui expire (défaut 5 min) pour un fichier privé. */
export function privateDownloadUrl(opts: { publicId: string; resourceType: string; format?: string; ttlSeconds?: number }): string {
  const expires_at = Math.floor(Date.now() / 1000) + (opts.ttlSeconds ?? 300);
  const params: Record<string, string | number> = {
    public_id: opts.publicId,
    timestamp: Math.floor(Date.now() / 1000),
    type: 'authenticated',
    expires_at,
    ...(opts.format ? { format: opts.format } : {}),
  };
  const qs = new URLSearchParams({ ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])), api_key: apiKey(), signature: signParams(params) });
  return `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${opts.resourceType}/download?${qs.toString()}`;
}

/** Suppression définitive d'un fichier privé (suppression de profil refusé / RGPD). */
export async function destroyPrivate(publicId: string, resourceType = 'image'): Promise<void> {
  const params = { public_id: publicId, timestamp: Math.floor(Date.now() / 1000), type: 'authenticated', invalidate: 'true' };
  const body = new URLSearchParams({ ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])), api_key: apiKey(), signature: signParams(params) });
  await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${resourceType}/destroy`, { method: 'POST', body });
}
