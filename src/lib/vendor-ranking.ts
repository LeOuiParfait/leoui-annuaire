import { categoryMatchValues } from '@/lib/vendor-categories';
import { resolveCategoryName, slugify } from '@/lib/vendor-slugs';

/**
 * Classement manuel : l'admin peut ordonner les prestataires d'une « liste »
 * (catégorie x lieu). La liste est identifiée par une clé stable ; les prestataires
 * classés passent avant les autres, qui gardent l'ordre de l'algorithme.
 */
export const ALL_CATEGORIES = 'tous';
export const ALL_PLACES = 'partout';

export function rankScopeKey(category?: string | null, location?: string | null): string {
  const cat = category && category !== 'Tous' ? slugify(resolveCategoryName(category) ?? category) : ALL_CATEGORIES;
  const place = location && location.trim() ? slugify(location.split(',')[0]) : ALL_PLACES;
  return `${cat}__${place || ALL_PLACES}`;
}

export type Ranked = { adminRanks?: Record<string, number> | null };

export const manualRankOf = (v: Ranked, key: string): number | null => {
  const n = v.adminRanks?.[key];
  return typeof n === 'number' && n > 0 ? n : null;
};

/** Compare deux prestataires : classés d'abord (par rang), puis le tri de repli fourni. */
export function compareWithManualRank<T extends Ranked>(key: string, fallback: (a: T, b: T) => number) {
  return (a: T, b: T): number => {
    const ra = manualRankOf(a, key);
    const rb = manualRankOf(b, key);
    if (ra !== null && rb !== null) return ra - rb;
    if (ra !== null) return -1;
    if (rb !== null) return 1;
    return fallback(a, b);
  };
}

/** Même règle de catégorie que la liste publique (nom actuel ou ancien nom). */
export function matchesCategory(vendorCategory: string, selected: string): boolean {
  if (!selected || selected === 'Tous') return true;
  return categoryMatchValues(selected).some((c) => (vendorCategory || '').toLowerCase().includes(c.toLowerCase()));
}

/** Même règle de lieu que la liste publique : ville (texte) ou région/département (communes résolues). */
export function matchesLocation(vendorLocation: string, text: string, area: { cities: Set<string>; active: boolean }): boolean {
  if (!text.trim()) return true;
  if (area.active) return area.cities.has((vendorLocation || '').split(',')[0].trim().toLowerCase());
  return (vendorLocation || '').toLowerCase().includes(text.trim().toLowerCase());
}
