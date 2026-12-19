import type { VendorContact, VendorVerification, VerificationListItem, VerificationStatus } from '../domain/types';

export interface VerificationRepository {
  get(vendorId: string): Promise<VendorVerification | null>;
  save(v: VendorVerification): Promise<void>;
  list(statuses: VerificationStatus[]): Promise<VerificationListItem[]>;
  vendorContact(vendorId: string): Promise<VendorContact>;
  /** Date de création du compte prestataire (ISO), null si inconnue. */
  vendorCreatedAt(vendorId: string): Promise<string | null>;
  /** Pré-remplissage à la première ouverture (profil prestataire déjà saisi à l'inscription). */
  prefill(vendorId: string): Promise<Partial<Record<string, string>>>;
  /** Active ou désactive la fiche publique selon le résultat de la vérification. */
  setVendorValidated(vendorId: string, validated: boolean): Promise<void>;
  /** Suppression définitive du prestataire et de toutes ses données. */
  eraseVendor(vendorId: string, vendorName: string): Promise<void>;
  /** Dossiers refusés dont le délai de suppression est échu. */
  dueForDeletion(nowIso: string): Promise<string[]>;
}

export interface PrivateFileStore {
  destroy(doc: { public_id: string; resource_type: string }): Promise<void>;
}

export interface VerificationNotifier {
  submitted(vendor: VendorContact, v: VendorVerification): Promise<void>;
  changesRequested(vendor: VendorContact, items: { label: string; note?: string }[], message?: string): Promise<void>;
  validated(vendor: VendorContact): Promise<void>;
  rejected(vendor: VendorContact, reason: string, deletionDate: string): Promise<void>;
}
