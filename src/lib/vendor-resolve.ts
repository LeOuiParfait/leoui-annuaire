import { collection, documentId, getDocs, limit, query, where } from 'firebase/firestore';
import { db } from './firebase';
import { slugifyVendorName, vendorParamSlug, vendorParamToId } from './vendor-slug';

// Résolution côté client d'un segment "<slug>--<id4>" (ou id complet) vers
// l'id Firestore réel, par requête préfixe sur documentId.
export async function resolveVendorDocId(param: string): Promise<string> {
  const suffix = vendorParamToId(param);
  if (!suffix || suffix.length >= 8) return suffix;
  try {
    const q = query(
      collection(db, 'vendors'),
      where(documentId(), '>=', suffix),
      where(documentId(), '<=', `${suffix}`),
      limit(10),
    );
    const snap = await getDocs(q);
    if (snap.empty) return suffix;
    const slugPart = vendorParamSlug(param);
    if (slugPart) {
      const byName = snap.docs.find((d) => slugifyVendorName((d.data() as any)?.name || '') === slugPart);
      if (byName) return byName.id;
    }
    return snap.docs[0].id;
  } catch {
    return suffix;
  }
}
