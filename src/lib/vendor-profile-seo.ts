import { cache } from 'react';
import { admin, adminDb } from '@/lib/firebase-admin';
import { SITE_NAME, absoluteUrl, truncate } from '@/lib/seo';
import { slugifyVendorName, vendorCanonicalPath, vendorParamSlug, vendorParamToId } from '@/lib/vendor-slug';

export const VENDOR_GONE = Symbol('gone');

/**
 * Résout un segment d'URL vers le document vendor.
 * Suffixe long -> id Firestore / uid direct ; suffixe court (id4) -> requête
 * par préfixe sur documentId, désambiguïsée par le slug du nom si présent.
 */
export async function resolveVendorSnap(param: string): Promise<any | null> {
  const suffix = vendorParamToId(param);
  if (!suffix) return null;
  try {
    if (suffix.length >= 8) {
      const snap = await adminDb.collection('vendors').doc(suffix).get();
      if (snap.exists) return snap;
      const [byUid, byLegacyId] = await Promise.all([
        adminDb.collection('vendors').where('uid', '==', suffix).limit(1).get(),
        adminDb.collection('vendors').where('id', '==', suffix).limit(1).get(),
      ]);
      return byUid.docs[0] || byLegacyId.docs[0] || null;
    }
    const prefixSnap = await adminDb
      .collection('vendors')
      .where(admin.firestore.FieldPath.documentId(), '>=', suffix)
      .where(admin.firestore.FieldPath.documentId(), '<=', suffix + '')
      .limit(10)
      .get();
    if (prefixSnap.empty) return null;
    const slugPart = vendorParamSlug(param);
    if (slugPart) {
      const byName = prefixSnap.docs.find((d) => slugifyVendorName((d.data() as any)?.name || '') === slugPart);
      if (byName) return byName;
    }
    return prefixSnap.docs[0];
  } catch {
    return null;
  }
}

/** Charge une fiche publique depuis un segment d'URL. null = erreur, VENDOR_GONE = absente/inactive. */
export const loadPublicVendor = cache(async (param: string): Promise<any | null | typeof VENDOR_GONE> => {
  try {
    const snap = await resolveVendorSnap(param);
    if (!snap || !snap.exists) return VENDOR_GONE;
    const v = snap.data() || {};
    if (!v.name || v.status === 'inactive') return VENDOR_GONE;
    return { ...v, id: snap.id };
  } catch {
    return null;
  }
});

export const vendorImage = (v: any): string | undefined =>
  (Array.isArray(v.images) && v.images[0]) || v.imageUrl || v.photo || undefined;

export function vendorMetaInput(v: any) {
  const where = v.location ? ` à ${v.location}` : '';
  return {
    title: `${v.name}, ${v.category || 'prestataire de mariage'}${where}`,
    description: truncate(
      v.description ||
        `${v.name}, ${v.category || 'prestataire de mariage'}${where}. Consultez les photos, avis et demandez un devis gratuit sur ${SITE_NAME}.`,
    ),
    path: vendorCanonicalPath(v),
  };
}

export function vendorLd(v: any, canonicalPath: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': absoluteUrl(canonicalPath),
    name: v.name,
    url: absoluteUrl(canonicalPath),
    description: truncate(v.description || '', 300) || undefined,
    image: Array.isArray(v.images) && v.images.length ? v.images.slice(0, 5) : vendorImage(v),
    ...(v.category
      ? { additionalType: v.category, makesOffer: { '@type': 'Offer', itemOffered: { '@type': 'Service', name: v.category } } }
      : {}),
    ...(v.location ? { address: { '@type': 'PostalAddress', addressLocality: v.location, addressCountry: 'FR' } } : {}),
    ...(Number(v.reviewCount) > 0 && Number(v.rating) > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Number(v.rating),
            reviewCount: Number(v.reviewCount),
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };
}
