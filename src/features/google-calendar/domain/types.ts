// Domaine — synchronisation Google Agenda (LeOui → Google, sens unique).
// Aucun import firebase : types et règles pures uniquement.

export type EventSource = 'planning_event' | 'task' | 'client_planning_event';

/** Événement LeOui normalisé, prêt à être poussé vers Google. */
export interface SyncableEvent {
  source: EventSource;
  event_id: string;
  title: string;
  date: string;              // 'YYYY-MM-DD'
  time?: string | null;      // 'HH:mm' ou null → journée entière
  location?: string | null;
  description?: string | null;
  /** Mis à jour côté LeOui (ISO) — sert au diff. */
  updated_at?: string | null;
  /** E-mail du client invité (reçoit une invitation Google même sans compte connecté). */
  attendee_email?: string | null;
}

/** Connexion Google d'un utilisateur (doc `google_connections/{uid}` — serveur uniquement). */
export interface GoogleConnection {
  uid: string;
  status: 'active' | 'revoked';
  sync_token?: string;        // jeton de synchro incrémentale Google
  google_email?: string;
  access_token: string;       // chiffré
  refresh_token: string;      // chiffré
  token_expiry: string;       // ISO — expiration de l'access token
  scope: string;
  connected_at: string;
  last_sync_at?: string;
}

/** Correspondance événement LeOui ↔ événement Google (doc `google_synced_events/{uid}_{source}_{eventId}`). */
export interface SyncedEventMap {
  uid: string;
  source: EventSource;
  event_id: string;
  gcal_event_id: string;
  hash: string;               // empreinte du contenu LeOui poussé
  gcal_hash: string;          // empreinte du contenu vu côté Google
  updated_at: string;
}

export interface SyncResult {
  created: number;
  updated: number;
  deleted: number;
  skipped: number;
}

export class GoogleCalendarError extends Error {
  constructor(message: string, public code: 'not_connected' | 'revoked' | 'google_api' | 'invalid_state' | 'not_configured') {
    super(message);
    this.name = 'GoogleCalendarError';
  }
}
