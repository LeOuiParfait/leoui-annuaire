'use client';

import { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { googleCalendarApi } from './googleCalendarClient';

interface Props {
  /** URL de retour après le consentement Google (ex. '/espace-prestataire/planning') */
  backPath: string;
}

/** Bouton compact « Google Agenda » pour les toolbars planning : connecte ou synchronise selon l'état. */
export default function GoogleCalendarButton({ backPath }: Props) {
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    googleCalendarApi.status()
      .then((s) => setConnected(s.connected))
      .catch(() => {})
      .finally(() => setLoading(false));

    const gcal = new URLSearchParams(window.location.search).get('gcal');
    if (gcal === 'connected') toast.success('Google Agenda connecté : vos événements sont synchronisés.');
    else if (gcal) toast.error('La connexion à Google Agenda a échoué.');
  }, []);

  const onClick = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (connected) {
        await googleCalendarApi.sync();
        toast.success('Agenda synchronisé');
      } else {
        const { url } = await googleCalendarApi.connect(backPath);
        window.location.href = url;
        return;
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Action impossible');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center px-3 py-2 border border-charcoal-200 rounded-xl">
        <Loader2 className="w-3.5 h-3.5 animate-spin text-charcoal-400" />
      </div>
    );
  }

  return (
    <button
      onClick={onClick}
      disabled={busy}
      title={connected ? 'Google Agenda connecté — cliquer pour synchroniser' : 'Connecter votre Google Agenda'}
      className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl transition-colors disabled:opacity-50 border ${
        connected
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
          : 'border-charcoal-200 text-charcoal-600 hover:border-rose-400 hover:text-rose-700'
      }`}
    >
      {busy ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : connected ? (
        <CheckCircle2 className="w-3.5 h-3.5" />
      ) : (
        <CalendarDays className="w-3.5 h-3.5" />
      )}
      {connected ? 'Agenda connecté' : 'Google Agenda'}
      {connected && !busy && <RefreshCw className="w-3 h-3 opacity-60" />}
    </button>
  );
}
