// Marque tous les prestataires EXISTANTS comme déjà validés (aucun justificatif demandé).
//   npx tsx scripts/backfill-verifications.ts          → simulation
//   npx tsx scripts/backfill-verifications.ts --apply  → écrit les dossiers « validé d'office »
process.loadEnvFile('.env.local');
const adminNs: any = await import('firebase-admin');
const admin = adminNs.default ?? adminNs;
admin.initializeApp({
  credential: admin.credential.cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\n/g, '\n'),
  }),
});
const db = admin.firestore();
const APPLY = process.argv.includes('--apply');
const vendors = await db.collection('vendors').get();
let created = 0, skipped = 0;
for (const v of vendors.docs) {
  const ref = db.collection('vendor_verifications').doc(v.id);
  if ((await ref.get()).exists) { skipped++; continue; }
  created++;
  if (APPLY) {
    const now = new Date().toISOString();
    await ref.set({ vendor_id: v.id, status: 'validated', company: {}, documents: {}, review: {}, grandfathered: true, validated_at: now, updated_at: now });
  }
}
console.log(`${vendors.size} prestataires : ${created} ${APPLY ? 'marqués validés' : 'à marquer validés (simulation)'}, ${skipped} déjà traités.`);
process.exit(0);
export {};
