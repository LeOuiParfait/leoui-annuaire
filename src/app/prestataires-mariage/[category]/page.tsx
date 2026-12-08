import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import LandingView from '@/components/seo/LandingView';
import { absoluteUrl, jsonLd, pageMeta } from '@/lib/seo';
import { CATEGORY_SLUGS, categoryFromSlug, citiesOf, loadLandingVendors, vendorsForCategory } from '@/lib/seo-landing';

export async function generateMetadata({ params }: { params: { category: string } }): Promise<Metadata> {
  const category = categoryFromSlug(params.category);
  if (!category) return { title: 'Page introuvable', robots: { index: false, follow: false } };
  const vendors = vendorsForCategory(await loadLandingVendors(), category);
  const base = pageMeta({
    title: `${category} : prestataires vérifiés en France`,
    description: `Comparez ${vendors.length > 1 ? `${vendors.length} prestataires` : 'les prestataires'} ${category.toLowerCase()} partout en France : avis réels, photos, tarifs et devis gratuit sur LeOui.net.`,
    path: `/prestataires-mariage/${params.category}`,
  });
  return vendors.length === 0 ? { ...base, robots: { index: false, follow: true } } : base;
}

export default async function CategoryLanding({ params }: { params: { category: string } }) {
  const category = categoryFromSlug(params.category);
  if (!category) notFound();
  const vendors = vendorsForCategory(await loadLandingVendors(), category);
  const cities = citiesOf(vendors);

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Accueil', item: absoluteUrl('/') },
          { '@type': 'ListItem', position: 2, name: 'Prestataires de mariage', item: absoluteUrl('/vendors') },
          { '@type': 'ListItem', position: 3, name: category, item: absoluteUrl(`/prestataires-mariage/${params.category}`) },
        ],
      },
      {
        '@type': 'ItemList',
        name: `${category} en France`,
        itemListElement: vendors.slice(0, 30).map((v, i) => ({ '@type': 'ListItem', position: i + 1, url: absoluteUrl(`/vendors/${v.id}`), name: v.name })),
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <LandingView
        h1={`${category} : trouvez le bon prestataire pour votre mariage`}
        intro={`Découvrez les prestataires ${category.toLowerCase()} référencés sur LeOui.net. Consultez leurs photos, lisez les avis de couples, comparez les tarifs et demandez un devis gratuit en quelques clics.`}
        vendors={vendors}
        breadcrumb={[{ name: 'Accueil', href: '/' }, { name: 'Prestataires', href: '/vendors' }, { name: category }]}
        linksTitle={cities.length ? `${category} par ville` : 'Autres catégories'}
        links={
          cities.length
            ? cities.map((c) => ({ label: `${category} à ${c.name}`, href: `/prestataires-mariage/${params.category}/${c.slug}` }))
            : CATEGORY_SLUGS.filter((c) => c.slug !== params.category).slice(0, 12).map((c) => ({ label: c.name, href: `/prestataires-mariage/${c.slug}` }))
        }
        emptyText={`Aucun prestataire ${category.toLowerCase()} n'est encore référencé. Parcourez l'annuaire complet.`}
      />
    </>
  );
}
