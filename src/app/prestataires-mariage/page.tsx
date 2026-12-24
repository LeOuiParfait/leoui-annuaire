import type { Metadata } from 'next';
import { permanentRedirect } from 'next/navigation';
import VendorsListing from '@/components/vendors/VendorsListing';
import SeoExtras from '@/components/seo/SeoExtras';
import { jsonLd, absoluteUrl, pageMeta } from '@/lib/seo';
import { loadPublicVendors } from '@/lib/public-vendors';
import { CATEGORY_SLUGS, LISTING_BASE } from '@/lib/vendor-slugs';
import { villeHref } from '@/lib/seo-geo';
import { VENDOR_CATEGORY_GROUPS } from '@/lib/vendor-categories';

export const revalidate = 3600;

export const metadata: Metadata = pageMeta({
  title: 'Prestataires de mariage en France',
  description:
    'Comparez les prestataires de mariage partout en France : photographes, traiteurs, lieux de réception, DJ, fleuristes. Avis réels, tarifs et devis gratuit sur LeOui.net.',
  path: LISTING_BASE,
});

export default async function PrestatairesPage({ searchParams }: { searchParams: { city?: string; cat?: string; q?: string } }) {
  // Anciennes URLs ?city=X → landing SEO /ville/x (canonicalisation)
  const city = searchParams?.city?.trim();
  if (city) {
    const rest = new URLSearchParams();
    if (searchParams.cat) rest.set('cat', searchParams.cat);
    if (searchParams.q) rest.set('q', searchParams.q);
    const qs = rest.toString();
    permanentRedirect(`${villeHref(city)}${qs ? `?${qs}` : ''}`);
  }
  let vendors: any[] | undefined;
  try {
    vendors = (await loadPublicVendors()).vendors;
  } catch {
    vendors = undefined;
  }

  const groups = [
    {
      title: 'Parcourir par métier',
      links: VENDOR_CATEGORY_GROUPS.flatMap((g) => g.items)
        .map((name) => CATEGORY_SLUGS.find((c) => c.name === name))
        .filter((c): c is { name: string; slug: string } => Boolean(c))
        .map((c) => ({ label: c.name, href: `${LISTING_BASE}/${c.slug}` })),
    },
  ];

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Prestataires de mariage',
    url: absoluteUrl(LISTING_BASE),
    isPartOf: { '@id': absoluteUrl('/#website') },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <VendorsListing initialVendors={vendors} belowContent={<SeoExtras groups={groups} />} />
    </>
  );
}
