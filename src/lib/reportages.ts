import { vendorCanonicalPath } from '@/lib/vendor-slug';

/**
 * Reportage de mariage d'un prestataire.
 * Format actuel : une histoire (couple, lieu, date) + galerie d'images.
 * `imageUrl` reste synchronisé avec images[0] pour les anciens consommateurs ;
 * `videoUrl` n'existe que sur les reportages créés avant la refonte.
 */
export interface ReportageData {
  title: string;
  coupleNames: string;
  location: string;
  date: string;
  images: string[];
  imageUrl: string;
  videoUrl: string;
}

type RawReportage = {
  title?: unknown;
  coupleNames?: unknown;
  location?: unknown;
  date?: unknown;
  images?: unknown;
  imageUrl?: unknown;
  videoUrl?: unknown;
};

const s = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

/** Normalise un reportage Firestore (accepte l'ancien format {imageUrl, videoUrl}). Null si invalide. */
export function normalizeReportage(raw: unknown): ReportageData | null {
  if (!raw || typeof raw !== 'object') return null;
  const x = raw as RawReportage;
  const title = s(x.title);
  if (!title) return null;
  const images = Array.isArray(x.images) ? x.images.map(s).filter(Boolean) : [];
  const legacyCover = s(x.imageUrl);
  if (!images.length && legacyCover) images.push(legacyCover);
  return {
    title,
    coupleNames: s(x.coupleNames),
    location: s(x.location),
    date: s(x.date),
    images,
    imageUrl: images[0] || legacyCover,
    videoUrl: s(x.videoUrl),
  };
}

/** Liste normalisée : entrées invalides ignorées. */
export function normalizeReportages(raw: unknown): ReportageData[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(normalizeReportage).filter((r): r is ReportageData => r !== null);
}

export function reportageCover(r: { images?: string[]; imageUrl?: string }): string {
  return (Array.isArray(r.images) && r.images[0]) || r.imageUrl || '';
}

export function reportagePhotoCount(r: { images?: string[]; imageUrl?: string }): number {
  if (Array.isArray(r.images) && r.images.length) return r.images.length;
  return r.imageUrl ? 1 : 0;
}

/** « Mariage <couple> de <vendeur> », sinon le titre libre. */
export function reportageHeading(r: { coupleNames?: string; title?: string }, vendorName?: string): string {
  const couple = (r.coupleNames || '').trim();
  if (couple) return vendorName ? `Mariage ${couple} de ${vendorName}` : `Mariage ${couple}`;
  return (r.title || '').trim();
}

/** Page détail publique : <chemin canonique de la fiche>/reportages/<index>. */
export function reportageHref(vendor: { id?: string; uid?: string; name?: string; category?: string }, index: number): string {
  return `${vendorCanonicalPath(vendor)}/reportages/${index}`;
}

/** Date saisie via <input type="date"> (yyyy-mm-dd) → affichage français jj/mm/aaaa ; legacy libre inchangé. */
export function formatReportageDate(date?: string): string {
  if (!date) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim());
  if (!m) return date;
  const [y, mo, d] = [+m[1], +m[2], +m[3]];
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return date;
  return `${m[3]}/${m[2]}/${m[1]}`;
}
