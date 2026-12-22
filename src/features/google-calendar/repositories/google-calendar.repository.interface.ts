// Interfaces (DIP) — le service ne dépend que de ces abstractions.

import type { EventSource, GoogleConnection, SyncableEvent, SyncedEventMap } from '../domain/types';
import type { GoogleCalendarEvent, GoogleEventResource } from '../domain/sync';

/** Connexion Google d'un utilisateur (serveur uniquement). */
export interface ConnectionStore {
  get(uid: string): Promise<GoogleConnection | null>;
  save(c: GoogleConnection): Promise<void>;
  patch(uid: string, fields: Partial<GoogleConnection>): Promise<void>;
  delete(uid: string): Promise<void>;
}

/** État OAuth temporaire (state → uid), usage unique, TTL court. */
export interface OAuthStateStore {
  create(state: string, uid: string, back: string): Promise<void>;
  /** Lit puis supprime l'état (usage unique). */
  consume(state: string): Promise<{ uid: string; back: string } | null>;
}

/** Correspondances LeOui ↔ Google déjà synchronisées. */
export interface SyncMapStore {
  list(uid: string): Promise<SyncedEventMap[]>;
  upsert(m: SyncedEventMap): Promise<void>;
  delete(uid: string, source: string, eventId: string): Promise<void>;
  deleteAll(uid: string): Promise<void>;
}

/** Lecture des événements LeOui à synchroniser pour un utilisateur. */
export interface EventSourceReader {
  listForVendor(uid: string): Promise<SyncableEvent[]>;
  listForClient(uid: string): Promise<SyncableEvent[]>;
  /** uid du compte → client_id Firestore (couples), null si prestataire. */
  clientIdFor(uid: string): Promise<string | null>;
}

/** Client Google Calendar (tokens + CRUD événements sur l'agenda principal). */
export interface GoogleCalendarClient {
  authUrl(state: string): string;
  exchangeCode(code: string): Promise<{ access_token: string; refresh_token: string; expires_in: number; scope: string }>;
  refreshAccessToken(refreshToken: string): Promise<{ access_token: string; expires_in: number }>;
  userEmail(accessToken: string): Promise<string | null>;
  createEvent(accessToken: string, ev: GoogleEventResource): Promise<string>;
  updateEvent(accessToken: string, gcalEventId: string, ev: GoogleEventResource): Promise<void>;
  deleteEvent(accessToken: string, gcalEventId: string): Promise<void>;
  /**
   * Événements modifiés depuis le dernier sync (syncToken) — ou liste complète si absent.
   * `reset: true` = syncToken expiré, repartir sur une liste complète.
   */
  listChangedEvents(accessToken: string, syncToken?: string): Promise<{ items: GoogleCalendarEvent[]; nextSyncToken?: string; reset?: boolean }>;
}

/** Écriture des modifications reçues de Google dans les collections LeOui. */
export interface EventSourceWriter {
  update(source: EventSource, eventId: string, e: SyncableEvent): Promise<void>;
  delete(source: EventSource, eventId: string): Promise<void>;
}
