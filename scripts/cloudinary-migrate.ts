// Migration des médias Cloudinary de l'ancien compte vers le nouveau compte LeOui.net.
//
//   npx tsx scripts/cloudinary-migrate.ts --from=ANCIEN_CLOUD            → SIMULATION : liste ce qui serait migré, ne modifie rien
//   npx tsx scripts/cloudinary-migrate.ts --from=ANCIEN_CLOUD --apply    → copie les fichiers vers le nouveau compte puis met à jour Firestore
//
// Sécurité :
//  - l'ancien compte n'est jamais modifié ni vidé (les anciens liens continuent de fonctionner) ;
//  - la correspondance ancien lien → nouveau lien est enregistrée dans scripts/.cloudinary-migration-map.json
//    (reprise possible si le script est interrompu, retour arrière possible) ;
//  - un fichier déjà copié n'est pas recopié.
//
// Prérequis (.env.local) : NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME = NOUVEAU compte, CLOUDINARY_API_KEY / SECRET du nouveau compte,
// NEXT_PUBLIC_CLOUDINARY_LEGACY_CLOUDS = ancien(s) compte(s), identifiants Firebase admin.
import { existsSync, readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';

process.loadEnvFile('.env.local');
const { signParams, cloudinaryPrivateConfigured } = await import('../src/lib/cloudinary-private');
const { CLOUDINARY_CLOUD_NAME, legacyCloudNames } = await import('../src/lib/cloudinary-config');
const adminNs: any = await import('firebase-admin');
const admin = adminNs.default ?? adminNs;

const APPLY = process.argv.includes('--apply');
const MAP_FILE = resolve('scripts/.cloudinary-migration-map.json');
const fromArg = process.argv.find((a) => a.startsWith('--from='))?.slice(7);
const OLD = (fromArg ? fromArg.split(',') : legacyCloudNames()).map((c) => c.trim()).filter((c) => c && c !== CLOUDINARY_CLOUD_NAME);

if (!cloudinaryPrivateConfigured()) throw new Error('Config incomplète : cloud name, CLOUDINARY_API_KEY et CLOUDINARY_API_SECRET requis.');
if (OLD.length === 0) throw new Error('Indiquez l’ancien compte : npx tsx scripts/cloudinary-migrate.ts --from=ancien_cloud_name');

admin.initializeApp({
  credential: admin.credential.cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  }),
});
const db = admin.firestore();

const URL_RE = new RegExp(`https://res\\.cloudinary\\.com/(?:${OLD.map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})/[^\\s"'<>)]+`, 'g');
const map: Record<string, string> = existsSync(MAP_FILE) ? JSON.parse(readFileSync(MAP_FILE, 'utf-8')) : {};

// ── 1. Parcours de toutes les collections (sous-collections comprises) ──
type Hit = { path: string; fields: Record<string, any> };
const urls = new Set<string>();
const hits: Hit[] = [];
const perCollection: Record<string, number> = {};

const rewrite = (v: any, fn: (url: string) => string): any => {
  if (typeof v === 'string') return v.replace(URL_RE, (u) => fn(u));
  if (Array.isArray(v)) return v.map((x) => rewrite(x, fn));
  if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) {
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, rewrite(x, fn)]));
  }
  return v;
};

async function scanCollection(col: any) {
  const snap = await col.get();
  for (const doc of snap.docs) {
    const data = doc.data();
    const changed: Record<string, any> = {};
    for (const [k, v] of Object.entries(data)) {
      const found: string[] = [];
      const next = rewrite(v, (u) => { found.push(u); return u; });
      if (found.length) {
        found.forEach((u) => urls.add(u));
        changed[k] = next;
      }
    }
    if (Object.keys(changed).length) {
      hits.push({ path: doc.ref.path, fields: changed });
      const root = doc.ref.path.split('/')[0];
      perCollection[root] = (perCollection[root] || 0) + 1;
    }
    for (const sub of await doc.ref.listCollections()) await scanCollection(sub);
  }
}

console.log(`Anciens comptes : ${OLD.join(', ')}  →  nouveau compte : ${CLOUDINARY_CLOUD_NAME}`);
console.log(APPLY ? 'MODE APPLICATION' : 'MODE SIMULATION (aucune modification)');
for (const col of await db.listCollections()) await scanCollection(col);
console.log(`\n${urls.size} fichiers distincts référencés dans ${hits.length} documents :`);
Object.entries(perCollection).forEach(([c, n]) => console.log(`  - ${c} : ${n} document(s)`));

