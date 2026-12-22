// Règles pures : conversion d'un événement LeOui en événement Google, hash de diff
// et plan de synchronisation (créer / mettre à jour / supprimer).

import { createHash } from 'crypto';
import type { SyncableEvent, SyncedEventMap } from './types';

export const GCAL_EVENT_PREFIX = ''; // titre brut, la source est tracée en extendedProperties

export interface GoogleEventResource {
  summary: string;
  location?: string;
  description?: string;
  start: { date: string } | { dateTime: string; timeZone: string };
  end: { date: string } | { dateTime: string; timeZone: string };
  extendedProperties: { private: { leoui_source: string; leoui_event_id: string } };
  attendees?: { email: string }[];
}

const TIME_ZONE = 'Europe/Paris';
const DEFAULT_DURATION_MIN = 60;

const pad = (n: number) => String(n).padStart(2, '0');

/** 'YYYY-MM-DD' + 'HH:mm' → ISO local Europe/Paris (offset calculé, gère l'heure d'été). */
export function toLocalDateTime(date: string, time: string): string {
  return `${date}T${time}:00`;
}

function addMinutes(date: string, time: string, minutes: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const total = hh * 60 + mm + minutes;
  const endDay = new Date(Date.UTC(y, m - 1, d + Math.floor(total / 1440)));
  const endTime = total % 1440;
  return `${endDay.getUTCFullYear()}-${pad(endDay.getUTCMonth() + 1)}-${pad(endDay.getUTCDate())}T${pad(Math.floor(endTime / 60))}:${pad(endTime % 60)}:00`;
}

function nextDay(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const n = new Date(Date.UTC(y, m - 1, d + 1));
  return `${n.getUTCFullYear()}-${pad(n.getUTCMonth() + 1)}-${pad(n.getUTCDate())}`;
}

/** Événement LeOui → ressource Google Calendar. Sans heure → journée entière. */
export function toGoogleEvent(e: SyncableEvent): GoogleEventResource {
  const isValidDate = /^\d{4}-\d{2}-\d{2}$/.test(e.date);
  const isValidTime = !!e.time && /^\d{2}:\d{2}$/.test(e.time);
  const start = isValidDate && isValidTime
    ? { dateTime: toLocalDateTime(e.date, e.time!), timeZone: TIME_ZONE }
    : { date: isValidDate ? e.date : new Date().toISOString().slice(0, 10) };
  const end = 'dateTime' in start
    ? { dateTime: addMinutes(e.date, e.time!, DEFAULT_DURATION_MIN), timeZone: TIME_ZONE }
    : { date: nextDay(start.date) };
  return {
    summary: e.title,
    ...(e.location ? { location: e.location } : {}),
    ...(e.description ? { description: e.description } : {}),
    start,
    end,
    extendedProperties: { private: { leoui_source: e.source, leoui_event_id: e.event_id } },
    ...(e.attendee_email ? { attendees: [{ email: e.attendee_email }] } : {}),
  };
}

/** Empreinte du contenu synchronisé : permet de ne toucher que ce qui a changé. */
export function eventHash(e: SyncableEvent): string {
  return createHash('sha1')
    .update([e.title, e.date, e.time || '', e.location || '', e.description || '', e.attendee_email || ''].join('|'))
    .digest('hex');
}

export interface SyncPlan {
  toCreate: SyncableEvent[];
  toUpdate: { event: SyncableEvent; gcal_event_id: string }[];
  toDelete: SyncedEventMap[];
  skipped: number;
}

/** Compare les événements LeOui et les mappings existants → actions à effectuer. */
export function planSync(events: SyncableEvent[], mappings: SyncedEventMap[]): SyncPlan {
  const byKey = new Map<string, SyncedEventMap>();
  for (const m of mappings) byKey.set(`${m.source}:${m.event_id}`, m);

  const plan: SyncPlan = { toCreate: [], toUpdate: [], toDelete: [], skipped: 0 };
  const seen = new Set<string>();

  for (const e of events) {
    const key = `${e.source}:${e.event_id}`;
    seen.add(key);
    const m = byKey.get(key);
    if (!m) { plan.toCreate.push(e); continue; }
    if (m.hash !== eventHash(e)) plan.toUpdate.push({ event: e, gcal_event_id: m.gcal_event_id });
    else plan.skipped++;
  }

  for (const m of mappings) {
    if (!seen.has(`${m.source}:${m.event_id}`)) plan.toDelete.push(m);
  }
  return plan;
}

// ───────── Sens retour : Google → LeOui ─────────

export interface GoogleCalendarEvent {
  id: string;
  status?: string; // 'cancelled' = supprimé côté Google
  summary?: string;
  location?: string;
  description?: string;
  start?: { date?: string; dateTime?: string };
  updated?: string;
}

const localFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
});
const timeFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hour12: false,
});

/** Événement Google → champs LeOui (date 'YYYY-MM-DD', time 'HH:mm' ou null). */
export function fromGoogleEvent(g: GoogleCalendarEvent, source: SyncableEvent['source'], eventId: string): SyncableEvent {
  let date = g.start?.date || '';
  let time: string | null = null;
  if (g.start?.dateTime) {
    const d = new Date(g.start.dateTime);
    if (!isNaN(d.getTime())) {
      date = localFmt.format(d);
      time = timeFmt.format(d);
    }
  }
  let description = g.description || '';
  if (source === 'client_planning_event') description = description.replace(/\n?Prestataire : .+$/s, '').trim();
  return {
    source,
    event_id: eventId,
    title: g.summary || 'Événement',
    date,
    time,
    location: g.location || null,
    description: description || null,
  };
}
