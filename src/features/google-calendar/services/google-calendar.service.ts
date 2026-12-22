// Service — orchestration de la connexion OAuth et de la synchronisation LeOui → Google.

import { randomUUID } from 'crypto';
import { eventHash, fromGoogleEvent, planSync, toGoogleEvent } from '../domain/sync';
import { GoogleCalendarError, type GoogleConnection, type SyncableEvent, type SyncedEventMap, type SyncResult } from '../domain/types';
import type {
  ConnectionStore, EventSourceReader, EventSourceWriter, GoogleCalendarClient, OAuthStateStore, SyncMapStore,
} from '../repositories/google-calendar.repository.interface';

const now = () => new Date().toISOString();
const TOKEN_REFRESH_MARGIN_MS = 60_000;

export class GoogleCalendarService {
  constructor(private deps: {
    connections: ConnectionStore;
    states: OAuthStateStore;
    maps: SyncMapStore;
    events: EventSourceReader;
    writer: EventSourceWriter;
    google: GoogleCalendarClient | null; // null = non configuré côté serveur
    now?: () => Date;
  }) {}

  private requireGoogle(): GoogleCalendarClient {
    if (!this.deps.google) throw new GoogleCalendarError('La synchronisation Google Agenda n’est pas configurée.', 'not_configured');
    return this.deps.google;
  }

  /** Étape 1 : URL d'autorisation Google (state à usage unique lié au uid). */
  async connectUrl(uid: string, back: string): Promise<string> {
    const state = randomUUID();
    await this.deps.states.create(state, uid, back.startsWith('/') ? back : '/');
    return this.requireGoogle().authUrl(state);
  }

  /** Étape 2 : callback OAuth → stocke la connexion, lance la première synchro. */
  async handleCallback(state: string, code: string): Promise<string> {
    const consumed = await this.deps.states.consume(state);
    if (!consumed) throw new GoogleCalendarError('Lien de connexion expiré, réessayez.', 'invalid_state');
    const uid = consumed.uid;
    const g = this.requireGoogle();
    const t = await g.exchangeCode(code);
    if (!t.refresh_token) throw new GoogleCalendarError('Google n’a pas renvoyé d’accès permanent. Réessayez.', 'google_api');
    const email = await g.userEmail(t.access_token).catch(() => null);
    const conn: GoogleConnection = {
      uid,
      status: 'active',
      google_email: email || undefined,
      access_token: t.access_token,
      refresh_token: t.refresh_token,
      token_expiry: new Date(Date.now() + t.expires_in * 1000).toISOString(),
      scope: t.scope,
      connected_at: now(),
    };
    await this.deps.connections.save(conn);
    await this.sync(uid).catch(() => null); // synchro initiale best-effort
    return consumed.back;
  }

  async status(uid: string): Promise<{ connected: boolean; email?: string; lastSyncAt?: string }> {
    const c = await this.deps.connections.get(uid);
    if (!c || c.status !== 'active') return { connected: false };
    return { connected: true, email: c.google_email, lastSyncAt: c.last_sync_at };
  }

  async disconnect(uid: string): Promise<void> {
    await this.deps.connections.delete(uid);
    await this.deps.maps.deleteAll(uid);
  }

  /** Access token valide (refresh si besoin). Marque 'revoked' si le refresh échoue. */
  private async accessToken(conn: GoogleConnection): Promise<string> {
    if (Date.parse(conn.token_expiry) - TOKEN_REFRESH_MARGIN_MS > Date.now()) return conn.access_token;
    const g = this.requireGoogle();
    try {
      const t = await g.refreshAccessToken(conn.refresh_token);
      await this.deps.connections.patch(conn.uid, {
        access_token: t.access_token,
        token_expiry: new Date(Date.now() + t.expires_in * 1000).toISOString(),
      });
      return t.access_token;
    } catch (e) {
      if (e instanceof GoogleCalendarError && e.code === 'revoked') {
        await this.deps.connections.patch(conn.uid, { status: 'revoked' });
      }
      throw e;
    }
  }

