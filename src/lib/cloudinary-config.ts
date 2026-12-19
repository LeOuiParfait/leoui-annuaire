/**
 * Configuration Cloudinary centralisée.
 *
 * - NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME / NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET : compte utilisé pour les NOUVEAUX envois.
 * - NEXT_PUBLIC_CLOUDINARY_LEGACY_CLOUDS (optionnel, séparés par des virgules) : anciens comptes dont les URL
 *   déjà enregistrées en base restent valides (vide par défaut : un seul compte).
 *
 * Changer de compte ne casse rien : les médias existants sont stockés avec leur URL complète.
 */
const DEFAULT_LEGACY_CLOUDS = '';

export const CLOUDINARY_CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || '';
export const CLOUDINARY_UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || '';

export function legacyCloudNames(): string[] {
  return (process.env.NEXT_PUBLIC_CLOUDINARY_LEGACY_CLOUDS ?? DEFAULT_LEGACY_CLOUDS)
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean);
}

/** Tous les comptes dont on accepte les URL (actuel + hérités), sans doublon. */
export function allowedCloudNames(): string[] {
  return Array.from(new Set([CLOUDINARY_CLOUD_NAME, ...legacyCloudNames()].filter(Boolean)));
}

export const cloudinaryUploadUrl = (resource: 'auto' | 'image' | 'raw' | 'video' = 'auto') =>
  `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${resource}/upload`;
