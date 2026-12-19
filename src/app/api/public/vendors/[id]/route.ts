import { NextResponse } from 'next/server';
import { admin, adminDb } from '@/lib/firebase-admin';
import { resolveVendorSnap } from '@/lib/vendor-profile-seo';

export async function GET(req: Request, ctx: { params: { id: string } }) {
  try {
    const param = ctx?.params?.id;
    const viewer = new URL(req.url).searchParams.get('viewer') || '';
    if (!param) return NextResponse.json({ ok: false, error: 'Missing id' }, { status: 400 });

    const vendorSnap = await resolveVendorSnap(param);

    if (!vendorSnap || !vendorSnap.exists || (vendorSnap.data() as any)?.status === 'inactive') {
      return NextResponse.json({ ok: true, vendor: null, reviews: [], promotions: [], similarVendors: [] });
    }

    const vendorId = vendorSnap.id;
    const vendorData = vendorSnap.data() || {};

    const [reviewsSnap, promoSnap] = await Promise.all([
      adminDb.collection('reviews').where('vendor_id', '==', vendorId).get(),
      adminDb.collection('promotions')
        .where('vendor_id', '==', vendorId)
        .where('status', '==', 'active')
        .get(),
    ]);

    let similar: any[] = [];
    const cat = (vendorData as any)?.category;
    if (cat) {
      const simSnap = await adminDb.collection('vendors').where('category', '==', cat).limit(12).get();
      similar = simSnap.docs
        .filter((d) => d.id !== vendorId && (d.data() as any)?.status !== 'inactive')
        .slice(0, 3)
        .map((d) => {
          const data = d.data() || {};
          return {
            ...data,
            id: d.id,
            imageUrl: (Array.isArray((data as any).images) && (data as any).images[0]) || (data as any).imageUrl || (data as any).photo || '',
          };
        });
    }

    const isOwnProfile = !!viewer && (viewer === vendorId || viewer === (vendorData as any)?.uid);
    if (!isOwnProfile) {
      await adminDb.collection('vendors').doc(vendorId).set(
        {
          viewCount: admin.firestore.FieldValue.increment(1),
          lastViewedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    }

    const publishedReviews = reviewsSnap.docs
      .map((d) => ({ ...d.data(), id: d.id }))
      .filter((r: any) => r.status !== 'pending');

    // Photo de profil des couples résolue côté serveur : visible aussi pour un visiteur non connecté.
    const missingIds = Array.from(new Set(publishedReviews.filter((r: any) => !r.client_photo && r.client_id).map((r: any) => String(r.client_id))));
    const photoById: Record<string, string> = {};
    await Promise.all(
      missingIds.map(async (cid) => {
        for (const col of ['clients', 'profiles']) {
          try {
            const c = (await adminDb.collection(col).doc(cid).get()).data() as any;
            const photo = c?.photo || c?.photoURL || '';
            if (photo) { photoById[cid] = photo; return; }
          } catch {}
        }
      })
    );
    // Données personnelles des auteurs d'avis jamais exposées publiquement (e-mail, jeton d'invitation)
    const reviews = publishedReviews.map((r: any) => {
      const { client_email, invitation_token, ...safe } = r;
      return { ...safe, client_photo: r.client_photo || photoById[String(r.client_id)] || '' };
    });
    const promotions = promoSnap.docs.map((d) => ({ ...d.data(), id: d.id }));

    const vendor = {
      ...vendorData,
      id: vendorId,
      imageUrl: (Array.isArray((vendorData as any).images) && (vendorData as any).images[0]) || (vendorData as any).imageUrl || (vendorData as any).photo || '',
      videos: (vendorData as any).videos || [],
      reportages: (vendorData as any).reportages || [],
      hasPromo: promotions.length > 0,
    };

    return NextResponse.json({ ok: true, vendor, reviews, promotions, similarVendors: similar });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || String(e) }, { status: 500 });
  }
}
