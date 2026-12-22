import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { GoogleCalendarService } from './google-calendar.service';
import { eventHash, planSync, toGoogleEvent } from '../domain/sync';
import type { EventSource, GoogleConnection, SyncableEvent, SyncedEventMap } from '../domain/types';
import type { GoogleCalendarEvent } from '../domain/sync';
import type { GoogleEventResource } from '../domain/sync';

const ev = (id: string, over: Partial<SyncableEvent> = {}): SyncableEvent => ({
  source: 'planning_event', event_id: id, title: `RDV ${id}`, date: '2026-09-15', time: '14:00',
  location: 'Paris', description: null, updated_at: null, ...over,
});

const make = () => {
  const connections = new Map<string, GoogleConnection>();
  const maps = new Map<string, SyncedEventMap>();
  const gcal = new Map<string, GoogleEventResource>();
  const deleted: string[] = [];
  const localWrites: { source: EventSource; id: string; e: SyncableEvent }[] = [];
  const localDeletes: string[] = [];
  let remoteChanges: GoogleCalendarEvent[] = [];
  let nextId = 0;
  let sources: SyncableEvent[] = [];

  const svc = new GoogleCalendarService({
    connections: {
      get: async (uid) => connections.get(uid) ?? null,
      save: async (c) => { connections.set(c.uid, c); },
      patch: async (uid, f) => { connections.set(uid, { ...connections.get(uid)!, ...f }); },
      delete: async (uid) => { connections.delete(uid); },
    },
    states: {
      create: async (s, uid) => { connections.set(`state:${s}`, { uid } as any); },
      consume: async () => null,
    },
    maps: {
      list: async (uid) => [...maps.values()].filter((m) => m.uid === uid),
      upsert: async (m) => { maps.set(`${m.uid}:${m.source}:${m.event_id}`, m); },
      delete: async (uid, source, eventId) => { maps.delete(`${uid}:${source}:${eventId}`); },
      deleteAll: async (uid) => { [...maps.values()].filter((m) => m.uid === uid).forEach((m) => maps.delete(`${m.uid}:${m.source}:${m.event_id}`)); },
    },
    events: {
      listForVendor: async () => sources,
      listForClient: async () => [],
      clientIdFor: async () => null,
    },
    writer: {
      update: async (source, id, e) => { localWrites.push({ source, id, e }); },
      delete: async (source, id) => { localDeletes.push(`${source}:${id}`); },
    },
    google: {
      authUrl: () => 'https://google.test/auth',
      exchangeCode: async () => ({ access_token: 'at', refresh_token: 'rt', expires_in: 3600, scope: 's' }),
      refreshAccessToken: async () => ({ access_token: 'at2', expires_in: 3600 }),
      userEmail: async () => 'pro@test.com',
      createEvent: async (_t, resource) => { const id = `g${++nextId}`; gcal.set(id, resource); return id; },
      updateEvent: async (_t, id, resource) => { gcal.set(id, resource); },
      deleteEvent: async (_t, id) => { deleted.push(id); gcal.delete(id); },
      listChangedEvents: async () => ({ items: remoteChanges, nextSyncToken: 'tok2' }),
    },
  });

  const connect = (uid: string) => connections.set(uid, {
    uid, status: 'active', access_token: 'at', refresh_token: 'rt',
    token_expiry: new Date(Date.now() + 3600e3).toISOString(), scope: 's', connected_at: '2026-01-01',
  });

  return { svc, connections, maps, gcal, deleted, localWrites, localDeletes, connect,
    setSources: (e: SyncableEvent[]) => { sources = e; },
    setRemote: (r: GoogleCalendarEvent[]) => { remoteChanges = r; },
    gcalIdFor: (eventId: string) => [...maps.values()].find((m) => m.event_id === eventId)?.gcal_event_id };
};

describe('google-calendar — conversion', () => {
  test('avec heure → dateTime Europe/Paris, durée 1h', () => {
    const g = toGoogleEvent(ev('1'));
    assert.deepEqual(g.start, { dateTime: '2026-09-15T14:00:00', timeZone: 'Europe/Paris' });
    assert.deepEqual(g.end, { dateTime: '2026-09-15T15:00:00', timeZone: 'Europe/Paris' });
    assert.equal(g.summary, 'RDV 1');
    assert.equal(g.extendedProperties.private.leoui_event_id, '1');
  });

  test('sans heure → journée entière (start.date, end.date = lendemain)', () => {
    const g = toGoogleEvent(ev('1', { time: null }));
    assert.deepEqual(g.start, { date: '2026-09-15' });
    assert.deepEqual(g.end, { date: '2026-09-16' });
  });

  test('fin de journée passant minuit reste cohérente', () => {
    const g = toGoogleEvent(ev('1', { time: '23:30' }));
    assert.deepEqual(g.end, { dateTime: '2026-09-16T00:30:00', timeZone: 'Europe/Paris' });
  });
});

