// Vérifie la config Cloudinary privée : npx tsx scripts/cloudinary-selftest.ts
// (envoi privé d'un pixel, lien public refusé, lien signé accepté, nettoyage)
process.loadEnvFile('.env.local');
const { signedPrivateUpload, privateDownloadUrl, destroyPrivate, cloudinaryPrivateConfigured } = await import('../src/lib/cloudinary-private');

if (!cloudinaryPrivateConfigured()) {
  console.error('Config incomplète : NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY et CLOUDINARY_API_SECRET sont requis.');
  process.exit(1);
}
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const up = signedPrivateUpload('leoui_private/verifications/_selftest');
const fd = new FormData();
for (const [k, v] of Object.entries(up.fields)) fd.append(k, String(v));
fd.append('file', new Blob([png], { type: 'image/png' }), 't.png');
const r = await fetch(up.url, { method: 'POST', body: fd });
const j: any = await r.json();
console.log('1. envoi privé        :', r.status, j.error?.message || `${j.type} / ${j.public_id}`);
if (!r.ok) process.exit(1);
const pub = await fetch(`https://res.cloudinary.com/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload/${j.public_id}.png`);
console.log('2. lien public        :', pub.status, '(doit être refusé : 401/404)');
const dl = await fetch(privateDownloadUrl({ publicId: j.public_id, resourceType: j.resource_type, format: j.format }));
console.log('3. lien signé (5 min) :', dl.status, dl.headers.get('content-type'), '(doit être 200)');
await destroyPrivate(j.public_id, j.resource_type);
console.log('4. fichier de test supprimé');
process.exit(0);
export {};
