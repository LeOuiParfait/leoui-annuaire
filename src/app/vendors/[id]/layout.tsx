import type { Metadata } from 'next';
import { cache } from 'react';
import { adminDb } from '@/lib/firebase-admin';
import { SITE_NAME, absoluteUrl, jsonLd, pageMeta, truncate } from '@/lib/seo';

const loadVendor = cache(async (rawId: string): Promise<any | null> => {
  try {
    let snap: any = await adminDb.collection('vendors').doc(rawId).get();
    if (!snap.exists) {
      const byUid = await adminDb.collection('vendors').where('uid', '==', rawId).limit(1).get();
      snap = byUid.docs[0];
    }
    if (!snap || !snap.exists) return null;
    const v = snap.data() || {};
    if (!v.name || v.status === 'inactive') return null;
    return { ...v, id: snap.id };
  } catch {
    return null;
  }
});

const vendorImage = (v: any): string | undefined =>
  (Array.isArray(v.images) && v.images[0]) || v.imageUrl || v.photo || undefined;

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const v = await loadVendor(params.id);
  if (!v) return { title: 'Prestataire introuvable', robots: { index: false, follow: false } };
  const where = v.location ? ` à ${v.location}` : '';
  const title = `${v.name}, ${v.category || 'prestataire de mariage'}${where}`;
  const description = truncate(
    v.description || `${v.name}, ${v.category || 'prestataire de mariage'}${where}. Consultez les photos, avis et demandez un devis gratuit sur ${SITE_NAME}.`,
  );
  return pageMeta({ title, description, path: `/vendors/${params.id}` });
}

export default async function VendorLayout({ children, params }: { children: React.ReactNode; params: { id: string } }) {
  const v = await loadVendor(params.id);
  const ld = v && {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': absoluteUrl(`/vendors/${params.id}`),
    name: v.name,
    url: absoluteUrl(`/vendors/${params.id}`),
    description: truncate(v.description || '', 300) || undefined,
    image: Array.isArray(v.images) && v.images.length ? v.images.slice(0, 5) : vendorImage(v),
    ...(v.category ? { additionalType: v.category, makesOffer: { '@type': 'Offer', itemOffered: { '@type': 'Service', name: v.category } } } : {}),
    ...(v.location ? { address: { '@type': 'PostalAddress', addressLocality: v.location, addressCountry: 'FR' } } : {}),
    ...(Number(v.reviewCount) > 0 && Number(v.rating) > 0
      ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: Number(v.rating), reviewCount: Number(v.reviewCount), bestRating: 5, worstRating: 1 } }
      : {}),
  };
  return (
    <>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />}
      {v && (
        <div className="sr-only">
          <h1>{`${v.name}, ${v.category || 'prestataire de mariage'}${v.location ? ` à ${v.location}` : ''}`}</h1>
          {v.description && <p>{truncate(v.description, 400)}</p>}
        </div>
      )}
      {children}
    </>
  );
}
