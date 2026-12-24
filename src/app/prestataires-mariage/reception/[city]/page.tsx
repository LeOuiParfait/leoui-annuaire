import type { Metadata } from 'next';
import VendorsListing from '@/components/vendors/VendorsListing';
import type { LocationSuggestion } from '@/components/CityAutocompleteInput';
import { absoluteUrl, jsonLd, pageMeta } from '@/lib/seo';
import { loadPublicVendors } from '@/lib/public-vendors';
import { categoryMatchValues, RECEPTION_PARENT } from '@/lib/vendor-categories';
import { resolvePlaceSlug, RECEPTION_BASE } from '@/lib/seo-geo';

export const revalidate = 3600;

const placePrep = (type: string, name: string) =>
  type === 'department' ? `dans le département ${name}` : type === 'region' ? `en ${name}` : `à ${name}`;

export async function generateMetadata({ params }: { params: { city: string } }): Promise<Metadata> {
  const place = await resolvePlaceSlug(params.city);
  return pageMeta({
    title: `Réception ${place.name} : domaines, châteaux et salles de mariage`,
    description: `Domaines, châteaux, salles, restaurants et jardins pour votre réception de mariage ${placePrep(place.type, place.name)} : comparez les lieux, photos, tarifs et devis gratuit sur LeOui.net.`,
    path: `${RECEPTION_BASE}/${params.city}`,
  });
}

export default async function ReceptionCityPage({ params }: { params: { city: string } }) {
  const place = await resolvePlaceSlug(params.city);

  let vendors: any[] | undefined;
  try {
    const values = categoryMatchValues(RECEPTION_PARENT).map((c) => c.toLowerCase());
    vendors = (await loadPublicVendors()).vendors.filter((v: any) =>
      values.some((c) => String(v.category).toLowerCase().includes(c)),
    );
  } catch {
    vendors = undefined;
  }

  const initialLocation: LocationSuggestion | null = place.type === 'city'
    ? null
    : {
        type: place.type,
        name: place.name,
        code: place.code || '',
        label: `${place.name} (${place.type === 'department' ? 'département' : 'région'})`,
      };

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Accueil', item: absoluteUrl('/') },
          { '@type': 'ListItem', position: 2, name: 'Lieux de réception', item: absoluteUrl(RECEPTION_BASE) },
          { '@type': 'ListItem', position: 3, name: place.name, item: absoluteUrl(`${RECEPTION_BASE}/${params.city}`) },
        ],
      },
      {
        '@type': 'CollectionPage',
        name: `Lieux de réception pour mariage ${placePrep(place.type, place.name)}`,
        url: absoluteUrl(`${RECEPTION_BASE}/${params.city}`),
        isPartOf: { '@id': absoluteUrl('/#website') },
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <VendorsListing
        initialCategory={RECEPTION_PARENT}
        initialVendors={vendors}
        initialCity={place.name}
        initialLocation={initialLocation}
      />
    </>
  );
}
