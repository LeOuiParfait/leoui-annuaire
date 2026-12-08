import { cache } from 'react';
import { adminDb } from '@/lib/firebase-admin';
import { VENDOR_CATEGORIES, categoryMatchValues } from '@/lib/vendor-categories';

export interface LandingVendor {
  id: string;
  name: string;
  category: string;
  location: string;
  city: string;
  rating: number;
  reviewCount: number;
  imageUrl: string;
  startingPrice: string;
  description: string;
}

export const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' et ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const cityOf = (location: string) => (location || '').split(/[,(\-/]/)[0].trim();

export const CATEGORY_SLUGS = VENDOR_CATEGORIES.map((c) => ({ name: c as string, slug: slugify(c) }));

export const categoryFromSlug = (slug: string) => CATEGORY_SLUGS.find((c) => c.slug === slug)?.name ?? null;

export const loadLandingVendors = cache(async (): Promise<LandingVendor[]> => {
  try {
    const snap = await adminDb.collection('vendors').limit(1000).get();
    return snap.docs
      .map((d) => ({ ...(d.data() as any), id: d.id }))
      .filter((v) => v?.name && v?.status !== 'inactive')
      .map((v) => ({
        id: String(v.id),
        name: String(v.name),
        category: String(v.category || ''),
        location: String(v.location || ''),
        city: cityOf(String(v.location || '')),
        rating: Number(v.rating || 0),
        reviewCount: Number(v.reviewCount || 0),
        imageUrl: (Array.isArray(v.images) && v.images[0]) || v.imageUrl || v.photo || '',
        startingPrice: String(v.startingPrice || ''),
        description: String(v.description || ''),
      }))
      .sort((a, b) => b.reviewCount - a.reviewCount || b.rating - a.rating);
  } catch {
    return [];
  }
});

export const vendorsForCategory = (all: LandingVendor[], category: string) => {
  const values = categoryMatchValues(category).map((c) => c.toLowerCase());
  return all.filter((v) => values.some((c) => v.category.toLowerCase().includes(c)));
};

export const citiesOf = (vendors: LandingVendor[]) => {
  const map = new Map<string, { name: string; slug: string; count: number }>();
  for (const v of vendors) {
    if (!v.city) continue;
    const slug = slugify(v.city);
    if (!slug) continue;
    const cur = map.get(slug);
    if (cur) cur.count += 1;
    else map.set(slug, { name: v.city, slug, count: 1 });
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
};
