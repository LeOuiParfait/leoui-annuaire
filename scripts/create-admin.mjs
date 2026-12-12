#!/usr/bin/env node
/**
 * Crée (ou met à jour) un compte administrateur :
 *   1. Crée l'utilisateur Firebase Auth s'il n'existe pas (email vérifié)
 *   2. Met à jour le mot de passe si le compte existe déjà
 *   3. Pose le claim Firebase `role = 'admin'`
 *   4. Crée/merge le document users/{uid} dans Firestore
 *
 * Idempotent : relançable à volonté (réinitialise le mot de passe).
 *
 * Usage :
 *   node scripts/create-admin.mjs --password="MonMotDePasse" admin@exemple.fr
 *   node scripts/create-admin.mjs --password="xxx" mail1@a.fr mail2@b.fr   # même mdp
 *
 * Requiert dans .env.local : FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY
 */

import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import admin from 'firebase-admin';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ENV_PATH = join(ROOT, '.env.local');

const args = process.argv.slice(2);
const pwdArg = args.find((a) => a.startsWith('--password='));
const emails = args.filter((a) => !a.startsWith('--'));
const password = pwdArg ? pwdArg.slice('--password='.length) : '';

if (!emails.length || !password) {
  console.error('Usage : node scripts/create-admin.mjs --password="xxx" email1 [email2 ...]');
  process.exit(1);
}
if (password.length < 10) {
  console.error('Mot de passe trop court (10 caractères minimum recommandé).');
  process.exit(1);
}

function parseEnv(path) {
  const out = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) out[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '');
  }
  return out;
}

const env = parseEnv(ENV_PATH);
const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = env;
if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) {
  console.error('FIREBASE_* (service account) manquant dans .env.local');
  process.exit(1);
}

admin.initializeApp({
  credential: admin.credential.cert({
    projectId: FIREBASE_PROJECT_ID,
    clientEmail: FIREBASE_CLIENT_EMAIL,
    privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
  }),
  projectId: FIREBASE_PROJECT_ID,
});

const db = admin.firestore();

for (const email of emails) {
  if (!email.includes('@')) {
    console.error(`Email invalide : ${email}`);
    continue;
  }
  let user;
  try {
    user = await admin.auth().getUserByEmail(email);
    await admin.auth().updateUser(user.uid, { password, emailVerified: true });
    console.log(`Compte existant mis à jour : ${email} (${user.uid})`);
  } catch (e) {
    if (e?.errorInfo?.code !== 'auth/user-not-found') throw e;
    user = await admin.auth().createUser({ email, password, emailVerified: true });
    console.log(`Compte créé : ${email} (${user.uid})`);
  }

  await admin.auth().setCustomUserClaims(user.uid, { role: 'admin' });
  await db.collection('users').doc(user.uid).set(
    {
      uid: user.uid,
      email,
      role: 'admin',
      displayName: user.displayName || email.split('@')[0],
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
  console.log(`Rôle admin posé + doc users/${user.uid} à jour`);
}

console.log('\nTerminé. Connectez-vous sur /login puis l\'interface admin s\'affiche.');
process.exit(0);
