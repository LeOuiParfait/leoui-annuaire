import { adminAuth, adminDb } from '@/lib/firebase-admin';
import type { VendorErasureRepository } from './vendor-erasure.repository.interface';

const chunk = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

export class AdminVendorErasureRepository implements VendorErasureRepository {
  async getVendor(id: string) {
    const snap = await adminDb.collection('vendors').doc(id).get();
    if (!snap.exists) return null;
    const x = snap.data() as Record<string, any>;
    return {
      id: snap.id, uid: String(x.uid || snap.id), name: String(x.name || ''),
      stripeSubscriptionId: x.stripeSubscriptionId || undefined, paypalSubscriptionId: x.paypalSubscriptionId || undefined,
    };
  }

  async isAdminAccount(uid: string) {
    try { return (await adminAuth.getUser(uid)).customClaims?.role === 'admin'; } catch { return false; }
  }

  async findIds(collection: string, field: string, values: string[]) {
    const out = new Set<string>();
    for (const part of chunk(values, 10)) {
      (await adminDb.collection(collection).where(field, 'in', part).select().get()).docs.forEach((d) => out.add(d.id));
    }
    return Array.from(out);
  }

  async deleteDocs(collection: string, ids: string[]) {
    for (const part of chunk(ids, 400)) {
      const batch = adminDb.batch();
      part.forEach((id) => batch.delete(adminDb.collection(collection).doc(id)));
      await batch.commit();
    }
  }

  async deleteAuthUser(uid: string) {
    try { await adminAuth.deleteUser(uid); return true; } catch (e: any) {
      if (e?.code === 'auth/user-not-found') return false;
      throw e;
    }
  }
}
