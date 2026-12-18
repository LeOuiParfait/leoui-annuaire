import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import VendorsListing from '@/components/vendors/VendorsListing';
import SeoExtras from '@/components/seo/SeoExtras';
import VendorProfilePageClient from '@/components/VendorProfilePageClient';
import { absoluteUrl, jsonLd, pageMeta, truncate } from '@/lib/seo';
import { categoryFaq } from '@/lib/seo-faq';
import { citiesOf, loadLandingVendors, vendorsForCategory } from '@/lib/seo-landing';
import { loadPublicVendors } from '@/lib/public-vendors';
import { LISTING_BASE, categoryFromSlug, slugify } from '@/lib/vendor-slugs';
import { isVendorSegment, vendorCanonicalPath } from '@/lib/vendor-slug';
import { VENDOR_GONE, loadPublicVendor, loadVendorReviewsForSeo, vendorLd, vendorMetaInput } from '@/lib/vendor-profile-seo';
import { categoryMatchValues } from '@/lib/vendor-categories';

export const revalidate = 3600;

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
  // Segment "<nom>--<id4>" => fiche prestataire, pas une ville
  if (isVendorSegment(params.city)) {
    const found = await loadPublicVendor(params.city);
    const v = found === VENDOR_GONE ? null : found;
    if (!v) return { title: 'Prestataire introuvable', robots: { index: false, follow: false } };
    return pageMeta(vendorMetaInput(v));
  }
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
  // Fiche prestataire : /prestataires-mariage/<cat>/<nom>--<id4>
  if (isVendorSegment(params.city)) {
    const found = await loadPublicVendor(params.city);
    if (!found || found === VENDOR_GONE) notFound();
    const canonical = vendorCanonicalPath(found);
    if (`${LISTING_BASE}/${params.category}/${params.city}` !== canonical) permanentRedirect(canonical);
    const ld = vendorLd(found, canonical, await loadVendorReviewsForSeo(found.id));
    return (
      <>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
        <div className="sr-only">
          <h1>{`${found.name}, ${found.category || 'prestataire de mariage'}${found.location ? ` à ${found.location}` : ''}`}</h1>
          {found.description && <p>{truncate(found.description, 400)}</p>}
        </div>
        <VendorProfilePageClient routeParam={params.city} />
      </>
    );
  }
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
        itemListElement: inCity.slice(0, 30).map((v, i) => ({ '@type': 'ListItem', position: i + 1, url: absoluteUrl(vendorCanonicalPath(v)), name: v.name })),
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
