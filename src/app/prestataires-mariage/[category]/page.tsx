import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import VendorsListing from '@/components/vendors/VendorsListing';
import SeoExtras from '@/components/seo/SeoExtras';
import { absoluteUrl, jsonLd, pageMeta } from '@/lib/seo';
import { categoryFaq } from '@/lib/seo-faq';
import { citiesOf, loadLandingVendors, vendorsForCategory } from '@/lib/seo-landing';
import { loadPublicVendors } from '@/lib/public-vendors';
import { CATEGORY_SLUGS, LISTING_BASE, categoryFromSlug } from '@/lib/vendor-slugs';
import { vendorCanonicalPath } from '@/lib/vendor-slug';
import { categoryMatchValues } from '@/lib/vendor-categories';

export async function generateMetadata({ params }: { params: { category: string } }): Promise<Metadata> {
  const category = categoryFromSlug(params.category);
  if (!category) return { title: 'Page introuvable', robots: { index: false, follow: false } };
  const vendors = vendorsForCategory(await loadLandingVendors(), category);
  const base = pageMeta({
    title: `${category} : prestataires vérifiés en France`,
    description: `Comparez ${vendors.length > 1 ? `${vendors.length} prestataires` : 'les prestataires'} ${category.toLowerCase()} partout en France : avis réels, photos, tarifs et devis gratuit sur LeOui.net.`,
    path: `${LISTING_BASE}/${params.category}`,
  });
  return vendors.length === 0 ? { ...base, robots: { index: false, follow: true } } : base;
}

export default async function CategoryPage({ params }: { params: { category: string } }) {
  const category = categoryFromSlug(params.category);
  if (!category) notFound();

  const landing = vendorsForCategory(await loadLandingVendors(), category);
  const cities = citiesOf(landing);

  let vendors: any[] | undefined;
  try {
    const values = categoryMatchValues(category).map((c) => c.toLowerCase());
    vendors = (await loadPublicVendors()).vendors.filter((v: any) => values.some((c) => String(v.category).toLowerCase().includes(c)));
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
          { '@type': 'ListItem', position: 3, name: category, item: absoluteUrl(`${LISTING_BASE}/${params.category}`) },
        ],
      },
      {
        '@type': 'ItemList',
        name: `${category} en France`,
        itemListElement: landing.slice(0, 30).map((v, i) => ({ '@type': 'ListItem', position: i + 1, url: absoluteUrl(vendorCanonicalPath(v)), name: v.name })),
      },
    ],
  };

  const groups = [
    { title: `${category} par ville`, links: cities.map((c) => ({ label: `${category} à ${c.name}`, href: `${LISTING_BASE}/${params.category}/${c.slug}` })) },
    { title: 'Autres métiers du mariage', links: CATEGORY_SLUGS.filter((c) => c.slug !== params.category).slice(0, 14).map((c) => ({ label: c.name, href: `${LISTING_BASE}/${c.slug}` })) },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <VendorsListing
        initialCategory={category}
        initialVendors={vendors}
        belowContent={<SeoExtras faqTitle={`${category} : vos questions`} faq={categoryFaq(category, landing)} groups={groups} />}
      />
    </>
  );
}
