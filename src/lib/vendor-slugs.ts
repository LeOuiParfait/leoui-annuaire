import { VENDOR_CATEGORIES, LEGACY_CATEGORY_MAP } from '@/lib/vendor-categories';

export const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' et ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const LISTING_BASE = '/prestataires-mariage';

export const CATEGORY_SLUGS = VENDOR_CATEGORIES.map((c) => ({ name: c as string, slug: slugify(c) }));

export const categoryFromSlug = (slug: string) => CATEGORY_SLUGS.find((c) => c.slug === slug)?.name ?? null;

/** Nom de catégorie actuel (ou ancien nom) -> catégorie actuelle, sinon null. */
export function resolveCategoryName(name: string): string | null {
  if (!name) return null;
  const exact = CATEGORY_SLUGS.find((c) => c.name.toLowerCase() === name.toLowerCase());
  if (exact) return exact.name;
  const legacy = LEGACY_CATEGORY_MAP[name] || Object.entries(LEGACY_CATEGORY_MAP).find(([k]) => k.toLowerCase() === name.toLowerCase())?.[1];
  return legacy?.[0] ?? null;
}

export const categoryHref = (category: string) => {
  const name = resolveCategoryName(category);
  return name ? `${LISTING_BASE}/${slugify(name)}` : LISTING_BASE;
};
