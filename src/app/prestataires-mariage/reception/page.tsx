import type { Metadata } from 'next';
import VendorsListing from '@/components/vendors/VendorsListing';
import SeoExtras from '@/components/seo/SeoExtras';
import { absoluteUrl, jsonLd, pageMeta } from '@/lib/seo';
import { loadPublicVendors } from '@/lib/public-vendors';
import { LISTING_BASE } from '@/lib/vendor-slugs';
import { categoryMatchValues, RECEPTION_PARENT } from '@/lib/vendor-categories';
import { RECEPTION_BASE, SEO_DEPARTMENT_GROUPS, receptionHref } from '@/lib/seo-geo';

export const revalidate = 3600;

export const metadata: Metadata = pageMeta({
  title: 'Lieux de réception : domaines, châteaux et salles de mariage en France',
  description:
    'Domaines, châteaux, salles, restaurants, hôtels et jardins pour votre réception de mariage : comparez les lieux de réception, photos, tarifs et devis gratuit sur LeOui.net.',
  path: RECEPTION_BASE,
});

export default async function ReceptionPage() {
  let vendors: any[] | undefined;
  try {
    const values = categoryMatchValues(RECEPTION_PARENT).map((c) => c.toLowerCase());
    vendors = (await loadPublicVendors()).vendors.filter((v: any) =>
      values.some((c) => String(v.category).toLowerCase().includes(c)),
    );
  } catch {
    vendors = undefined;
  }

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Accueil', item: absoluteUrl('/') },
          { '@type': 'ListItem', position: 2, name: 'Prestataires de mariage', item: absoluteUrl(LISTING_BASE) },
          { '@type': 'ListItem', position: 3, name: 'Lieux de réception', item: absoluteUrl(RECEPTION_BASE) },
        ],
      },
      { '@type': 'CollectionPage', name: 'Lieux de réception pour mariage en France', url: absoluteUrl(RECEPTION_BASE) },
    ],
  };

  const groups = SEO_DEPARTMENT_GROUPS.map((g) => ({
    title: `Réception — ${g.region}`,
    links: g.links.map((l) => ({ label: l.label, href: receptionHref(l.city) })),
  }));

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <VendorsListing
        initialCategory={RECEPTION_PARENT}
        initialVendors={vendors}
        belowContent={<SeoExtras groups={groups} />}
      />
    </>
  );
}
