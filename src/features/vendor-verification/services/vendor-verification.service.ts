import {
  COMPANY_FIELDS, DELETION_DELAY_DAYS, FIELD_LABELS, VERIFICATION_REQUIRED_FROM, VerificationError,
  type CompanyField, type DocKind, type RcProAnswer, type RegistrationType, type ReviewKey,
  type StoredDocument, type VendorVerification, type VerificationListItem, type VerificationStatus,
} from '../domain/types';
import { assertEditable, isDocKind, isLocked, missingForSubmission, parseReview, validateCompanyField } from '../domain/rules';
import type { PrivateFileStore, VerificationNotifier, VerificationRepository } from '../repositories/verification.repository.interface';

const REG_TYPES: RegistrationType[] = ['kbis', 'rne', 'sirene'];
const RC_ANSWERS: RcProAnswer[] = ['yes', 'no', 'in_progress', 'not_applicable'];

export class VendorVerificationService {
  constructor(private deps: { repo: VerificationRepository; notifier: VerificationNotifier; files: PrivateFileStore; now?: () => Date }) {}

  private now = () => (this.deps.now ?? (() => new Date()))();

  // ───────── Côté prestataire ─────────

  /** Dossier du prestataire (créé et pré-rempli à la première ouverture). */
  private async isGrandfathered(vendorId: string): Promise<boolean> {
    const created = await this.deps.repo.vendorCreatedAt(vendorId);
    return !!created && created < VERIFICATION_REQUIRED_FROM;
  }

  async getOrCreate(vendorId: string): Promise<VendorVerification> {
    const existing = await this.deps.repo.get(vendorId);
    if (existing) {
      // Compte ancien avec un dossier jamais soumis : validé d'office
      if (existing.status === 'incomplete' && (await this.isGrandfathered(vendorId))) {
        const upgraded: VendorVerification = { ...existing, status: 'validated', grandfathered: true, validated_at: this.now().toISOString(), updated_at: this.now().toISOString() };
        await this.deps.repo.save(upgraded);
        await this.deps.repo.setVendorValidated(vendorId, true).catch(() => {});
        return upgraded;
      }
      return existing;
    }
    // Compte antérieur à la mise en place de la vérification : validé d'office, rien à fournir
    if (await this.isGrandfathered(vendorId)) {
      const legacy: VendorVerification = {
        vendor_id: vendorId, status: 'validated', company: {}, documents: {}, review: {},
        grandfathered: true, validated_at: this.now().toISOString(), updated_at: this.now().toISOString(),
      };
      await this.deps.repo.save(legacy);
      await this.deps.repo.setVendorValidated(vendorId, true).catch(() => {});
      return legacy;
    }
    const pre = await this.deps.repo.prefill(vendorId);
    const fresh: VendorVerification = {
      vendor_id: vendorId,
      status: 'incomplete',
      company: Object.fromEntries(COMPANY_FIELDS.filter((f) => pre[f]).map((f) => [f, pre[f]!])),
      documents: {},
      review: {},
      updated_at: this.now().toISOString(),
    };
    await this.deps.repo.save(fresh);
    return fresh;
  }

  /** Enregistre des champs. Les éléments déjà validés par l'équipe sont ignorés. */
  async saveDraft(vendorId: string, input: { company?: Record<string, unknown>; registration_type?: unknown; rc_pro?: unknown }): Promise<VendorVerification> {
    const v = await this.getOrCreate(vendorId);
    assertEditable(v);
    for (const f of COMPANY_FIELDS) {
      if (input.company && f in input.company && !isLocked(v, f)) v.company[f] = String(input.company[f] ?? '').trim().slice(0, 200);
    }
    if (input.registration_type !== undefined) {
      if (!REG_TYPES.includes(input.registration_type as RegistrationType)) throw new VerificationError('Type de justificatif invalide.');
      if (!isLocked(v, 'registration')) v.registration_type = input.registration_type as RegistrationType;
    }
    if (input.rc_pro !== undefined) {
      if (!RC_ANSWERS.includes(input.rc_pro as RcProAnswer)) throw new VerificationError('Réponse RC Pro invalide.');
      v.rc_pro = input.rc_pro as RcProAnswer;
    }
    v.updated_at = this.now().toISOString();
    await this.deps.repo.save(v);
    return v;
  }

