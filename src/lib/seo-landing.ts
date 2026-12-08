import { cache } from 'react';
import { loadPublicVendors } from '@/lib/public-vendors';
import { categoryMatchValues } from '@/lib/vendor-categories';
import { slugify, CATEGORY_SLUGS, categoryFromSlug } from '@/lib/vendor-slugs';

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

export { slugify, CATEGORY_SLUGS, categoryFromSlug };

export const cityOf = (location: string) => (location || '').split(/[,(/]|\s-\s/)[0].trim();

export const loadLandingVendors = cache(async (): Promise<LandingVendor[]> => {
  try {
    const { vendors } = await loadPublicVendors();
    return vendors
      .map((v: any) => ({
        id: String(v.id),
        name: String(v.name),
        category: String(v.category || ''),
        location: String(v.location || ''),
        city: cityOf(String(v.location || '')),
        rating: Number(v.rating || 0),
        reviewCount: Number(v.reviewCount || 0),
        imageUrl: v.imageUrl || '',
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
