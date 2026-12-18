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

/** Avis publiés d'un prestataire (pour le JSON-LD). Best-effort : [] en cas d'erreur. */
export const loadVendorReviewsForSeo = cache(async (vendorId: string): Promise<any[]> => {
  try {
    const snap = await adminDb.collection('reviews').where('vendor_id', '==', vendorId).get();
    return snap.docs
      .map((d) => d.data() as any)
      .filter((r) => r.status !== 'pending' && Number(r.rating) >= 1 && Number(r.rating) <= 5)
      .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
  } catch {
    return [];
  }
});

const asUrl = (v?: string) => {
  const t = String(v || '').trim();
  if (!t) return null;
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
};

export function vendorLd(v: any, canonicalPath: string, reviews: any[] = []) {
  const url = absoluteUrl(canonicalPath);
  const count = reviews.length || Number(v.reviewCount) || 0;
  const avg = reviews.length
    ? reviews.reduce((sum, r) => sum + Number(r.rating), 0) / reviews.length
    : Number(v.rating) || 0;
  const instagram = String(v.instagram || '').replace('@', '').trim();
  const sameAs = [asUrl(v.website), instagram ? `https://www.instagram.com/${instagram}` : null, asUrl(v.linkedin)].filter(Boolean);
  const city = v.location ? String(v.location).split(',')[0].trim() : '';
  const images = Array.isArray(v.images) ? v.images.filter(Boolean) : [];

  const business = {
    '@type': 'LocalBusiness',
    '@id': `${url}#business`,
    name: v.name,
    url,
    description: truncate(v.description || '', 300) || undefined,
    image: images.length ? images.slice(0, 5) : vendorImage(v),
    ...(sameAs.length ? { sameAs } : {}),
    ...(v.startingPrice ? { priceRange: `À partir de ${v.startingPrice}` } : {}),
    ...(v.category
      ? { additionalType: v.category, makesOffer: { '@type': 'Offer', itemOffered: { '@type': 'Service', name: v.category } } }
      : {}),
    ...(v.location
      ? {
          address: { '@type': 'PostalAddress', addressLocality: city || v.location, addressCountry: 'FR' },
          areaServed: { '@type': 'City', name: city || v.location },
        }
      : {}),
    ...(count > 0 && avg > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Math.round(avg * 10) / 10,
            reviewCount: count,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    ...(reviews.length
      ? {
          review: reviews.slice(0, 10).map((r) => ({
            '@type': 'Review',
            author: { '@type': 'Person', name: String(r.client_name || 'Client LeOui.net') },
            reviewRating: { '@type': 'Rating', ratingValue: Number(r.rating), bestRating: 5, worstRating: 1 },
            ...(r.comment ? { reviewBody: truncate(String(r.comment), 500) } : {}),
            ...(r.created_at && !isNaN(Date.parse(r.created_at)) ? { datePublished: String(r.created_at).slice(0, 10) } : {}),
          })),
        }
      : {}),
  };

  const crumbs = [
    { name: 'Accueil', path: '/' },
    { name: 'Prestataires de mariage', path: '/prestataires-mariage' },
    ...(v.category ? [{ name: String(v.category), path: canonicalPath.split('/').slice(0, 3).join('/') }] : []),
    { name: String(v.name), path: canonicalPath },
  ];

  return {
    '@context': 'https://schema.org',
    '@graph': [
      business,
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: `${v.name}, ${v.category || 'prestataire de mariage'}${v.location ? ` à ${v.location}` : ''}`,
        inLanguage: 'fr-FR',
        isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: absoluteUrl('/') },
        about: { '@id': `${url}#business` },
        primaryImageOfPage: images[0] ? { '@type': 'ImageObject', url: images[0] } : undefined,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: absoluteUrl(c.path) })),
      },
    ],
  };
}