  /** Enregistre la référence d'un fichier déjà envoyé en privé (le public_id doit appartenir au dossier). */
  async attachDocument(vendorId: string, kind: unknown, doc: Omit<StoredDocument, 'uploaded_at'>, expectedFolder: string): Promise<VendorVerification> {
    if (!isDocKind(kind)) throw new VerificationError('Type de document inconnu.');
    if (!doc.public_id?.startsWith(`${expectedFolder}/`)) throw new VerificationError('Fichier non autorisé.');
    const v = await this.getOrCreate(vendorId);
    assertEditable(v);
    if (isLocked(v, kind as DocKind)) throw new VerificationError('Ce document est déjà validé.');
    const previous = v.documents[kind as DocKind];
    v.documents[kind as DocKind] = { ...doc, uploaded_at: this.now().toISOString() };
    v.updated_at = this.now().toISOString();
    await this.deps.repo.save(v);
    if (previous && previous.public_id !== doc.public_id) await this.deps.files.destroy(previous).catch(() => {});
    return v;
  }

  async submit(vendorId: string): Promise<VendorVerification> {
    const v = await this.getOrCreate(vendorId);
    assertEditable(v);
    const missing = missingForSubmission(v);
    if (missing.length) throw new VerificationError('Dossier incomplet : veuillez renseigner tous les champs et envoyer les deux justificatifs obligatoires.');
    // Les éléments à corriger repartent en vérification ; les éléments validés restent validés
    for (const [k, m] of Object.entries(v.review)) if (m?.status === 'to_fix') delete v.review[k as ReviewKey];
    v.status = 'submitted';
    v.submitted_at = this.now().toISOString();
    v.updated_at = v.submitted_at;
    await this.deps.repo.save(v);
    const vendor = await this.deps.repo.vendorContact(vendorId);
    await this.deps.notifier.submitted(vendor, v).catch(() => {});
    return v;
  }

  // ───────── Côté admin ─────────

  list(statuses: VerificationStatus[] = ['submitted']): Promise<VerificationListItem[]> {
    return this.deps.repo.list(statuses);
  }

  async detail(vendorId: string): Promise<{ verification: VendorVerification; vendor: { uid: string; name: string; email: string } }> {
    const verification = await this.deps.repo.get(vendorId);
    if (!verification) throw new VerificationError('Dossier introuvable.');
    return { verification, vendor: await this.deps.repo.vendorContact(vendorId) };
  }

  /** Marque un élément comme validé ou à corriger (sans changer le statut du dossier). */
  async mark(vendorId: string, key: unknown, status: unknown, note?: unknown): Promise<VendorVerification> {
    const v = await this.mustBeReviewable(vendorId);
    const parsed = parseReview({ [String(key)]: { status, note } });
    const k = Object.keys(parsed)[0] as ReviewKey | undefined;
    if (!k) throw new VerificationError('Élément ou statut invalide.');
    if (parsed[k]!.status === 'to_fix' && !parsed[k]!.note) throw new VerificationError('Indiquez ce que le prestataire doit corriger.');
    v.review[k] = parsed[k]!;
    v.updated_at = this.now().toISOString();
    await this.deps.repo.save(v);
    return v;
  }

