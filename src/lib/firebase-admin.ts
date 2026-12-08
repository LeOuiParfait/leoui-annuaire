import * as admin from 'firebase-admin';

let initialized = false;

function ensureInit(): void {
  if (initialized || admin.apps.length) {
    initialized = true;
    return;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (!projectId || !clientEmail || !rawPrivateKey) {
    const missing = [
      !projectId ? 'FIREBASE_PROJECT_ID' : null,
      !clientEmail ? 'FIREBASE_CLIENT_EMAIL' : null,
      !rawPrivateKey ? 'FIREBASE_PRIVATE_KEY' : null,
    ].filter(Boolean);
    throw new Error(`Firebase Admin env missing: ${missing.join(', ')}`);
  }

  const privateKey = rawPrivateKey.replace(/\\n/g, '\n');

  try {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey,
      }),
      projectId,
    });
    initialized = true;
  } catch (e: any) {
    const msg = e?.message || String(e);
    throw new Error(`Firebase Admin initialization failed: ${msg}`);
  }
}

/** Instance lazy : n'initialise le SDK (et ne vérifie les env vars) qu'au premier appel. */
function lazy<T extends object>(factory: () => T): T {
  return new Proxy({} as T, {
    get(_, prop) {
      ensureInit();
      const target = factory() as any;
      const value = target[prop];
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

export const adminDb = lazy(() => admin.firestore());
export const adminAuth = lazy(() => admin.auth());
export { admin };
