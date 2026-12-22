// Composition root — instanciation concrète (firebase-admin + client REST Google).
// Server-only : ne jamais importer côté client.

import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import { adminDb } from '@/lib/firebase-admin';
import { GoogleRestCalendarClient } from './repositories/google-api.client';
import {
  FirestoreConnectionStore, FirestoreEventSourceReader, FirestoreEventSourceWriter, FirestoreOAuthStateStore, FirestoreSyncMapStore,
} from './repositories/google-calendar.repository';
import { GoogleCalendarService } from './services/google-calendar.service';

// Chiffrement AES-256-GCM des tokens au repos. La clé dérive de GCAL_TOKEN_KEY,
// ou à défaut de la clé privée Firebase (toujours présente côté serveur).
const key = () => createHash('sha256')
  .update(process.env.GCAL_TOKEN_KEY || process.env.FIREBASE_PRIVATE_KEY || 'leoui-gcal')
  .digest();

export function encryptToken(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key(), iv);
  const enc = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return `${iv.toString('base64')}.${c.getAuthTag().toString('base64')}.${enc.toString('base64')}`;
}

export function decryptToken(payload: string): string {
  const [iv, tag, data] = payload.split('.').map((s) => Buffer.from(s, 'base64'));
  const d = createDecipheriv('aes-256-gcm', key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(data), d.final()]).toString('utf8');
}

let service: GoogleCalendarService | null = null;

export function getGoogleCalendarService(): GoogleCalendarService {
  if (service) return service;
  const base = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const google = process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? new GoogleRestCalendarClient({
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        redirectUri: process.env.GOOGLE_REDIRECT_URI || `${base}/api/google-calendar/callback`,
      })
    : null;
  service = new GoogleCalendarService({
    connections: new FirestoreConnectionStore(adminDb, encryptToken, decryptToken),
    states: new FirestoreOAuthStateStore(adminDb),
    maps: new FirestoreSyncMapStore(adminDb),
    events: new FirestoreEventSourceReader(adminDb),
    writer: new FirestoreEventSourceWriter(adminDb),
    google,
  });
  return service;
}
