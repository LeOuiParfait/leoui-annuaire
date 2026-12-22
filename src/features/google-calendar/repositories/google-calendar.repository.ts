// Implémentations Firestore des stores (adminDb — côté serveur uniquement).
// `google_connections` contient des tokens chiffrés : jamais exposé au client.

import type { Firestore } from 'firebase-admin/firestore';
import type { GoogleConnection, SyncableEvent, SyncedEventMap, EventSource } from '../domain/types';
import type { ConnectionStore, EventSourceWriter, OAuthStateStore, SyncMapStore, EventSourceReader } from './google-calendar.repository.interface';

const now = () => new Date().toISOString();

export class FirestoreConnectionStore implements ConnectionStore {
  constructor(private db: Firestore, private encrypt: (s: string) => string, private decrypt: (s: string) => string) {}
  private col() { return this.db.collection('google_connections'); }

  async get(uid: string): Promise<GoogleConnection | null> {
    const d = await this.col().doc(uid).get();
    if (!d.exists) return null;
    const x = d.data() as any;
    return {
      ...x,
      access_token: this.decrypt(x.access_token),
      refresh_token: this.decrypt(x.refresh_token),
    } as GoogleConnection;
  }

  async save(c: GoogleConnection): Promise<void> {
    await this.col().doc(c.uid).set({
      ...c,
      access_token: this.encrypt(c.access_token),
      refresh_token: this.encrypt(c.refresh_token),
    });
  }

  async patch(uid: string, fields: Partial<GoogleConnection>): Promise<void> {
    const p: Record<string, unknown> = { ...fields };
    if (p.access_token) p.access_token = this.encrypt(String(p.access_token));
    if (p.refresh_token) p.refresh_token = this.encrypt(String(p.refresh_token));
    await this.col().doc(uid).update(p);
  }

  async delete(uid: string): Promise<void> {
    await this.col().doc(uid).delete().catch(() => {});
  }
}

const STATE_TTL_MS = 10 * 60 * 1000;

export class FirestoreOAuthStateStore implements OAuthStateStore {
  constructor(private db: Firestore) {}
  async create(state: string, uid: string, back: string): Promise<void> {
    await this.db.collection('google_oauth_states').doc(state).set({ uid, back, created_at: now() });
  }
  async consume(state: string): Promise<{ uid: string; back: string } | null> {
    const ref = this.db.collection('google_oauth_states').doc(state);
    const d = await ref.get();
    if (!d.exists) return null;
    await ref.delete().catch(() => {});
    const x = d.data() as any;
    if (!x?.uid || Date.parse(x.created_at) < Date.now() - STATE_TTL_MS) return null;
    return { uid: x.uid, back: typeof x.back === 'string' ? x.back : '/' };
  }
}

const mapId = (uid: string, source: string, eventId: string) => `${uid}_${source}_${eventId}`;

export class FirestoreSyncMapStore implements SyncMapStore {
  constructor(private db: Firestore) {}
  private col() { return this.db.collection('google_synced_events'); }

  async list(uid: string): Promise<SyncedEventMap[]> {
    const snap = await this.col().where('uid', '==', uid).limit(1000).get();
    return snap.docs.map((d) => d.data() as SyncedEventMap);
  }

  async upsert(m: SyncedEventMap): Promise<void> {
    await this.col().doc(mapId(m.uid, m.source, m.event_id)).set({ ...m, updated_at: now() });
  }

  async delete(uid: string, source: string, eventId: string): Promise<void> {
    await this.col().doc(mapId(uid, source, eventId)).delete().catch(() => {});
  }

  async deleteAll(uid: string): Promise<void> {
    const snap = await this.col().where('uid', '==', uid).limit(1000).get();
    const batch = this.db.batch();
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit().catch(() => {});
  }
}

const norm = (source: EventSource) => (d: { id: string } & Record<string, unknown>): SyncableEvent => ({
  source,
  event_id: String(d.id),
  title: String(d.title || 'Événement'),
  date: String(d.date || ''),
  time: (d.time as string) || null,
  location: (d.location as string) || null,
  description: (d.description as string) || (d.notes as string) || null,
  updated_at: (d.updated_at as string) || null,
});

export class FirestoreEventSourceReader implements EventSourceReader {
  constructor(private db: Firestore) {}

  async clientIdFor(uid: string): Promise<string | null> {
    const snap = await this.db.collection('clients').where('uid', '==', uid).limit(1).get();
    return snap.empty ? null : snap.docs[0].id;
  }

  async listForVendor(uid: string): Promise<SyncableEvent[]> {
    const snap = await this.db.collection('planning_events').where('uid', '==', uid).limit(500).get();
    const raw: any[] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const clientIds = [...new Set(raw.map((d) => d.client_id).filter(Boolean))] as string[];
    const emails = new Map<string, string>();
    for (let i = 0; i < clientIds.length; i += 30) {
      const batch = await this.db.collection('clients')
        .where('__name__', 'in', clientIds.slice(i, i + 30)).get().catch(() => null);
      batch?.docs.forEach((d) => {
        const email = (d.data() as any).email;
        if (email) emails.set(d.id, String(email));
      });
    }
    return raw
      .map((d) => ({ ...norm('planning_event')(d), attendee_email: d.client_id ? emails.get(String(d.client_id)) || null : null }))
      .filter((e) => e.date);
  }

  async listForClient(uid: string): Promise<SyncableEvent[]> {
    const clientId = await this.clientIdFor(uid);
    if (!clientId) return [];
    const [tasks, linked] = await Promise.all([
      this.db.collection('tasks').where('client_id', '==', clientId).limit(500).get(),
      this.db.collection('client_planning_events').where('client_id', '==', clientId).limit(500).get(),
    ]);
    return [
      ...tasks.docs.map((d) => norm('task')({ id: d.id, ...d.data() })),
      ...linked.docs.map((d) => {
        const e = norm('client_planning_event')({ id: d.id, ...d.data() });
        const vendor = (d.data() as any).vendor_name;
        if (vendor) e.description = [e.description, `Prestataire : ${vendor}`].filter(Boolean).join('\n');
        return e;
      }),
    ].filter((e) => e.date);
  }
}

const COLLECTIONS: Record<EventSource, string> = {
  planning_event: 'planning_events',
  task: 'tasks',
  client_planning_event: 'client_planning_events',
};

export class FirestoreEventSourceWriter implements EventSourceWriter {
  constructor(private db: Firestore) {}

  async update(source: EventSource, eventId: string, e: SyncableEvent): Promise<void> {
    const fields: Record<string, unknown> = {
      title: e.title,
      date: e.date,
      time: e.time,
      location: e.location,
      updated_at: now(),
    };
    if (source === 'client_planning_event') fields.notes = e.description;
    else fields.description = e.description;
    await this.db.collection(COLLECTIONS[source]).doc(eventId).update(fields);
  }

  async delete(source: EventSource, eventId: string): Promise<void> {
    await this.db.collection(COLLECTIONS[source]).doc(eventId).delete().catch(() => {});
  }
}
