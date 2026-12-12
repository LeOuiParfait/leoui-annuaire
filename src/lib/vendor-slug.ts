// Slug d'URL public d'une fiche prestataire :
//   /prestataires-mariage/<slug-categorie>/<nom>--<id4>
//   ex: /prestataires-mariage/chateau/chateau-du-vivier--NWUK
// Seuls les 4 premiers caractères de l'id Firestore sont exposés (privacy).
// La résolution se fait par préfixe sur documentId (voir vendor-profile-seo).
// Les anciennes URLs (/vendors/<id>, /vendors/<slug>--<id>) restent résolues
// et redirigent en 301 vers l'URL canonique.

import { resolveCategoryName, slugify as slugifyCategory } from '@/lib/vendor-slugs';

export const VENDOR_ID_EXPOSED_LENGTH = 4;

export function slugifyVendorName(name: string): string {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
}

function vendorFullId(vendor: { id?: string; uid?: string }): string {
  return String(vendor?.id || vendor?.uid || '').trim();
}

/** "<nom>--<id4>" public, ou "<nom>--<id>" si fullId (liens internes). */
export function vendorSlug(vendor: { id?: string; uid?: string; name?: string }, opts?: { fullId?: boolean }): string {
  const id = vendorFullId(vendor);
  const shown = opts?.fullId ? id : id.slice(0, VENDOR_ID_EXPOSED_LENGTH);
  const s = slugifyVendorName(vendor?.name || '');
  return s ? `${s}--${shown}` : shown;
}

/** Slug de catégorie du prestataire ("Château" -> "chateau"), null si inconnu. */
export function vendorCategorySlug(vendor: { category?: string }): string | null {
  const name = resolveCategoryName(vendor?.category || '');
  return name ? slugifyCategory(name) : null;
}

/** Chemin canonique : "/prestataires-mariage/<cat>/<nom>--<id4>" (repli "/vendors/<nom>--<id4>"). */
export function vendorCanonicalPath(vendor: { id?: string; uid?: string; name?: string; category?: string }): string {
  const cat = vendorCategorySlug(vendor);
  const slug = vendorSlug(vendor);
  return cat ? `/prestataires-mariage/${cat}/${slug}` : `/vendors/${slug}`;
}

/**
 * Lien vers une fiche. Sans base (ou base '/vendors') -> chemin canonique court.
 * Avec une base interne ('/espace-client/prestataires') -> '<base>/<nom>--<id>'
 * (id complet : ces pages résolvent le document par son id).
 */
export function vendorHref(vendor: { id?: string; uid?: string; name?: string; category?: string }, base?: string): string {
  if (!base || base === '/vendors') return vendorCanonicalPath(vendor);
  return `${base}/${vendorSlug(vendor, { fullId: true })}`;
}

// Extrait le suffixe id après '--' : peut être l'id complet ou un préfixe court.
export function vendorParamToId(param: string | undefined | null): string {
  const p = decodeURIComponent(String(param || '')).trim();
  const i = p.lastIndexOf('--');
  return i >= 0 ? p.slice(i + 2) : p;
}

// Partie "nom slugifié" d'un segment "<slug>--<id>" ('' si absent).
export function vendorParamSlug(param: string | undefined | null): string {
  const p = decodeURIComponent(String(param || '')).trim();
  const i = p.lastIndexOf('--');
  return i >= 0 ? p.slice(0, i) : '';
}

// true si le segment ressemble à une fiche ("<x>--<y>"), jamais à une ville.
export function isVendorSegment(param: string | undefined | null): boolean {
  return String(param || '').includes('--');
}
