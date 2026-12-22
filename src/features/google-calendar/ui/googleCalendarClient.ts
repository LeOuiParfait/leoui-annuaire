// Client léger pour les routes /api/google-calendar/* (Bearer idToken).

import { auth } from '@/lib/firebase';

/** Affichage de l'UI Google Agenda (bouton planning, carte paramètres). Remettre à `true` pour réactiver. */
export const GCAL_UI_ENABLED = false;

async function call<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const token = await auth.currentUser?.getIdToken();
  const r = await fetch(path, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j?.error || 'Erreur Google Agenda');
  return j as T;
}

export const googleCalendarApi = {
  status: () => call<{ ok: boolean; connected: boolean; email?: string; lastSyncAt?: string }>('/api/google-calendar/status'),
  connect: (back: string) =>
    call<{ ok: boolean; url: string }>('/api/google-calendar/connect', 'POST', { back }),
  disconnect: () => call<{ ok: boolean }>('/api/google-calendar/disconnect', 'POST'),
  /** Fire-and-forget après chaque modification d'événement (no-op si non connecté). */
  sync: () => call<{ ok: boolean }>('/api/google-calendar/sync', 'POST'),
};

/** Déclenche une synchro silencieuse après une modif d'agenda. */
export function syncGoogleCalendarSilently(): void {
  googleCalendarApi.sync().catch(() => {});
}
