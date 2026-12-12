#!/usr/bin/env node
/**
 * Synchronise les offres d'abonnement (PAID_PLANS dans src/lib/subscription-plans.ts)
 * vers PayPal : produits catalogue (nom, description, logo) + plans de facturation
 * mensuels EUR, puis écrit les plan_id (P-...) résultants dans .env.local (PAYPAL_PLAN_*).
 *
 * Idempotent : met à jour nom/description, ne recrée un plan que si le montant diffère
 * (les prix des plans PayPal sont immuables) ou s'il est introuvable/désactivé.
 *
 * Usage :
 *   node scripts/sync-paypal-plans.mjs           # compte défini par PAYPAL_ENV (.env.local)
 *   node scripts/sync-paypal-plans.mjs --dry-run # aperçu sans rien toucher
 */

import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ENV_PATH = join(ROOT, '.env.local');
const DRY = process.argv.includes('--dry-run');
const SITE = 'https://www.leoui.net';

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
const BASE = (env.PAYPAL_ENV || 'sandbox').toLowerCase() === 'live'
  ? 'https://api-m.paypal.com'
  : 'https://api-m.sandbox.paypal.com';
if (!env.PAYPAL_CLIENT_ID || !env.PAYPAL_CLIENT_SECRET) {
  console.error('PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET manquants dans .env.local');
  process.exit(1);
}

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
    const get = (f) => { const r = block.match(new RegExp(`^\\s*${f}:\\s*'((?:\\\\'|[^'])*)'`, 'm')); return r ? unesc(r[1]) : ''; };
    const plan = {
      id: get('id'), name: get('name'), tagline: get('tagline'), audience: get('audience'),
      goals: strList(block, 'goals'), features: strList(block, 'features'),
      price: Number(block.match(/price:\s*(\d+)/)?.[1] || 0),
    };
    if (!plan.id || !plan.name || !plan.price) throw new Error(`Plan incomplet : ${plan.id}`);
    plans.push(plan);
  }
  if (plans.length !== 3) throw new Error(`3 plans attendus, ${plans.length} trouvés`);
  return plans;
}

// ---------- PayPal REST ----------
let TOKEN = null;
async function api(method, path, body) {
  if (!TOKEN) {
    const r = await fetch(`${BASE}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${env.PAYPAL_CLIENT_ID}:${env.PAYPAL_CLIENT_SECRET}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });
    const d = await r.json();
    if (!r.ok || !d?.access_token) throw new Error(d?.error_description || d?.error || 'Token PayPal impossible');
    TOKEN = d.access_token;
  }
  const r = await fetch(`${BASE}${path}`, {
    method,
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (r.status === 404) return { notFound: true };
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status}: ${d?.message || JSON.stringify(d).slice(0, 300)}`);
  return d;
}

function productPayload(plan) {
  return {
    name: plan.name,
    description: `${plan.tagline} : ${plan.audience}`.replace(/\s+/g, ' ').trim().slice(0, 256),
    type: 'SERVICE',
    category: 'SOFTWARE',
    image_url: `${SITE}/symbole.png`,
    home_url: SITE,
  };
}

function planPayload(productId, plan) {
  return {
    product_id: productId,
    name: `${plan.name} - ${plan.price} €/mois`,
    description: `${plan.tagline} : ${plan.audience}`.replace(/\s+/g, ' ').trim().slice(0, 256),
    status: 'ACTIVE',
    billing_cycles: [{
      frequency: { interval_unit: 'MONTH', interval_count: 1 },
      tenure_type: 'REGULAR',
      sequence: 1,
      total_cycles: 0,
      pricing_scheme: { fixed_price: { value: String(plan.price), currency_code: 'EUR' } },
    }],
    payment_preferences: {
      auto_bill_outstanding: true,
      setup_fee: { value: '0', currency_code: 'EUR' },
      setup_fee_failure_action: 'CONTINUE',
      payment_failure_threshold: 1,
    },
    taxes: { percentage: '0', inclusive: true },
  };
}

function planMonthlyAmount(plan) {
  const cycle = (plan.billing_cycles || []).find((c) => c.tenure_type === 'REGULAR');
  const f = cycle?.frequency;
  const v = Number(cycle?.pricing_scheme?.fixed_price?.value || 0);
  return f?.interval_unit === 'MONTH' && f?.interval_count === 1 ? v : 0;
}

async function syncPlan(plan) {
  const envKey = `PAYPAL_PLAN_${plan.id.toUpperCase()}`;
  const configured = env[envKey] || '';
  let existing = null;
  if (configured) {
    const res = await api('GET', `/v1/billing/plans/${configured}`);
    if (!res.notFound && res.status !== 'CANCELLED') existing = res;
  }

  // Produit : celui du plan existant, sinon création
  let productId = existing?.product_id || '';
  if (!productId) {
    const prod = await api('POST', '/v1/catalogs/products', productPayload(plan));
    productId = prod.id;
  } else {
    const { name, description, image_url, home_url } = productPayload(plan);
    await api('PATCH', `/v1/catalogs/products/${productId}`, [
      { op: 'replace', path: '/name', value: name },
      { op: 'replace', path: '/description', value: description },
      { op: 'add', path: '/image_url', value: image_url },
      { op: 'add', path: '/home_url', value: home_url },
    ]);
  }

  if (existing) {
    const desc = `${plan.tagline} : ${plan.audience}`.replace(/\s+/g, ' ').trim().slice(0, 256);
    await api('PATCH', `/v1/billing/plans/${existing.id}`, [
      { op: 'replace', path: '/name', value: `${plan.name} - ${plan.price} €/mois` },
      { op: 'add', path: '/description', value: desc },
    ]);
    if (planMonthlyAmount(existing) === plan.price) {
      return { planId: existing.id, productId, created: false };
    }
    // Prix immuable : désactiver l'ancien et en créer un nouveau
    await api('POST', `/v1/billing/plans/${existing.id}/deactivate`);
  }

  const created = await api('POST', '/v1/billing/plans', planPayload(productId, plan));
  return { planId: created.id, productId, created: true };
}

function writeEnvPlan(planId, value) {
  const key = `PAYPAL_PLAN_${planId.toUpperCase()}`;
  const content = readFileSync(ENV_PATH, 'utf8');
  if (new RegExp(`^${key}=`, 'm').test(content)) {
    writeFileSync(ENV_PATH, content.replace(new RegExp(`^${key}=.*$`, 'm'), `${key}=${value}`));
  } else {
    writeFileSync(ENV_PATH, content.replace(/\s*$/, '') + `\n${key}=${value}\n`);
  }
}

// ---------- Main ----------
const plans = parsePlans();
console.log(`PayPal ${env.PAYPAL_ENV === 'live' ? 'LIVE' : 'sandbox'}${DRY ? ' (dry-run)' : ''} - ${plans.length} offres à synchroniser\n`);

for (const plan of plans) {
  if (DRY) {
    console.log(`${plan.id}: ${plan.name} - ${plan.price} €/mois - ${plan.features.length} features`);
    continue;
  }
  const { planId, productId, created } = await syncPlan(plan);
  writeEnvPlan(plan.id, planId);
  console.log(`${created ? 'CRÉÉ ' : 'MAJ  '} ${planId}  ${plan.name} - ${plan.price} €/mois  (produit ${productId})`);
}
if (!DRY) console.log('\n.env.local mis à jour avec les P-... de chaque offre.');