describe('google-calendar — planSync', () => {
  test('nouveau → créer, identique → skip, modifié → update, orphelin → delete', () => {
    const events = [ev('a'), ev('b'), ev('c', { title: 'RDV c modifié' })];
    const mappings: SyncedEventMap[] = [
      { uid: 'u', source: 'planning_event', event_id: 'b', gcal_event_id: 'gb', hash: eventHash(ev('b')), gcal_hash: eventHash(ev('b')), updated_at: '' },
      { uid: 'u', source: 'planning_event', event_id: 'c', gcal_event_id: 'gc', hash: 'old', gcal_hash: 'old', updated_at: '' },
      { uid: 'u', source: 'planning_event', event_id: 'gone', gcal_event_id: 'gx', hash: 'x', gcal_hash: 'x', updated_at: '' },
    ];
    const plan = planSync(events, mappings);
    assert.equal(plan.toCreate.length, 1);
    assert.equal(plan.toCreate[0].event_id, 'a');
    assert.equal(plan.toUpdate.length, 1);
    assert.equal(plan.toUpdate[0].gcal_event_id, 'gc');
    assert.equal(plan.toDelete.length, 1);
    assert.equal(plan.toDelete[0].gcal_event_id, 'gx');
    assert.equal(plan.skipped, 1);
  });
});

describe('google-calendar — service.sync', () => {
  test('non connecté → erreur not_connected', async () => {
    const { svc } = make();
    await assert.rejects(() => svc.sync('u'), /pas connecté/);
  });

  test('crée les événements Google + mappings, puis supprime les orphelins', async () => {
    const ctx = make();
    ctx.connect('u');
    ctx.setSources([ev('a'), ev('b')]);
    let r = await ctx.svc.sync('u');
    assert.equal(r.created, 2);
    assert.equal(ctx.gcal.size, 2);

    // Deuxième synchro sans changement → tout skipped
    r = await ctx.svc.sync('u');
    assert.equal(r.created, 0);
    assert.equal(r.skipped, 2);

    // Modification de 'a' + suppression de 'b' côté LeOui
    ctx.setSources([ev('a', { title: 'RDV a reporté' })]);
    r = await ctx.svc.sync('u');
    assert.equal(r.updated, 1);
    assert.equal(r.deleted, 1);
    assert.equal(ctx.gcal.size, 1);
    assert.equal([...ctx.gcal.values()][0].summary, 'RDV a reporté');
  });

  test('disconnect supprime connexion + mappings', async () => {
    const ctx = make();
    ctx.connect('u');
    ctx.setSources([ev('a')]);
    await ctx.svc.sync('u');
    await ctx.svc.disconnect('u');
    assert.equal(ctx.connections.has('u'), false);
    assert.equal(ctx.maps.size, 0);
  });
});

describe('google-calendar — sens retour (Google → LeOui)', () => {
  test('une modification Google met à jour l\'événement local', async () => {
    const ctx = make();
    ctx.connect('u');
    ctx.setSources([ev('a')]);
    await ctx.svc.sync('u');
    const gid = ctx.gcalIdFor('a')!;

    // L'utilisateur renomme + décale l'event dans Google Agenda
    ctx.setRemote([{ id: gid, summary: 'RDV déplacé', start: { dateTime: '2026-09-15T16:00:00+02:00' }, updated: 'x' }]);
    await ctx.svc.sync('u');

    assert.equal(ctx.localWrites.length, 1);
    assert.equal(ctx.localWrites[0].id, 'a');
    assert.equal(ctx.localWrites[0].e.title, 'RDV déplacé');
    assert.equal(ctx.localWrites[0].e.time, '16:00');
  });

  test('une suppression Google supprime l\'événement local non modifié', async () => {
    const ctx = make();
    ctx.connect('u');
    ctx.setSources([ev('a')]);
    await ctx.svc.sync('u');
    const gid = ctx.gcalIdFor('a')!;

    ctx.setRemote([{ id: gid, status: 'cancelled' }]);
    await ctx.svc.sync('u');

    assert.deepEqual(ctx.localDeletes, ['planning_event:a']);
  });

  test('conflit : la modif locale gagne et est repoussée vers Google', async () => {
    const ctx = make();
    ctx.connect('u');
    ctx.setSources([ev('a')]);
    await ctx.svc.sync('u');
    const gid = ctx.gcalIdFor('a')!;

    // Local modifié ET Google modifié → local gagne
    ctx.setSources([ev('a', { title: 'Version locale' })]);
    ctx.setRemote([{ id: gid, summary: 'Version Google', start: { dateTime: '2026-09-15T10:00:00+02:00' } }]);
    await ctx.svc.sync('u');

    assert.equal(ctx.localWrites.length, 0); // pas d'écrasement local
    assert.equal(ctx.gcal.get(gid)?.summary, 'Version locale'); // repoussé vers Google
  });
});
