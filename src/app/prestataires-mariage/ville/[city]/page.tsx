import type { Metadata } from 'next';
import VendorsListing from '@/components/vendors/VendorsListing';
import type { LocationSuggestion } from '@/components/CityAutocompleteInput';
import { absoluteUrl, jsonLd, pageMeta } from '@/lib/seo';
import { loadPublicVendors } from '@/lib/public-vendors';
import { resolvePlaceSlug, VILLE_BASE } from '@/lib/seo-geo';

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: { city: string } }): Promise<Metadata> {
  const place = await resolvePlaceSlug(params.city);
  const area = place.type === 'department' ? 'département' : place.type === 'region' ? 'région' : null;
  return pageMeta({
    title: `${place.name} : prestataires de mariage`,
    description: `Photographes, traiteurs, lieux de réception, DJ, fleuristes ${area ? `dans le ${area} ` : 'à '}${place.name} : comparez les prestataires de mariage, avis réels, tarifs et devis gratuit sur LeOui.net.`,
    path: `${VILLE_BASE}/${params.city}`,
  });
}

export default async function VillePage({ params }: { params: { city: string } }) {
  const place = await resolvePlaceSlug(params.city);

  let vendors: any[] | undefined;
  try {
    vendors = (await loadPublicVendors()).vendors;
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
    '@type': 'CollectionPage',
    name: `Prestataires de mariage à ${place.name}`,
    url: absoluteUrl(`${VILLE_BASE}/${params.city}`),
    isPartOf: { '@id': absoluteUrl('/#website') },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <VendorsListing initialVendors={vendors} initialCity={place.name} initialLocation={initialLocation} />
    </>
  );
}
