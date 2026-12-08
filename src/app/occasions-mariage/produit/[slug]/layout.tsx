import type { Metadata } from 'next';
import { cache } from 'react';
import { adminDb } from '@/lib/firebase-admin';
import { absoluteUrl, jsonLd, pageMeta, truncate } from '@/lib/seo';

const CONDITIONS: Record<string, string> = {
  neuf: 'https://schema.org/NewCondition',
  comme_neuf: 'https://schema.org/UsedCondition',
  bon_etat: 'https://schema.org/UsedCondition',
  usage: 'https://schema.org/UsedCondition',
};

const loadListing = cache(async (key: string): Promise<any | null> => {
  try {
    const bySlug = await adminDb.collection('market_listings').where('slug', '==', key).limit(1).get();
    const snap: any = bySlug.docs[0] || (await adminDb.collection('market_listings').doc(key).get());
    if (!snap || !snap.exists) return null;
    const l = snap.data() || {};
    return ['active', 'reserved', 'sold'].includes(l.status) ? { ...l, id: snap.id } : null;
  } catch {
    return null;
  }
});

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const l = await loadListing(params.slug);
  if (!l) return { title: 'Annonce introuvable', robots: { index: false, follow: false } };
  const price = typeof l.price === 'number' ? `${l.price.toLocaleString('fr-FR')} €` : '';
  return pageMeta({
    title: `${l.title}${price ? `, ${price}` : ''}`,
    description: truncate(l.description || `${l.title} sur LeOui Market, la marketplace du mariage.`),
    path: `/occasions-mariage/produit/${params.slug}`,
  });
}

export default async function ListingLayout({ children, params }: { children: React.ReactNode; params: { slug: string } }) {
  const l = await loadListing(params.slug);
  const ld = l && {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: l.title,
    description: truncate(l.description || '', 300),
    image: Array.isArray(l.images) ? l.images.slice(0, 5) : undefined,
    category: l.category,
    itemCondition: CONDITIONS[l.condition],
    offers: {
      '@type': 'Offer',
      url: absoluteUrl(`/occasions-mariage/produit/${params.slug}`),
      priceCurrency: 'EUR',
      price: l.price,
      availability: l.status === 'sold' ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
    },
  };
  return (
    <>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />}
      {l && (
        <div className="sr-only">
          <h1>{l.title}</h1>
          {l.description && <p>{truncate(l.description, 400)}</p>}
        </div>
      )}
      {children}
    </>
  );
}
