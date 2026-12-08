import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import VendorsListing from '@/components/vendors/VendorsListing';
import SeoExtras from '@/components/seo/SeoExtras';
import { absoluteUrl, jsonLd, pageMeta } from '@/lib/seo';
import { categoryFaq } from '@/lib/seo-faq';
import { citiesOf, loadLandingVendors, vendorsForCategory } from '@/lib/seo-landing';
import { loadPublicVendors } from '@/lib/public-vendors';
import { LISTING_BASE, categoryFromSlug, slugify } from '@/lib/vendor-slugs';
import { categoryMatchValues } from '@/lib/vendor-categories';

async function resolve(categorySlug: string, citySlug: string) {
  const category = categoryFromSlug(categorySlug);
  if (!category) return null;
  const inCategory = vendorsForCategory(await loadLandingVendors(), category);
  const cities = citiesOf(inCategory);
  const city = cities.find((c) => c.slug === citySlug);
  const vendors = inCategory.filter((v) => slugify(v.city) === citySlug);
  const cityName = city?.name ?? citySlug.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
  return { category, vendors, cityName, otherCities: cities.filter((c) => c.slug !== citySlug) };
}

export async function generateMetadata({ params }: { params: { category: string; city: string } }): Promise<Metadata> {
  const r = await resolve(params.category, params.city);
  if (!r) return { title: 'Page introuvable', robots: { index: false, follow: false } };
  const base = pageMeta({
    title: `${r.category} à ${r.cityName} : prestataires et tarifs`,
    description: `${r.vendors.length > 1 ? `${r.vendors.length} prestataires` : 'Prestataires'} ${r.category.toLowerCase()} à ${r.cityName} : avis de couples, photos, tarifs et devis gratuit sur LeOui.net.`,
    path: `${LISTING_BASE}/${params.category}/${params.city}`,
  });
  return r.vendors.length === 0 ? { ...base, robots: { index: false, follow: true } } : base;
}

export default async function CityPage({ params }: { params: { category: string; city: string } }) {
  const r = await resolve(params.category, params.city);
  if (!r) notFound();
  const { category, vendors: inCity, cityName, otherCities } = r;
  const path = `${LISTING_BASE}/${params.category}/${params.city}`;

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
          { '@type': 'ListItem', position: 2, name: category, item: absoluteUrl(`${LISTING_BASE}/${params.category}`) },
          { '@type': 'ListItem', position: 3, name: cityName, item: absoluteUrl(path) },
        ],
      },
      {
        '@type': 'ItemList',
        name: `${category} à ${cityName}`,
        itemListElement: inCity.slice(0, 30).map((v, i) => ({ '@type': 'ListItem', position: i + 1, url: absoluteUrl(`/vendors/${v.id}`), name: v.name })),
      },
    ],
  };

  const groups = [
    { title: `${category} dans d'autres villes`, links: otherCities.map((c) => ({ label: `${category} à ${c.name}`, href: `${LISTING_BASE}/${params.category}/${c.slug}` })) },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <VendorsListing
        initialCategory={category}
        initialCity={cityName}
        initialVendors={vendors}
        belowContent={<SeoExtras faqTitle={`${category} à ${cityName} : vos questions`} faq={categoryFaq(category, inCity, cityName)} groups={groups} />}
      />
    </>
  );
}
