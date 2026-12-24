import { cache } from 'react';
import { slugify } from '@/lib/vendor-slugs';

/** Base des landing pages ville — /prestataires-mariage/ville/<slug>. */
export const VILLE_BASE = '/prestataires-mariage/ville';
export const villeHref = (city: string) => `${VILLE_BASE}/${slugify(city)}`;

/** Base des landing « lieux de réception » — /prestataires-mariage/reception/<slug> (toutes sous-catégories de lieux). */
export const RECEPTION_BASE = '/prestataires-mariage/reception';
export const receptionHref = (city: string) => `${RECEPTION_BASE}/${slugify(city)}`;

export interface SeoGeoGroup {
  region: string;
  links: { label: string; city: string }[];
}

/** Maillage interne « par département » affiché en page d'accueil et dans le sitemap. */
export const SEO_DEPARTMENT_GROUPS: SeoGeoGroup[] = [
  {
    region: 'Île-de-France',
    links: [
      { label: 'Réception Seine-et-Marne', city: 'Seine-et-Marne' },
      { label: 'Réception Paris', city: 'Paris' },
      { label: 'Réception Yvelines', city: 'Yvelines' },
      { label: "Réception Val-d'Oise", city: "Val-d'Oise" },
      { label: 'Réception Essonne', city: 'Essonne' },
      { label: 'Réception Val-de-Marne', city: 'Val-de-Marne' },
      { label: 'Réception Seine-Saint-Denis', city: 'Seine-Saint-Denis' },
      { label: 'Réception Hauts-de-Seine', city: 'Hauts-de-Seine' },
    ],
  },
  {
    region: "Provence - Alpes - Côte d'Azur",
    links: [
      { label: 'Réception Var', city: 'Var' },
      { label: 'Réception Bouches-du-Rhône', city: 'Bouches-du-Rhône' },
      { label: 'Réception Alpes-Maritimes', city: 'Alpes-Maritimes' },
      { label: 'Réception Alpes-de-Haute-Provence', city: 'Alpes-de-Haute-Provence' },
      { label: 'Réception Hautes-Alpes', city: 'Hautes-Alpes' },
      { label: 'Réception Vaucluse', city: 'Vaucluse' },
    ],
  },
  {
    region: 'Rhône - Alpes',
    links: [
      { label: 'Réception Rhône', city: 'Rhône' },
      { label: 'Réception Isère', city: 'Isère' },
      { label: 'Réception Haute-Savoie', city: 'Haute-Savoie' },
      { label: 'Réception Savoie', city: 'Savoie' },
      { label: 'Réception Ardèche', city: 'Ardèche' },
      { label: 'Réception Drôme', city: 'Drôme' },
      { label: 'Réception Loire', city: 'Loire' },
    ],
  },
  {
    region: 'Languedoc - Roussillon',
    links: [
      { label: 'Réception Hérault', city: 'Hérault' },
      { label: 'Réception Gard', city: 'Gard' },
      { label: 'Réception Aude', city: 'Aude' },
      { label: 'Réception Pyrénées-Orientales', city: 'Pyrénées-Orientales' },
      { label: 'Réception Lozère', city: 'Lozère' },
    ],
  },
  {
    region: 'Pays de la Loire',
    links: [
      { label: 'Réception Loire-Atlantique', city: 'Loire-Atlantique' },
      { label: 'Réception Maine et Loire', city: 'Maine-et-Loire' },
      { label: 'Réception Vendée', city: 'Vendée' },
      { label: 'Réception Sarthe', city: 'Sarthe' },
      { label: 'Réception Mayenne', city: 'Mayenne' },
    ],
  },
  {
    region: 'Midi - Pyrénées',
    links: [
      { label: 'Réception Haute-Garonne', city: 'Haute-Garonne' },
      { label: 'Réception Tarn', city: 'Tarn' },
      { label: 'Réception Gers', city: 'Gers' },
      { label: 'Réception Tarn-et-Garonne', city: 'Tarn-et-Garonne' },
      { label: 'Réception Ariège', city: 'Ariège' },
      { label: 'Réception Lot', city: 'Lot' },
    ],
  },
  {
    region: 'Centre',
    links: [
      { label: 'Réception Indre-et-Loire', city: 'Indre-et-Loire' },
      { label: 'Réception Loiret', city: 'Loiret' },
      { label: 'Réception Eure-et-Loir', city: 'Eure-et-Loir' },
      { label: 'Réception Loir-et-Cher', city: 'Loir-et-Cher' },
      { label: 'Réception Cher', city: 'Cher' },
      { label: 'Réception Indre', city: 'Indre' },
    ],
  },
  {
    region: 'Nord Pas-de-Calais',
    links: [
      { label: 'Réception Nord', city: 'Nord' },
      { label: 'Réception Pas-de-Calais', city: 'Pas-de-Calais' },
    ],
  },
  {
    region: 'Poitou - Charentes',
    links: [
      { label: 'Réception Charente Maritime', city: 'Charente-Maritime' },
      { label: 'Réception Vienne', city: 'Vienne' },
      { label: 'Réception Charente', city: 'Charente' },
      { label: 'Réception Deux-Sèvres', city: 'Deux-Sèvres' },
    ],
  },
  {
    region: 'Bourgogne',
    links: [
      { label: 'Réception Yonne', city: 'Yonne' },
      { label: "Réception Côte d'Or", city: "Côte-d'Or" },
      { label: 'Réception Saône et Loire', city: 'Saône-et-Loire' },
      { label: 'Réception Nièvre', city: 'Nièvre' },
    ],
  },
  {
    region: 'Haute - Normandie',
    links: [
      { label: 'Réception Eure', city: 'Eure' },
      { label: 'Réception Seine-Maritime', city: 'Seine-Maritime' },
    ],
  },
  {
    region: 'Basse - Normandie',
    links: [
      { label: 'Réception Calvados', city: 'Calvados' },
      { label: 'Réception Orne', city: 'Orne' },
      { label: 'Réception Manche', city: 'Manche' },
    ],
  },
  {
    region: 'Alsace',
    links: [
      { label: 'Réception Bas Rhin', city: 'Bas-Rhin' },
      { label: 'Réception Haut Rhin', city: 'Haut-Rhin' },
    ],
  },
  {
    region: 'Suisse',
    links: [
      { label: 'Réception Genève', city: 'Genève' },
      { label: 'Réception Vaud', city: 'Vaud' },
      { label: 'Réception Valais', city: 'Valais' },
      { label: 'Réception Fribourg', city: 'Fribourg' },
      { label: 'Réception Neuchâtel', city: 'Neuchâtel' },
    ],
  },
  {
    region: 'Picardie',
    links: [
      { label: 'Réception Oise', city: 'Oise' },
      { label: 'Réception Aisne', city: 'Aisne' },
      { label: 'Réception Somme', city: 'Somme' },
    ],
  },
  {
    region: 'Bretagne',
    links: [
      { label: 'Réception Finistère', city: 'Finistère' },
      { label: 'Réception Morbihan', city: 'Morbihan' },
      { label: "Réception Côtes-d'Armor", city: "Côtes-d'Armor" },
      { label: 'Réception Ille-et-Vilaine', city: 'Ille-et-Vilaine' },
    ],
  },
];