  /** Renvoie le dossier au prestataire avec les corrections demandées. */
  async requestChanges(vendorId: string, message?: unknown): Promise<VendorVerification> {
    const v = await this.mustBeReviewable(vendorId);
    if (v.status !== 'submitted') throw new VerificationError('Le prestataire n’a pas (re)soumis son dossier.');
    const toFix = (Object.entries(v.review) as [ReviewKey, { status: string; note?: string }][]).filter(([, m]) => m.status === 'to_fix');
    if (!toFix.length) throw new VerificationError('Marquez au moins un élément « à corriger » avant de demander des corrections.');
    v.status = 'changes_requested';
    v.admin_message = typeof message === 'string' ? message.trim().slice(0, 1000) : undefined;
    v.updated_at = this.now().toISOString();
    await this.deps.repo.save(v);
    const vendor = await this.deps.repo.vendorContact(vendorId);
    await this.deps.notifier.changesRequested(vendor, toFix.map(([k, m]) => ({ label: FIELD_LABELS[k], note: m.note })), v.admin_message).catch(() => {});
    return v;
  }

  /** Tout est bon : le compte est officiellement activé. */
  async validate(vendorId: string): Promise<VendorVerification> {
    const v = await this.mustBeReviewable(vendorId);
    if (v.status !== 'submitted') throw new VerificationError('Le prestataire n’a pas (re)soumis son dossier.');
    const blocking = Object.values(v.review).some((m) => m?.status === 'to_fix');
    if (blocking) throw new VerificationError('Des éléments sont encore marqués « à corriger ».');
    for (const k of ['identity', 'registration'] as const) if (!v.documents[k]) throw new VerificationError('Justificatif manquant.');
    const now = this.now().toISOString();
    v.status = 'validated';
    v.validated_at = now;
    v.admin_message = undefined;
    v.updated_at = now;
    await this.deps.repo.save(v);
    await this.deps.repo.setVendorValidated(vendorId, true);
    await this.deps.notifier.validated(await this.deps.repo.vendorContact(vendorId)).catch(() => {});
    return v;
  }

  /** Refus définitif : le profil et toutes ses données seront supprimés après un délai de 30 jours. */
  async reject(vendorId: string, reason: unknown): Promise<VendorVerification> {
    const v = await this.mustBeReviewable(vendorId);
    const why = typeof reason === 'string' ? reason.trim().slice(0, 1000) : '';
    if (!why) throw new VerificationError('Indiquez le motif du refus.');
    const now = this.now();
    const deletion = new Date(now.getTime() + DELETION_DELAY_DAYS * 86_400_000).toISOString();
    v.status = 'rejected';
    v.rejected_at = now.toISOString();
    v.deletion_scheduled_at = deletion;
    v.admin_message = why;
    v.updated_at = v.rejected_at;
    await this.deps.repo.save(v);
    await this.deps.repo.setVendorValidated(vendorId, false);
    await this.deps.notifier.rejected(await this.deps.repo.vendorContact(vendorId), why, deletion).catch(() => {});
    return v;
  }

  /** Tâche planifiée : supprime les dossiers refusés dont le délai est échu (profil + pièces privées). */
  async purgeDue(): Promise<{ deleted: string[] }> {
    const ids = await this.deps.repo.dueForDeletion(this.now().toISOString());
    const deleted: string[] = [];
    for (const id of ids) {
      const v = await this.deps.repo.get(id);
      if (!v || v.status !== 'rejected') continue;
      for (const d of Object.values(v.documents)) if (d) await this.deps.files.destroy(d).catch(() => {});
      const vendor = await this.deps.repo.vendorContact(id);
      await this.deps.repo.eraseVendor(id, vendor.name);
      deleted.push(id);
    }
    return { deleted };
  }

  private async mustBeReviewable(vendorId: string): Promise<VendorVerification> {
    const v = await this.deps.repo.get(vendorId);
    if (!v) throw new VerificationError('Dossier introuvable.');
    if (v.status === 'incomplete') throw new VerificationError('Le prestataire n’a pas encore soumis son dossier.');
    if (v.status === 'validated' || v.status === 'rejected') throw new VerificationError('Ce dossier est déjà clôturé.');
    return v;
  }
}

export { validateCompanyField };
export type { CompanyField };
