import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { getVendorErasureService } from '@/features/vendor-admin/server';
import type { VendorContact, VendorVerification, VerificationListItem, VerificationStatus } from '../domain/types';
import type { VerificationRepository } from './verification.repository.interface';

const COL = 'vendor_verifications';

export class AdminVerificationRepository implements VerificationRepository {
  private col = () => adminDb.collection(COL);

  async get(vendorId: string) {
    const d = await this.col().doc(vendorId).get();
    return d.exists ? ({ ...(d.data() as VendorVerification), vendor_id: vendorId }) : null;
  }

  async save(v: VendorVerification) {
    // `undefined` interdit par Firestore : on nettoie avant écriture
    await this.col().doc(v.vendor_id).set(JSON.parse(JSON.stringify(v)));
  }

  async list(statuses: VerificationStatus[]): Promise<VerificationListItem[]> {
    const snap = await this.col().where('status', 'in', statuses).get();
    const items = await Promise.all(
      snap.docs.map(async (d) => {
        const x = d.data() as VendorVerification;
        const vendor = ((await adminDb.collection('vendors').doc(d.id).get()).data() as any) || {};
        return {
          vendor_id: d.id,
          vendor_name: vendor.name || x.company?.legal_name || 'Prestataire',
          status: x.status,
          submitted_at: x.submitted_at,
          deletion_scheduled_at: x.deletion_scheduled_at,
        };
      }),
    );
    return items.sort((a, b) => String(a.submitted_at || '').localeCompare(String(b.submitted_at || '')));
  }

  async vendorContact(vendorId: string): Promise<VendorContact> {
    const v = ((await adminDb.collection('vendors').doc(vendorId).get()).data() as any) || {};
    const uid = v.uid || vendorId;
    let email = v.email || '';
    if (!email) {
      try {
        email = (await adminAuth.getUser(uid)).email || '';
      } catch {}
    }
    return { uid, name: v.name || 'Prestataire', email };
  }

  async vendorCreatedAt(vendorId: string) {
    const v = ((await adminDb.collection('vendors').doc(vendorId).get()).data() as any) || {};
    const c = v.createdAt ?? v.created_at;
    const d = c?.toDate ? c.toDate() : c ? new Date(c) : null;
    return d && !isNaN(d.getTime()) ? d.toISOString() : null;
  }

  async prefill(vendorId: string) {
    const v = ((await adminDb.collection('vendors').doc(vendorId).get()).data() as any) || {};
    const p = ((await adminDb.collection('profiles').doc(v.uid || vendorId).get()).data() as any) || {};
    const email = v.email || p.email || (await this.vendorContact(vendorId)).email;
    return {
      representative_name: p.name || '',
      legal_name: v.name || '',
      email,
      phone: p.phone || v.phone || '',
      category: v.category || '',
      address: v.address || '',
    } as Record<string, string>;
  }

  async setVendorValidated(vendorId: string, validated: boolean) {
    await adminDb
      .collection('vendors')
      .doc(vendorId)
      .set(
        validated
          ? { verificationStatus: 'validated', verified: true, status: 'active', verifiedAt: new Date().toISOString() }
          : { verificationStatus: 'rejected', verified: false, status: 'inactive' },
        { merge: true },
      );
  }

  async eraseVendor(vendorId: string, vendorName: string) {
    await getVendorErasureService().erase(vendorId, vendorName);
    await this.col().doc(vendorId).delete();
  }

  async dueForDeletion(nowIso: string) {
    const snap = await this.col().where('status', '==', 'rejected').get();
    return snap.docs.filter((d) => String((d.data() as any).deletion_scheduled_at || '9999') <= nowIso).map((d) => d.id);
  }
}
