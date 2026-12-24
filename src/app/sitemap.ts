import type { MetadataRoute } from 'next';
import { adminDb } from '@/lib/firebase-admin';
import { SITE_URL } from '@/lib/seo';
import { CATEGORY_SLUGS, citiesOf, loadLandingVendors, vendorsForCategory } from '@/lib/seo-landing';
import { VILLE_BASE, VILLE_SLUGS, RECEPTION_BASE } from '@/lib/seo-geo';
import { vendorCanonicalPath } from '@/lib/vendor-slug';

export const dynamic = 'force-dynamic';

const STATIC: { path: string; priority: number; changeFrequency: 'daily' | 'weekly' | 'monthly' }[] = [
  { path: '/', priority: 1, changeFrequency: 'daily' },
  { path: '/prestataires-mariage', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/prestataires-mariage/reception', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/occasions-mariage', priority: 0.8, changeFrequency: 'daily' },
  { path: '/occasions-mariage/annonces', priority: 0.8, changeFrequency: 'daily' },
  { path: '/inspiration', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/guide', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/bon-plan', priority: 0.6, changeFrequency: 'weekly' },
  { path: '/planifier-votre-mariage', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/planifier-votre-mariage/expertise', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/planifier-votre-mariage/jour-j', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/planifier-votre-mariage/vision', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/planifier-votre-mariage/espace', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/devenir-prestataire', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/about', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/contact', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/privacy', priority: 0.2, changeFrequency: 'monthly' },
  { path: '/terms', priority: 0.2, changeFrequency: 'monthly' },
];

async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const [vendors, articles, listings, verifiedIds] = await Promise.all([
    safe(async () => (await adminDb.collection('vendors').limit(2000).get()).docs, [] as any[]),
    safe(async () => (await adminDb.collection('articles').where('status', '==', 'published').get()).docs, [] as any[]),
    safe(async () => (await adminDb.collection('market_listings').where('status', '==', 'active').limit(2000).get()).docs, [] as any[]),
    safe(async () => new Set((await adminDb.collection('vendor_verifications').where('status', '==', 'validated').get()).docs.map((d) => d.id)), new Set<string>()),
  ]);

  const landingVendors = await loadLandingVendors();
  const landing = CATEGORY_SLUGS.flatMap((c) => {
    const inCat = vendorsForCategory(landingVendors, c.name);
    return [
      { url: `${SITE_URL}/prestataires-mariage/${c.slug}`, lastModified: now, changeFrequency: 'weekly' as const, priority: 0.8 },
      ...citiesOf(inCat).map((city) => ({
        url: `${SITE_URL}/prestataires-mariage/${c.slug}/${city.slug}`,
        lastModified: now,
        changeFrequency: 'weekly' as const,
        priority: 0.7,
      })),
    ];
  });

  const dated = (v?: string) => (v && !isNaN(Date.parse(v)) ? new Date(v) : now);

  return [
    ...STATIC.map((s) => ({ url: `${SITE_URL}${s.path}`, lastModified: now, changeFrequency: s.changeFrequency, priority: s.priority })),
    ...landing,
    ...VILLE_SLUGS.map((slug) => ({
      url: `${SITE_URL}${VILLE_BASE}/${slug}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...VILLE_SLUGS.map((slug) => ({
      url: `${SITE_URL}${RECEPTION_BASE}/${slug}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...vendors
      .filter((d) => { const x = d.data() as any; return x?.name && x?.status !== 'inactive' && (verifiedIds.has(d.id) || x.verified === true || x.verificationStatus === 'validated'); })
      .map((d) => ({
        url: `${SITE_URL}${vendorCanonicalPath({ id: d.id, name: (d.data() as any).name, category: (d.data() as any).category })}`,
        lastModified: dated((d.data() as any).updated_at),
        changeFrequency: 'weekly' as const,
        priority: 0.7,
      })),
    ...articles.map((d) => ({
      url: `${SITE_URL}/inspiration/${d.id}`,
      lastModified: dated((d.data() as any).updated_at || (d.data() as any).published_at),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
    ...listings
      .filter((d) => (d.data() as any)?.slug)
      .map((d) => ({
        url: `${SITE_URL}/occasions-mariage/produit/${(d.data() as any).slug}`,
        lastModified: dated((d.data() as any).updated_at),
        changeFrequency: 'weekly' as const,
        priority: 0.5,
      })),
  ];
}
