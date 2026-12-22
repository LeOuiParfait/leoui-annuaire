// Client REST Google Calendar (pas de SDK googleapis — fetch direct).
// Gère OAuth + CRUD d'événements sur l'agenda principal de l'utilisateur.

import type { GoogleCalendarClient } from './google-calendar.repository.interface';
import type { GoogleCalendarEvent, GoogleEventResource } from '../domain/sync';
import { GoogleCalendarError } from '../domain/types';

const SCOPE = 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/userinfo.email';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const CAL_API = 'https://www.googleapis.com/calendar/v3';
const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';

export interface GoogleClientConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export class GoogleRestCalendarClient implements GoogleCalendarClient {
  constructor(private cfg: GoogleClientConfig) {}

  authUrl(state: string): string {
    const p = new URLSearchParams({
      client_id: this.cfg.clientId,
      redirect_uri: this.cfg.redirectUri,
      response_type: 'code',
      scope: SCOPE,
      access_type: 'offline',
      prompt: 'consent', // garantit un refresh_token à chaque (re)connexion
      state,
    });
    return `${AUTH_URL}?${p}`;
  }

  private async tokenRequest(body: Record<string, string>) {
    const r = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(body),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const err = new GoogleCalendarError(
        j.error === 'invalid_grant' ? 'Accès Google révoqué ou expiré.' : `Erreur Google (${j.error || r.status}).`,
        j.error === 'invalid_grant' ? 'revoked' : 'google_api',
      );
      throw err;
    }
    return j;
  }

  async exchangeCode(code: string) {
    const j = await this.tokenRequest({
      code,
      client_id: this.cfg.clientId,
      client_secret: this.cfg.clientSecret,
      redirect_uri: this.cfg.redirectUri,
      grant_type: 'authorization_code',
    });
    return { access_token: j.access_token, refresh_token: j.refresh_token || '', expires_in: j.expires_in || 3600, scope: j.scope || SCOPE };
  }

  async refreshAccessToken(refreshToken: string) {
    const j = await this.tokenRequest({
      refresh_token: refreshToken,
      client_id: this.cfg.clientId,
      client_secret: this.cfg.clientSecret,
      grant_type: 'refresh_token',
    });
    return { access_token: j.access_token, expires_in: j.expires_in || 3600 };
  }

  async userEmail(accessToken: string): Promise<string | null> {
    const r = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!r.ok) return null;
    const j = await r.json().catch(() => ({}));
    return j.email || null;
  }

  private async cal(accessToken: string, method: string, path: string, body?: unknown) {
    const r = await fetch(`${CAL_API}${path}`, {
      method,
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    if (r.status === 404) return null; // événement déjà supprimé côté Google
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      throw new GoogleCalendarError(`Google Agenda a répondu ${r.status} : ${j?.error?.message || 'erreur'}`, 'google_api');
    }
    return r.status === 204 ? null : r.json().catch(() => null);
  }

  async createEvent(accessToken: string, ev: GoogleEventResource): Promise<string> {
    const j = await this.cal(accessToken, 'POST', '/calendars/primary/events?sendUpdates=all', ev);
    return String(j?.id || '');
  }

  async updateEvent(accessToken: string, gcalEventId: string, ev: GoogleEventResource): Promise<void> {
    await this.cal(accessToken, 'PUT', `/calendars/primary/events/${encodeURIComponent(gcalEventId)}?sendUpdates=all`, ev);
  }

  async deleteEvent(accessToken: string, gcalEventId: string): Promise<void> {
    await this.cal(accessToken, 'DELETE', `/calendars/primary/events/${encodeURIComponent(gcalEventId)}?sendUpdates=all`);
  }

  async listChangedEvents(accessToken: string, syncToken?: string) {
    const items: GoogleCalendarEvent[] = [];
    let pageToken: string | undefined;
    let nextSyncToken: string | undefined;
    do {
      const p = new URLSearchParams({ singleEvents: 'true', showDeleted: 'true', maxResults: '250' });
      if (syncToken) p.set('syncToken', syncToken);
      else p.set('timeMin', '2000-01-01T00:00:00Z');
      if (pageToken) p.set('pageToken', pageToken);
      const r = await fetch(`${CAL_API}/calendars/primary/events?${p}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (r.status === 410) return { items: [], nextSyncToken: undefined, reset: true }; // syncToken expiré
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new GoogleCalendarError(`Google Agenda a répondu ${r.status} : ${j?.error?.message || 'erreur'}`, 'google_api');
      }
      const j = await r.json();
      items.push(...(j.items || []));
      pageToken = j.nextPageToken;
      if (j.nextSyncToken) nextSyncToken = j.nextSyncToken;
    } while (pageToken);
    return { items, nextSyncToken };
  }
}
