import { cache } from 'react';
import { adminDb } from '@/lib/firebase-admin';
import { computeVendorScore } from '@/lib/subscription-plans';

/** Prestataires publics + villes actives, déjà triés par score. Partagé par l'API et les pages serveur. */
export const loadPublicVendors = cache(async () => {
  const now = new Date().toISOString();
  const [vendorsSnap, citiesSnap, promosSnap, verifiedSnap] = await Promise.all([
    adminDb.collection('vendors').limit(500).get(),
    adminDb.collection('cities').where('active', '==', true).get(),
    adminDb.collection('promotions').where('status', '==', 'active').get(),
    adminDb.collection('vendor_verifications').where('status', '==', 'validated').get(),
  ]);
  const verifiedVendorIds = new Set<string>(verifiedSnap.docs.map((d) => String(d.id)));

  const activePromoVendorIds = new Set<string>();
  promosSnap.docs.forEach((d) => {
    const data = d.data() as any;
    if (data.vendor_id && (!data.valid_to || data.valid_to >= now)) {
      activePromoVendorIds.add(String(data.vendor_id));
    }
  });

  const rawVendors = vendorsSnap.docs
    .map((d) => ({ ...d.data(), id: d.id }))
    .filter((v: any) => v?.name && v?.status !== 'inactive' && v?.status !== 'pending' && (verifiedVendorIds.has(String(v.id)) || v.verified === true || v.verificationStatus === 'validated'))
    .map((v: any) => ({
      id: String(v.id),
      uid: String(v.uid || v.id),
      name: String(v.name || ''),
      category: String(v.category || 'Autres'),
      location: String(v.location || ''),
      rating: Number(v.rating || 0),
      reviewCount: Number(v.reviewCount || 0),
      images: Array.isArray(v.images) ? v.images : [],
      imageUrl: (Array.isArray(v.images) && v.images[0]) || v.imageUrl || v.photo || '',
      startingPrice: String(v.startingPrice || ''),
      featured: Boolean(v.featured),
      hasPromo: activePromoVendorIds.has(String(v.id)) || activePromoVendorIds.has(String(v.uid || v.id)),
      description: String(v.description || ''),
      responseTime: String(v.responseTime || '48h'),
      status: String(v.status || 'active'),
      subscriptionTier: String(v.subscriptionTier || 'free'),
      subscriptionStatus: String(v.subscriptionStatus || 'inactive'),
      weddingsCompleted: Number(v.weddingsCompleted || 0),
      scoreAdjustment: Number(v.scoreAdjustment) || 0,
      adminRanks: (v.adminRanks && typeof v.adminRanks === 'object' ? v.adminRanks : {}) as Record<string, number>,
    }));

  const vendors = rawVendors
    .map((v: any) => ({ ...v, vendorScore: computeVendorScore(v) }))
    .sort((a: any, b: any) => b.vendorScore - a.vendorScore);

  const cities = citiesSnap.docs
    .map((d) => ({ ...d.data(), id: d.id }))
    .map((c: any) => String(c.name || ''))
    .filter(Boolean)
    .sort();

  return { vendors, cities };
});
