import { ValidationError } from '@/lib/market/errors';
import { LEGACY_CATEGORY_MAP, VENDOR_CATEGORIES } from '@/lib/vendor-categories';

export class VendorProfileError extends ValidationError {}

export interface Faq { q: string; a: string }
export interface TeamMember { name: string; role: string; bio: string; photo: string }
export interface Package { name: string; price: string; items: string[]; popular: boolean }
export interface Reportage { title: string; coupleNames: string; location: string; date: string; images: string[]; imageUrl: string; videoUrl: string }

export interface VendorProfile {
  name: string;
  tagline: string;
  category: string;
  location: string;
  description: string;
  experience: string;
  weddingsCompleted: number;
  startingPrice: string;
  responseTime: string;
  website: string;
  instagram: string;
  linkedin: string;
  email: string;
  phone: string;
  status: 'active' | 'inactive';
  scoreAdjustment?: number;
  tags: string[];
  images: string[];
  videos: string[];
  faqs: Faq[];
  team: TeamMember[];
  packages: Package[];
  reportages: Reportage[];
}

const TEXT_LIMITS: Partial<Record<keyof VendorProfile, number>> = {
  name: 120, tagline: 200, category: 80, location: 120, description: 5000, experience: 120, startingPrice: 60,
  responseTime: 40, website: 300, instagram: 200, linkedin: 300, email: 200, phone: 40,
};
const TEXT_KEYS = Object.keys(TEXT_LIMITS) as (keyof VendorProfile)[];
const MAX_ITEMS = 60;

const str = (v: unknown, key: string, max: number): string => {
  if (typeof v !== 'string') throw new VendorProfileError(`Champ « ${key} » invalide`);
  const s = v.trim();
  if (s.length > max) throw new VendorProfileError(`Champ « ${key} » trop long (${max} caractères maximum)`);
  return s;
};

const list = <T,>(v: unknown, key: string, map: (x: any) => T): T[] => {
  if (!Array.isArray(v)) throw new VendorProfileError(`Champ « ${key} » invalide`);
  if (v.length > MAX_ITEMS) throw new VendorProfileError(`Champ « ${key} » : ${MAX_ITEMS} éléments maximum`);
  return v.map(map);
};

const urlOrEmpty = (v: unknown, key: string) => {
  const s = str(v ?? '', key, 1000);
  if (s && !/^https?:\/\//i.test(s)) throw new VendorProfileError(`Champ « ${key} » : adresse http(s) attendue`);
  return s;
};

export const isKnownCategory = (c: string) =>
  (VENDOR_CATEGORIES as readonly string[]).includes(c) || c in LEGACY_CATEGORY_MAP;

/**
 * Valide et nettoie un patch de profil prestataire envoyé par l'admin.
 * Seuls les champs de la liste blanche passent ; les champs absents sont ignorés.
 */
export function sanitizeVendorPatch(body: unknown): Partial<VendorProfile> {
  if (!body || typeof body !== 'object') throw new VendorProfileError('Données invalides');
  const b = body as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  for (const k of TEXT_KEYS) {
    if (b[k] === undefined) continue;
    out[k] = str(b[k], k, TEXT_LIMITS[k]!);
  }
  if (out.name !== undefined && !out.name) throw new VendorProfileError('Le nom est obligatoire');
  if (out.category !== undefined && !isKnownCategory(out.category as string)) throw new VendorProfileError('Catégorie inconnue');
  if (out.email !== undefined && out.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(out.email as string)) throw new VendorProfileError('E-mail invalide');
  for (const k of ['website', 'linkedin'] as const) if (out[k]) urlOrEmpty(out[k], k);

  if (b.status !== undefined) {
    if (b.status !== 'active' && b.status !== 'inactive') throw new VendorProfileError('Statut invalide');
    out.status = b.status;
  }
  if (b.scoreAdjustment !== undefined) {
    const n = Number(b.scoreAdjustment);
    if (!Number.isInteger(n) || n < -10000 || n > 10000) throw new VendorProfileError('Ajustement de score invalide (entier entre -10 000 et 10 000)');
    out.scoreAdjustment = n;
  }
  if (b.weddingsCompleted !== undefined) {
    const n = Number(b.weddingsCompleted);
    if (!Number.isInteger(n) || n < 0 || n > 100000) throw new VendorProfileError('Nombre de mariages invalide');
    out.weddingsCompleted = n;
  }

  const strings = (k: 'tags' | 'images' | 'videos', max: number, url: boolean) => {
    if (b[k] === undefined) return;
    out[k] = list(b[k], k, (x) => (url ? urlOrEmpty(x, k) : str(x, k, max))).filter(Boolean);
  };
  strings('tags', 60, false);
  strings('images', 1000, true);
  strings('videos', 1000, true);

  if (b.faqs !== undefined) out.faqs = list<Faq>(b.faqs, 'faqs', (x) => ({ q: str(x?.q ?? '', 'question', 300), a: str(x?.a ?? '', 'réponse', 2000) })).filter((f) => f.q);
  if (b.team !== undefined) out.team = list<TeamMember>(b.team, 'team', (x) => ({
    name: str(x?.name ?? '', 'nom', 120), role: str(x?.role ?? '', 'rôle', 120), bio: str(x?.bio ?? '', 'bio', 1000), photo: urlOrEmpty(x?.photo ?? '', 'photo'),
  })).filter((m) => m.name);
  if (b.packages !== undefined) out.packages = list<Package>(b.packages, 'packages', (x) => ({
    name: str(x?.name ?? '', 'nom de formule', 120), price: str(x?.price ?? '', 'prix', 60),
    items: list(x?.items ?? [], 'prestations', (i) => str(i, 'prestation', 200)).filter(Boolean), popular: Boolean(x?.popular),
  })).filter((p) => p.name);
  if (b.reportages !== undefined) out.reportages = list<Reportage>(b.reportages, 'reportages', (x) => {
    const images = list(x?.images ?? [], 'images', (i) => urlOrEmpty(i, 'image')).filter(Boolean);
    const legacyCover = urlOrEmpty(x?.imageUrl ?? '', 'image');
    if (!images.length && legacyCover) images.push(legacyCover);
    return {
      title: str(x?.title ?? '', 'titre', 200), coupleNames: str(x?.coupleNames ?? '', 'couple', 200),
      location: str(x?.location ?? '', 'lieu', 200), date: str(x?.date ?? '', 'date', 40),
      images, imageUrl: images[0] || legacyCover, videoUrl: urlOrEmpty(x?.videoUrl ?? '', 'vidéo'),
    };
  }).filter((r) => r.title);

  if (!Object.keys(out).length) throw new VendorProfileError('Aucune modification à enregistrer');
  return out as Partial<VendorProfile>;
}
