import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import LandingView from '@/components/seo/LandingView';
import { absoluteUrl, jsonLd, pageMeta } from '@/lib/seo';
import { categoryFromSlug, citiesOf, loadLandingVendors, slugify, vendorsForCategory } from '@/lib/seo-landing';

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
    path: `/prestataires-mariage/${params.category}/${params.city}`,
  });
  return r.vendors.length === 0 ? { ...base, robots: { index: false, follow: true } } : base;
}

export default async function CityLanding({ params }: { params: { category: string; city: string } }) {
  const r = await resolve(params.category, params.city);
  if (!r) notFound();
  const { category, vendors, cityName, otherCities } = r;
  const path = `/prestataires-mariage/${params.category}/${params.city}`;

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Accueil', item: absoluteUrl('/') },
          { '@type': 'ListItem', position: 2, name: category, item: absoluteUrl(`/prestataires-mariage/${params.category}`) },
          { '@type': 'ListItem', position: 3, name: cityName, item: absoluteUrl(path) },
        ],
      },
      {
        '@type': 'ItemList',
        name: `${category} à ${cityName}`,
        itemListElement: vendors.slice(0, 30).map((v, i) => ({ '@type': 'ListItem', position: i + 1, url: absoluteUrl(`/vendors/${v.id}`), name: v.name })),
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <LandingView
        h1={`${category} à ${cityName}`}
        intro={`Trouvez votre prestataire ${category.toLowerCase()} à ${cityName} et ses environs. Photos, avis de couples et tarifs : comparez, puis demandez un devis gratuit sur LeOui.net.`}
        vendors={vendors}
        breadcrumb={[{ name: 'Accueil', href: '/' }, { name: category, href: `/prestataires-mariage/${params.category}` }, { name: cityName }]}
        linksTitle={`${category} dans d'autres villes`}
        links={otherCities.map((c) => ({ label: `${category} à ${c.name}`, href: `/prestataires-mariage/${params.category}/${c.slug}` }))}
        emptyText={`Aucun prestataire ${category.toLowerCase()} n'est encore référencé à ${cityName}.`}
      />
    </>
  );
}
