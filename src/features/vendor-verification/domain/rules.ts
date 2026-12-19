import { COMPANY_FIELDS, DOC_KINDS, REVIEW_KEYS, VerificationError, type ReviewKey, type ReviewMark, type VendorVerification } from './types';

const digits = (v: unknown) => String(v ?? '').replace(/\D/g, '');

/** Validation d'un champ société (null = valide, sinon message lisible). */
export function validateCompanyField(key: string, raw: unknown): string | null {
  const v = String(raw ?? '').trim();
  if (!v) return 'Champ obligatoire';
  if (key === 'siren' && digits(v).length !== 9) return 'Le SIREN comporte 9 chiffres';
  if (key === 'siret' && digits(v).length !== 14) return 'Le SIRET comporte 14 chiffres';
  if (key === 'email' && !/^\S+@\S+\.\S+$/.test(v)) return 'Adresse e-mail invalide';
  if (key === 'phone' && digits(v).length < 9) return 'Numéro de téléphone invalide';
  return null;
}

/** Ce qui manque pour soumettre le dossier (liste vide = complet). RC Pro : jamais bloquant. */
export function missingForSubmission(v: VendorVerification): string[] {
  const missing: string[] = [];
  for (const f of COMPANY_FIELDS) if (validateCompanyField(f, v.company[f])) missing.push(f);
  if (!v.documents.identity) missing.push('identity');
  if (!v.documents.registration) missing.push('registration');
  if (!v.registration_type) missing.push('registration_type');
  if (!v.rc_pro) missing.push('rc_pro');
  return missing;
}

/** Les éléments déjà validés par l'équipe ne sont plus modifiables par le prestataire. */
export function isLocked(v: VendorVerification, key: ReviewKey): boolean {
  return v.status === 'changes_requested' && v.review[key]?.status === 'approved';
}

export function assertEditable(v: VendorVerification) {
  if (v.status === 'submitted') throw new VerificationError('Votre dossier est en cours de vérification, il ne peut plus être modifié.');
  if (v.status === 'validated') throw new VerificationError('Votre dossier est déjà validé.');
  if (v.status === 'rejected') throw new VerificationError('Ce dossier a été refusé.');
}

export function parseReview(raw: unknown): Partial<Record<ReviewKey, ReviewMark>> {
  const out: Partial<Record<ReviewKey, ReviewMark>> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, val] of Object.entries(raw as Record<string, any>)) {
    if (!(REVIEW_KEYS as readonly string[]).includes(k)) continue;
    if (val?.status !== 'approved' && val?.status !== 'to_fix') continue;
    out[k as ReviewKey] = { status: val.status, ...(val.note ? { note: String(val.note).trim().slice(0, 500) } : {}) };
  }
  return out;
}

export const isDocKind = (k: unknown): k is (typeof DOC_KINDS)[number] => (DOC_KINDS as readonly string[]).includes(String(k));
