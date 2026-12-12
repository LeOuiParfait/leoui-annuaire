#!/usr/bin/env node
/**
 * Synchronise les offres d'abonnement (PAID_PLANS dans src/lib/subscription-plans.ts)
 * vers Stripe : produits (nom, description, features, metadata) + prix mensuels EUR,
 * puis écrit les price_... résultants dans .env.local (STRIPE_PRICE_*).
 *
 * Idempotent : relançable à volonté, ne crée des prix que si le montant diffère.
 *
 * Usage :
 *   node scripts/sync-stripe-plans.mjs           # compte défini par STRIPE_SECRET_KEY (.env.local)
 *   node scripts/sync-stripe-plans.mjs --live    # compte LIVE via STRIPE_LIVE_SECRET_KEY (.env.local)
 */

import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import Stripe from 'stripe';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ENV_PATH = join(ROOT, '.env.local');
const LIVE = process.argv.includes('--live');
const DRY = process.argv.includes('--dry-run');

// ---------- .env.local ----------
function parseEnv(path) {
  const out = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) out[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '');
  }
  return out;
}

const env = parseEnv(ENV_PATH);
const secretKey = (LIVE && env.STRIPE_LIVE_SECRET_KEY) || env.STRIPE_SECRET_KEY || '';
if (!secretKey) {
  console.error('Aucune clé Stripe trouvée dans .env.local (STRIPE_SECRET_KEY).');
  process.exit(1);
}
const IS_LIVE = secretKey.startsWith('sk_live');
if (LIVE && !IS_LIVE) {
  console.error(`--live demandé mais la clé est une clé test (${secretKey.slice(0, 7)}...). Mets sk_live_ dans STRIPE_SECRET_KEY ou STRIPE_LIVE_SECRET_KEY.`);
  process.exit(1);
}
const stripe = new Stripe(secretKey);

// ---------- Lecture de PAID_PLANS (source de vérité des cartes d'offres) ----------
function parsePlans() {
  const src = readFileSync(join(ROOT, 'src/lib/subscription-plans.ts'), 'utf8');
  const unesc = (s) => s.replace(/\\'/g, "'").replace(/\\u2019/g, '’');
  const strList = (block, field) => {
    const m = block.match(new RegExp(field + String.raw`:\s*\[([\s\S]*?)\]`));
    if (!m) return [];
    return [...m[1].matchAll(/'((?:\\'|[^'])*)'/g)].map((x) => unesc(x[1]));
  };
  const arr = src.match(/PAID_PLANS[^=]*=\s*\[([\s\S]*?)\n\];/)?.[1];
  if (!arr) throw new Error('PAID_PLANS introuvable dans subscription-plans.ts');
  const plans = [];
  for (const m of arr.matchAll(/\{([\s\S]*?)\}/g)) {
    const block = m[1];
    const get = (f) => { const m = block.match(new RegExp(`^\\s*${f}:\\s*'((?:\\\\'|[^'])*)'`, 'm')); return m ? unesc(m[1]) : ''; };
    const id = get('id'), name = get('name');
    const price = Number(block.match(/price:\s*(\d+)/)?.[1] || 0);
    const plan = {
      id, name,
      tagline: get('tagline'), audience: get('audience'),
      goals: strList(block, 'goals'), features: strList(block, 'features'),
      price,
    };
    if (!id || !name || !price) throw new Error(`Plan incomplet dans subscription-plans.ts : ${JSON.stringify({ id, name, price })}`);
    plans.push(plan);
  }
  if (plans.length !== 3) throw new Error(`3 plans attendus, ${plans.length} trouvés`);
  return plans;
}

// ---------- Sync Stripe ----------
async function findProduct(plan) {
  // 1) via l'env (prod_ ou price_ -> product)
  const configured = env[`STRIPE_PRICE_${plan.id.toUpperCase()}`];
  if (configured?.startsWith('prod_')) {
    try { return await stripe.products.retrieve(configured); } catch { /* stale */ }
  }
  // 2) via metadata planId ou nom hérité ('starter'/'pro'/'elite')
  for await (const p of stripe.products.list({ limit: 100 })) {
    if (p.metadata?.planId === plan.id) return p;
  }
  for await (const p of stripe.products.list({ limit: 100 })) {
    if (p.name.toLowerCase() === plan.id) return p;
  }
  return null;
}

async function upsertProduct(plan) {
  const description = `${plan.tagline} : ${plan.audience}`.replace(/\s+/g, ' ').trim();
  const payload = {
    name: plan.name,
    description,
    images: ['https://www.leoui.net/symbole.png'],
    metadata: { planId: plan.id, tier: plan.id, source: 'leoui-sync' },
    marketing_features: [...plan.features, ...plan.goals].map((name) => ({ name })),
  };
  const existing = await findProduct(plan);
  if (existing) {
    const p = await stripe.products.update(existing.id, payload);
    return { product: p, created: false };
  }
  const p = await stripe.products.create(payload);
  return { product: p, created: true };
}

async function syncPrice(productId, plan) {
  const monthly = await stripe.prices.list({ product: productId, active: true, recurring: { interval: 'month' }, limit: 20 });
  const wanted = plan.price * 100;
  const match = monthly.data.find((p) => p.unit_amount === wanted && p.currency === 'eur');
  if (match) {
    await stripe.products.update(productId, { default_price: match.id });
    return { price: match, created: false, archived: monthly.data.filter((p) => p.id !== match.id) };
  }
  const price = await stripe.prices.create({
    product: productId,
    unit_amount: wanted,
    currency: 'eur',
    recurring: { interval: 'month' },
    nickname: `${plan.name} - ${plan.price} €/mois`,
    metadata: { planId: plan.id },
  });
  await stripe.products.update(productId, { default_price: price.id });
  return { price, created: true, archived: monthly.data };
}

function writeEnvPrice(planId, priceId) {
  const key = `STRIPE_PRICE_${planId.toUpperCase()}`;
  const content = readFileSync(ENV_PATH, 'utf8');
  if (new RegExp(`^${key}=`, 'm').test(content)) {
    writeFileSync(ENV_PATH, content.replace(new RegExp(`^${key}=.*$`, 'm'), `${key}=${priceId}`));
  } else {
    writeFileSync(ENV_PATH, content.replace(/\s*$/, '') + `\n${key}=${priceId}\n`);
  }
}

// ---------- Main ----------
const plans = parsePlans();
console.log(`Mode ${IS_LIVE ? 'LIVE' : 'test'}${DRY ? ' (dry-run)' : ''} — ${plans.length} offres à synchroniser\n`);

for (const plan of plans) {
  if (DRY) {
    console.log(`${plan.id}: ${plan.name} — ${plan.price} €/mois — ${plan.features.length} features, ${plan.goals.length} objectifs`);
    continue;
  }
  const { product, created } = await upsertProduct(plan);
  const { price, created: priceCreated, archived } = await syncPrice(product.id, plan);
  for (const old of archived) {
    await stripe.prices.update(old.id, { active: false });
  }
  writeEnvPrice(plan.id, price.id);
  console.log(`${created ? 'CRÉÉ ' : 'MAJ  '} ${product.id}  ${product.name}`);
  console.log(`     prix ${price.id} = ${price.unit_amount / 100} €/${price.recurring.interval} ${priceCreated ? '(nouveau)' : '(inchangé)'}${archived.length ? ` — ${archived.length} ancien(s) prix archivé(s)` : ''}`);
}
if (!DRY) console.log('\n.env.local mis à jour avec les price_... de chaque offre.');
