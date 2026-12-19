export type VerificationStatus = 'incomplete' | 'submitted' | 'changes_requested' | 'validated' | 'rejected';

export const COMPANY_FIELDS = [
  'representative_name', 'legal_name', 'siren', 'siret', 'address', 'email', 'phone', 'category',
] as const;
export type CompanyField = (typeof COMPANY_FIELDS)[number];

export const DOC_KINDS = ['identity', 'registration', 'insurance'] as const;
export type DocKind = (typeof DOC_KINDS)[number];

/** Éléments qu'un admin peut valider / renvoyer en correction, un par un. */
export type ReviewKey = CompanyField | 'identity' | 'registration' | 'insurance';
export const REVIEW_KEYS: readonly ReviewKey[] = [...COMPANY_FIELDS, 'identity', 'registration', 'insurance'];

export const FIELD_LABELS: Record<ReviewKey, string> = {
  representative_name: 'Nom et prénom du représentant légal',
  legal_name: 'Dénomination sociale ou nom commercial',
  siren: 'SIREN',
  siret: 'SIRET',
  address: 'Adresse du siège social',
  email: 'E-mail professionnel',
  phone: 'Téléphone professionnel',
  category: 'Catégorie d’activité',
  identity: 'Pièce d’identité du représentant légal',
  registration: 'Justificatif d’immatriculation',
  insurance: 'Attestation RC Pro',
};

export type RegistrationType = 'kbis' | 'rne' | 'sirene';
export type RcProAnswer = 'yes' | 'no' | 'in_progress' | 'not_applicable';

export interface StoredDocument {
  public_id: string;
  resource_type: string;
  format: string;
  original_name: string;
  uploaded_at: string;
}

export interface ReviewMark {
  status: 'approved' | 'to_fix';
  note?: string;
}

export interface VendorVerification {
  vendor_id: string;
  status: VerificationStatus;
  company: Partial<Record<CompanyField, string>>;
  registration_type?: RegistrationType;
  rc_pro?: RcProAnswer;
  documents: Partial<Record<DocKind, StoredDocument>>;
  review: Partial<Record<ReviewKey, ReviewMark>>;
  admin_message?: string;
  submitted_at?: string;
  validated_at?: string;
  rejected_at?: string;
  deletion_scheduled_at?: string;
  /** Compte antérieur à la vérification : validé d'office. */
  grandfathered?: boolean;
  updated_at: string;
}

export interface VerificationListItem {
  vendor_id: string;
  vendor_name: string;
  status: VerificationStatus;
  submitted_at?: string;
  deletion_scheduled_at?: string;
}

export interface VendorContact {
  uid: string;
  name: string;
  email: string;
}

export class VerificationError extends Error {}

export const DELETION_DELAY_DAYS = 30;

/** Les comptes créés avant cette date sont considérés comme déjà validés (aucun justificatif demandé). */
export const VERIFICATION_REQUIRED_FROM = process.env.VERIFICATION_REQUIRED_FROM || '2026-12-20T00:00:00.000Z';