  /** Synchronisation bidirectionnelle : Google → LeOui (pull), puis LeOui → Google (push). */
  async sync(uid: string): Promise<SyncResult> {
    const conn = await this.deps.connections.get(uid);
    if (!conn || conn.status !== 'active') throw new GoogleCalendarError('Google Agenda n’est pas connecté.', 'not_connected');
    const token = await this.accessToken(conn);
    const g = this.requireGoogle();

    const [events, mappings] = await Promise.all([
      this.loadUserEvents(uid),
      this.deps.maps.list(uid),
    ]);
    const localByKey = new Map(events.map((e) => [`${e.source}:${e.event_id}`, e]));
    const byGcal = new Map(mappings.map((m) => [m.gcal_event_id, m]));

    // ── Pull : modifications faites dans Google Agenda → LeOui ──
    await this.pull(uid, conn, token, localByKey, byGcal).catch(() => {});

    // ── Push : modifications LeOui → Google ──
    const plan = planSync([...localByKey.values()], await this.deps.maps.list(uid));
    const result: SyncResult = { created: 0, updated: 0, deleted: 0, skipped: plan.skipped };

    for (const e of plan.toCreate) {
      const id = await g.createEvent(token, toGoogleEvent(e)).catch(() => '');
      if (!id) continue;
      await this.deps.maps.upsert({ uid, source: e.source, event_id: e.event_id, gcal_event_id: id, hash: eventHash(e), gcal_hash: eventHash(e), updated_at: now() });
      result.created++;
    }
    for (const { event, gcal_event_id } of plan.toUpdate) {
      await g.updateEvent(token, gcal_event_id, toGoogleEvent(event)).catch(() => {});
      await this.deps.maps.upsert({ uid, source: event.source, event_id: event.event_id, gcal_event_id, hash: eventHash(event), gcal_hash: eventHash(event), updated_at: now() });
      result.updated++;
    }
    for (const m of plan.toDelete) {
      await g.deleteEvent(token, m.gcal_event_id).catch(() => {});
      await this.deps.maps.delete(m.uid, m.source, m.event_id);
      result.deleted++;
    }

    await this.deps.connections.patch(uid, { last_sync_at: now() });
    return result;
  }

  /**
   * Tire les changements Google (sync token incrémental). Règle de conflit :
   * le contenu local modifié depuis la dernière synchro l'emporte (sera repoussé).
   */
  private async pull(
    uid: string, conn: GoogleConnection, token: string,
    localByKey: Map<string, SyncableEvent>, byGcal: Map<string, SyncedEventMap>,
  ): Promise<void> {
    const g = this.requireGoogle();
    let changed = await g.listChangedEvents(token, conn.sync_token);
    if (changed.reset) changed = await g.listChangedEvents(token, undefined);

    for (const ge of changed.items) {
      const m = byGcal.get(ge.id);
      if (!m) continue; // pas un événement géré par LeOui
      const local = localByKey.get(`${m.source}:${m.event_id}`);
      if (ge.status === 'cancelled') {
        if (!local || eventHash(local) === m.hash) {
          await this.deps.writer.delete(m.source, m.event_id).catch(() => {});
          localByKey.delete(`${m.source}:${m.event_id}`);
        }
        await this.deps.maps.delete(m.uid, m.source, m.event_id);
        continue;
      }
      const remote = fromGoogleEvent(ge, m.source, m.event_id);
      const remoteHash = eventHash(remote);
      if (remoteHash === m.gcal_hash) continue; // rien de neuf côté Google
      if (local && eventHash(local) === m.hash) {
        await this.deps.writer.update(m.source, m.event_id, remote).catch(() => {});
        localByKey.set(`${m.source}:${m.event_id}`, remote);
      }
      await this.deps.maps.upsert({ ...m, hash: remoteHash, gcal_hash: remoteHash, updated_at: now() });
    }

    if (changed.nextSyncToken && changed.nextSyncToken !== conn.sync_token) {
      await this.deps.connections.patch(uid, { sync_token: changed.nextSyncToken });
    }
  }

  private async loadUserEvents(uid: string) {
    const vendorEvents = await this.deps.events.listForVendor(uid);
    const clientEvents = await this.deps.events.listForClient(uid);
    return [...vendorEvents, ...clientEvents];
  }
}
