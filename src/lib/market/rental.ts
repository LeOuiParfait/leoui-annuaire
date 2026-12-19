// Location d'articles LeOui Market : types, validation des tarifs et calcul du prix.
// Logique pure (aucune dépendance Firestore) : testable et réutilisable côté client pour l'aperçu du prix.

import { ValidationError } from './errors';

export type ListingMode = 'sale' | 'rent' | 'both';

export interface RentalTerms {
  price_per_day: number;
  price_per_weekend?: number;
  price_per_week?: number;
  /** Caution restituée au retour de l'article (modalités de paiement : étape ultérieure). */
  deposit: number;
  min_days: number;
  max_days?: number;
}

export type RentalStatus = 'requested' | 'accepted' | 'declined' | 'cancelled' | 'completed';

export interface MarketRentalRequest {
  id: string;
  listing_id: string;
  listing_snapshot: { title: string; image: string; slug: string; city: string };
  owner_id: string;
  renter_id: string;
  renter_name: string;
  start_date: string; // YYYY-MM-DD (jour de remise)
  end_date: string; // YYYY-MM-DD (jour de retour)
  days: number;
  rental_price: number;
  deposit: number;
  message: string;
  status: RentalStatus;
  decline_reason?: string;
  created_at: string;
  updated_at: string;
}

export const listingAllowsRent = (l: { mode?: ListingMode | null }) => l.mode === 'rent' || l.mode === 'both';
export const listingAllowsSale = (l: { mode?: ListingMode | null }) => !l.mode || l.mode === 'sale' || l.mode === 'both';

const DAY_MS = 86_400_000;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

const toNum = (v: unknown): number => {
  const n = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : Number(v);
  return Number.isFinite(n) ? n : NaN;
};
const money = (n: number) => Math.round(n * 100) / 100;

/** Valide et normalise les conditions de location saisies par le propriétaire. */
export function validateRentalTerms(raw: unknown): RentalTerms {
  const b = (raw ?? {}) as Record<string, any>;
  const fields: Record<string, string> = {};

  const day = toNum(b.price_per_day);
  if (!(day > 0)) fields.rental_price_per_day = 'Tarif journalier requis (> 0 €)';

  const optional = (key: string, label: string): number | undefined => {
    if (b[key] === '' || b[key] == null) return undefined;
    const n = toNum(b[key]);
    if (!(n > 0)) fields[`rental_${key}`] = `${label} invalide`;
    return n;
  };
  const weekend = optional('price_per_weekend', 'Tarif week-end');
  const week = optional('price_per_week', 'Tarif semaine');

  const deposit = b.deposit === '' || b.deposit == null ? 0 : toNum(b.deposit);
  if (!(deposit >= 0)) fields.rental_deposit = 'Caution invalide';

  const minDays = Math.floor(toNum(b.min_days ?? 1));
  if (!(minDays >= 1 && minDays <= 60)) fields.rental_min_days = 'Durée minimale entre 1 et 60 jours';

  let maxDays: number | undefined;
  if (b.max_days !== '' && b.max_days != null) {
    maxDays = Math.floor(toNum(b.max_days));
    if (!(maxDays >= minDays && maxDays <= 365)) fields.rental_max_days = 'Durée maximale invalide';
  }

  if (Object.keys(fields).length) throw new ValidationError('Conditions de location invalides', fields);

  return {
    price_per_day: money(day),
    ...(weekend ? { price_per_weekend: money(weekend) } : {}),
    ...(week ? { price_per_week: money(week) } : {}),
    deposit: money(deposit),
    min_days: minDays,
    ...(maxDays ? { max_days: maxDays } : {}),
  };
}

const parseDay = (iso: string): Date | null => {
  if (!ISO_DAY.test(iso)) return null;
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** Nombre de jours de location (remise → retour). Même jour = 1 jour. Null si dates invalides. */
export function rentalDays(start: string, end: string): number | null {
  const s = parseDay(start);
  const e = parseDay(end);
  if (!s || !e || e < s) return null;
  return Math.max(1, Math.round((e.getTime() - s.getTime()) / DAY_MS));
}

/**
 * Prix de location : le plus avantageux pour le locataire entre le tarif jour, le forfait week-end
 * (remise vendredi/samedi, retour dimanche/lundi, 3 jours max) et le forfait semaine (par tranche de 7 jours).
 */
export function computeRentalPrice(terms: RentalTerms, start: string, end: string): { days: number; price: number } | null {
  const days = rentalDays(start, end);
  if (days == null) return null;
  let best = terms.price_per_day * days;

  if (terms.price_per_week && days >= 7) {
    const weeks = Math.floor(days / 7);
    best = Math.min(best, weeks * terms.price_per_week + (days % 7) * terms.price_per_day);
  }
  if (terms.price_per_weekend && days <= 3) {
    const dow = parseDay(start)!.getUTCDay(); // 5 = vendredi, 6 = samedi
    const endDow = parseDay(end)!.getUTCDay();
    if ((dow === 5 || dow === 6) && (endDow === 0 || endDow === 1)) best = Math.min(best, terms.price_per_weekend);
  }
  return { days, price: money(best) };
}

/** Règles de durée et de date d'une demande. Retourne un message d'erreur ou null. */
export function checkRentalWindow(terms: RentalTerms, start: string, end: string, today: string): string | null {
  const days = rentalDays(start, end);
  if (days == null) return 'Dates invalides.';
  if (start < today) return 'La date de début est passée.';
  if (days < terms.min_days) return `Durée minimale : ${terms.min_days} jour${terms.min_days > 1 ? 's' : ''}.`;
  if (terms.max_days && days > terms.max_days) return `Durée maximale : ${terms.max_days} jours.`;
  return null;
}

/** Deux périodes se chevauchent-elles ? (le jour de retour d'une location est libre pour la suivante) */
export const rangesOverlap = (aStart: string, aEnd: string, bStart: string, bEnd: string) => aStart < bEnd && bStart < aEnd;