/** Slugs des landing pages ville issues du maillage départements — utilisé par le sitemap. */
export const VILLE_SLUGS = SEO_DEPARTMENT_GROUPS
  .flatMap((g) => g.links)
  .map((l) => slugify(l.city));

export interface ResolvedPlace {
  slug: string;
  /** Nom affiché (ex. « Val-d'Oise », « Paris »). */
  name: string;
  /** Type officiel si le slug correspond à un département ou une région (geo.api.gouv.fr). */
  type: 'city' | 'department' | 'region';
  code?: string;
}

const titleCase = (s: string) => s.replace(/\b\w/g, (m) => m.toUpperCase());

const KNOWN_CITIES = new Map<string, string>(
  SEO_DEPARTMENT_GROUPS.flatMap((g) => g.links).map((l) => [slugify(l.city), l.city]),
);

const fetchGeoAreas = cache(async (): Promise<{ departments: { nom: string; code: string }[]; regions: { nom: string; code: string }[] }> => {
  try {
    const [deptRes, regRes] = await Promise.all([
      fetch('https://geo.api.gouv.fr/departements?fields=nom,code', { next: { revalidate: 86400 } }),
      fetch('https://geo.api.gouv.fr/regions?fields=nom,code', { next: { revalidate: 86400 } }),
    ]);
    return {
      departments: deptRes.ok ? await deptRes.json() : [],
      regions: regRes.ok ? await regRes.json() : [],
    };
  } catch {
    return { departments: [], regions: [] };
  }
});

/**
 * Résout un slug « ville » (ex. val-d-oise, paris, provence-alpes-cote-d-azur) :
 * département ou région officielle si le nom correspond, sinon ville en texte libre.
 */
export const resolvePlaceSlug = cache(async (slug: string): Promise<ResolvedPlace> => {
  const knownName = KNOWN_CITIES.get(slug);
  const { departments, regions } = await fetchGeoAreas();
  const dept = departments.find((d) => slugify(d.nom) === slug);
  if (dept) return { slug, name: dept.nom, type: 'department', code: dept.code };
  const region = regions.find((r) => slugify(r.nom) === slug);
  if (region) return { slug, name: region.nom, type: 'region', code: region.code };
  return { slug, name: knownName ?? titleCase(slug.replace(/-/g, ' ')), type: 'city' };
});