if (!APPLY) {
  console.log('\nSimulation terminée. Relancez avec --apply pour migrer.');
  process.exit(0);
}

// ── 2. Copie des fichiers vers le nouveau compte (Cloudinary va chercher le fichier à l'URL source) ──
function parse(url: string) {
  const m = url.match(/^https:\/\/res\.cloudinary\.com\/([^/]+)\/(image|video|raw)\/upload\/(.+)$/);
  if (!m) return null;
  const [, cloud, resource, rest] = m;
  const parts = rest.split('/');
  const trans: string[] = [];
  while (parts.length > 1 && !/^v\d+$/.test(parts[0]) && /[,_]/.test(parts[0]) && parts.length > 2) trans.push(parts.shift()!);
  if (/^v\d+$/.test(parts[0])) parts.shift();
  const path = parts.join('/');
  const publicId = resource === 'raw' ? path : path.replace(/\.[A-Za-z0-9]+$/, '');
  const base = `https://res.cloudinary.com/${cloud}/${resource}/upload/${/^v\d+$/.test(rest.split('/')[trans.length] || '') ? rest.split('/')[trans.length] + '/' : ''}${path}`;
  return { cloud, resource, publicId, trans, base };
}

async function copyOne(url: string): Promise<string | null> {
  if (map[url]) return map[url];
  const p = parse(url);
  if (!p) return null;
  const folder = p.publicId.includes('/') ? p.publicId.slice(0, p.publicId.lastIndexOf('/')) : '';
  const name = p.publicId.slice(p.publicId.lastIndexOf('/') + 1);
  const params: Record<string, string | number> = { public_id: name, timestamp: Math.floor(Date.now() / 1000), overwrite: 'false', ...(folder ? { folder } : {}) };
  const fd = new FormData();
  Object.entries({ ...params, file: p.base, api_key: process.env.CLOUDINARY_API_KEY!, signature: signParams(params) }).forEach(([k, v]) => fd.append(k, String(v)));
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${p.resource}/upload`, { method: 'POST', body: fd });
  const json: any = await res.json();
  if (!res.ok) {
    // « already exists » : le fichier a déjà été copié lors d'un essai précédent
    if (/already exists/i.test(json?.error?.message || '')) {
      return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/${p.resource}/upload/${p.trans.length ? p.trans.join('/') + '/' : ''}${p.publicId}${p.resource === 'raw' ? '' : '.' + (url.split('.').pop() || 'jpg')}`;
    }
    console.error(`  ✖ ${url} : ${json?.error?.message}`);
    return null;
  }
  const out = json.secure_url as string;
  return p.trans.length ? out.replace('/upload/', `/upload/${p.trans.join('/')}/`) : out;
}

const list = [...urls];
let done = 0;
let failed = 0;
const workers = Array.from({ length: 4 }, async () => {
  while (list.length) {
    const url = list.pop()!;
    const next = await copyOne(url);
    if (next) map[url] = next; else failed++;
    if (++done % 10 === 0) { writeFileSync(MAP_FILE, JSON.stringify(map, null, 2)); console.log(`  ${done}/${urls.size}`); }
  }
});
await Promise.all(workers);
writeFileSync(MAP_FILE, JSON.stringify(map, null, 2));
console.log(`Fichiers copiés : ${Object.keys(map).length}/${urls.size}${failed ? ` (${failed} échec(s))` : ''}`);
if (failed) {
  console.error('Des fichiers n’ont pas pu être copiés : Firestore n’est PAS modifié. Corrigez puis relancez (les fichiers déjà copiés sont conservés).');
  process.exit(1);
}

// ── 3. Mise à jour de Firestore (uniquement les champs concernés) ──
let updated = 0;
for (const h of hits) {
  const patch = Object.fromEntries(Object.entries(h.fields).map(([k, v]) => [k, rewrite(v, (u) => map[u] || u)]));
  await db.doc(h.path).update(patch);
  updated++;
}
console.log(`\nTerminé : ${updated} documents mis à jour. L’ancien compte n’a pas été modifié.`);
process.exit(0);
