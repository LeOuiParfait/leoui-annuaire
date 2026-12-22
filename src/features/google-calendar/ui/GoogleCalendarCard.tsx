'use client';

import { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Loader2, RefreshCw, Unlink } from 'lucide-react';
import { toast } from 'sonner';
import { googleCalendarApi } from './googleCalendarClient';

interface Props {
  /** URL de retour après le consentement Google (ex. '/espace-prestataire/parametres') */
  backPath: string;
}

/** Carte « Google Agenda » : connexion OAuth, statut, synchro manuelle, déconnexion. */
export default function GoogleCalendarCard({ backPath }: Props) {
  const [connected, setConnected] = useState(false);
  const [email, setEmail] = useState('');
  const [lastSyncAt, setLastSyncAt] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    googleCalendarApi.status()
      .then((s) => { setConnected(s.connected); setEmail(s.email || ''); setLastSyncAt(s.lastSyncAt || ''); })
      .catch(() => {})
      .finally(() => setLoading(false));

    const gcal = new URLSearchParams(window.location.search).get('gcal');
    if (gcal === 'connected') toast.success('Google Agenda connecté : vos événements sont synchronisés.');
    else if (gcal) toast.error('La connexion à Google Agenda a échoué.');
  }, []);

  const connect = async () => {
    setBusy('connect');
    try {
      const { url } = await googleCalendarApi.connect(backPath);
      window.location.href = url;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Connexion impossible');
      setBusy(null);
    }
  };

  const sync = async () => {
    setBusy('sync');
    try {
      await googleCalendarApi.sync();
      toast.success('Agenda synchronisé');
      setLastSyncAt(new Date().toISOString());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Synchronisation impossible');
    } finally {
      setBusy(null);
    }
  };

  const disconnect = async () => {
    if (!confirm('Déconnecter Google Agenda ? Les événements déjà synchronisés resteront dans votre agenda Google.')) return;
    setBusy('disconnect');
    try {
      await googleCalendarApi.disconnect();
      setConnected(false);
      setEmail('');
      toast.success('Google Agenda déconnecté');
    } catch {
      toast.error('Déconnexion impossible');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="bg-white border border-charcoal-100 rounded-2xl p-5 sm:p-6 shadow-soft">
      <div className="flex items-start gap-3.5">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${connected ? 'bg-emerald-50' : 'bg-rose-50'}`}>
          {loading ? <Loader2 className="w-5 h-5 animate-spin text-charcoal-400" />
            : connected ? <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            : <CalendarDays className="w-5 h-5 text-rose-600" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-display text-heading-sm text-charcoal-900">Google Agenda</h2>
            {!loading && (
              <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${connected ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'}`}>
                {connected ? 'Connecté' : 'Non connecté'}
              </span>
            )}
          </div>
          {!loading && (
            connected ? (
              <p className="text-sm text-charcoal-600 mt-1.5">
                Vos rendez-vous LeOui.net sont synchronisés automatiquement vers <strong className="break-all">{email || 'votre agenda Google'}</strong>.
                {lastSyncAt && (
                  <span className="block text-xs text-charcoal-400 mt-1">
                    Dernière synchro : {new Date(lastSyncAt).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
              </p>
            ) : (
              <p className="text-sm text-charcoal-600 mt-1.5">
                Chaque rendez-vous ajouté dans votre planning LeOui.net apparaîtra automatiquement dans votre agenda Google.
              </p>
            )
          )}
        </div>
      </div>

      {!loading && (
        <div className="mt-4 flex flex-wrap gap-2">
          {connected ? (
            <>
              <button
                onClick={sync}
                disabled={busy !== null}
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-charcoal-200 rounded-xl text-sm font-medium text-charcoal-700 hover:border-rose-400 hover:text-rose-700 disabled:opacity-50 transition-all"
              >
                {busy === 'sync' ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                Synchroniser
              </button>
              <button
                onClick={disconnect}
                disabled={busy !== null}
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-charcoal-200 rounded-xl text-sm font-medium text-charcoal-500 hover:border-rose-400 hover:text-rose-700 disabled:opacity-50 transition-all"
              >
                {busy === 'disconnect' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Unlink className="w-4 h-4" />}
                Déconnecter
              </button>
            </>
          ) : (
            <button
              onClick={connect}
              disabled={busy !== null}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-rose-600 text-white rounded-xl text-sm font-semibold hover:bg-rose-700 disabled:opacity-50 transition-all"
            >
              {busy === 'connect' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarDays className="w-4 h-4" />}
              Connecter Google Agenda
            </button>
          )}
        </div>
      )}
      {!loading && !connected && (
        <p className="text-xs text-charcoal-400 mt-3">
          Nous ajoutons uniquement vos événements LeOui.net. Nous ne lisons ni ne modifions vos autres rendez-vous.
        </p>
      )}
    </div>
  );
}
