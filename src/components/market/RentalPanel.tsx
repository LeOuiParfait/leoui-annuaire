'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarDays, Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { marketApi } from '@/lib/market/client/api';
import { checkRentalWindow, computeRentalPrice, rangesOverlap, type RentalTerms } from '@/lib/market/rental';

const eur = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fr = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const todayIso = () => new Date().toISOString().slice(0, 10);

interface Props {
  listingId: string;
  terms: RentalTerms;
  signedIn: boolean;
  loginUrl: string;
}

// Demande de location : dates + message, prix calculé en direct (recalculé et validé côté serveur).
export default function RentalPanel({ listingId, terms, signedIn, loginUrl }: Props) {
  const router = useRouter();
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [message, setMessage] = useState('');
  const [blocked, setBlocked] = useState<{ start_date: string; end_date: string }[]>([]);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    fetch(`/api/market/listings/${listingId}/availability`)
      .then((r) => r.json())
      .then((j) => setBlocked(j?.blocked ?? []))
      .catch(() => {});
  }, [listingId]);

  const quote = useMemo(() => (start && end ? computeRentalPrice(terms, start, end) : null), [terms, start, end]);
  const windowError = start && end ? checkRentalWindow(terms, start, end, todayIso()) : null;
  const clash = start && end && blocked.some((b) => rangesOverlap(start, end, b.start_date, b.end_date));
  const canSend = !!quote && !windowError && !clash && message.trim().length >= 5 && !sending;

  const send = async () => {
    if (!signedIn) return router.push(loginUrl);
    setSending(true);
    try {
      await marketApi('/api/market/rentals', { method: 'POST', body: JSON.stringify({ listing_id: listingId, start_date: start, end_date: end, message }) });
      setSent(true);
      toast.success('Demande envoyée au propriétaire');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Envoi impossible');
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="mt-4 p-5 bg-[#fff1f3] rounded-xl">
        <p className="font-serif text-xl text-charcoal-900">Demande envoyée</p>
        <p className="text-sm text-charcoal-600 mt-1.5">Le propriétaire vous répond par e-mail et dans votre espace. Suivez-la dans « Mes locations ».</p>
        <button onClick={() => router.push('/app/market/mes-locations')} className="mt-3 text-sm font-semibold text-rose-700 hover:underline">Voir mes locations →</button>
      </div>
    );
  }

  const price = (label: string, value?: number) => value ? <li className="flex justify-between"><span>{label}</span><strong className="text-charcoal-900">{eur(value)} €</strong></li> : null;

  return (
    <div className="mt-4 rounded-xl border border-[#e6ddd6] bg-[#fcfbf9] p-4 sm:p-5">
      <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] uppercase text-rose-600"><CalendarDays className="w-4 h-4" /> Location</div>
      <ul className="mt-3 space-y-1 text-sm text-charcoal-600">
        {price('Par jour', terms.price_per_day)}
        {price('Forfait week-end', terms.price_per_weekend)}
        {price('Forfait semaine', terms.price_per_week)}
        {price('Caution (restituée)', terms.deposit)}
      </ul>

      <div className="grid grid-cols-2 gap-3 mt-4">
        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-500">Remise</span>
          <input type="date" min={todayIso()} value={start} onChange={(e) => { setStart(e.target.value); if (end && e.target.value > end) setEnd(''); }}
            className="mt-1 w-full px-3 py-2.5 bg-white border border-charcoal-200 rounded-lg text-sm focus:outline-none focus:border-rose-500" />
        </label>
        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-500">Retour</span>
          <input type="date" min={start || todayIso()} value={end} onChange={(e) => setEnd(e.target.value)}
            className="mt-1 w-full px-3 py-2.5 bg-white border border-charcoal-200 rounded-lg text-sm focus:outline-none focus:border-rose-500" />
        </label>
      </div>

      {blocked.length > 0 && (
        <p className="text-[11px] text-charcoal-500 mt-2">Déjà réservé : {blocked.map((b) => `${fr(b.start_date)} → ${fr(b.end_date)}`).join(' · ')}</p>
      )}
      {(windowError || clash) && <p className="text-xs text-rose-600 mt-2">{clash ? 'Ces dates ne sont pas disponibles.' : windowError}</p>}

      {quote && !windowError && !clash && (
        <div className="mt-3 flex items-baseline justify-between bg-white border border-[#e6ddd6] rounded-lg px-4 py-3">
          <span className="text-sm text-charcoal-600">{quote.days} jour{quote.days > 1 ? 's' : ''}</span>
          <span className="font-serif text-2xl text-charcoal-900">{eur(quote.price)} €</span>
        </div>
      )}

      <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Présentez votre événement et le lieu (quelques mots)…"
        className="mt-3 w-full px-3 py-2.5 bg-white border border-charcoal-200 rounded-lg text-sm resize-none focus:outline-none focus:border-rose-500" />

      <button onClick={send} disabled={signedIn && !canSend}
        className="mt-3 w-full h-11 bg-rose-600 hover:bg-rose-700 disabled:bg-charcoal-300 disabled:cursor-not-allowed text-white font-semibold rounded-xl text-sm transition-colors flex items-center justify-center gap-2">
        {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
        {signedIn ? 'Demander la location' : 'Se connecter pour louer'}
      </button>
      <p className="flex items-start gap-1.5 text-[11px] text-charcoal-500 mt-2.5"><ShieldCheck className="w-3.5 h-3.5 text-rose-600 flex-shrink-0 mt-px" /> Aucun paiement à cette étape : le propriétaire accepte d’abord votre demande, puis vous convenez ensemble de la remise et de la caution.</p>
    </div>
  );
}
