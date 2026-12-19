'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarClock, Check, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import PageLoader from '@/components/loaders/PageLoader';
import { marketApi } from '@/lib/market/client/api';
import type { MarketRentalRequest, RentalStatus } from '@/lib/market/rental';

const STATUS: Record<RentalStatus, { label: string; cls: string }> = {
  requested: { label: 'En attente', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  accepted: { label: 'Acceptée', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  declined: { label: 'Refusée', cls: 'bg-red-50 text-red-700 border-red-200' },
  cancelled: { label: 'Annulée', cls: 'bg-stone-100 text-stone-600 border-stone-200' },
  completed: { label: 'Terminée', cls: 'bg-stone-100 text-stone-700 border-stone-200' },
};

const eur = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fr = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const today = () => new Date().toISOString().slice(0, 10);

export default function MesLocationsPage() {
  const [tab, setTab] = useState<'received' | 'sent'>('received');
  const [data, setData] = useState<{ received: MarketRentalRequest[]; sent: MarketRentalRequest[] } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [declining, setDeclining] = useState<MarketRentalRequest | null>(null);
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    try {
      setData(await marketApi('/api/market/rentals'));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Chargement impossible');
      setData({ received: [], sent: [] });
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const act = async (r: MarketRentalRequest, action: string, extra: Record<string, unknown> = {}, ok?: string) => {
    setBusy(r.id);
    try {
      await marketApi(`/api/market/rentals/${r.id}`, { method: 'PATCH', body: JSON.stringify({ action, ...extra }) });
      if (ok) toast.success(ok);
      await load();
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Action impossible');
      return false;
    } finally {
      setBusy(null);
    }
  };

  if (!data) return <PageLoader variant="toast" className="!py-12" />;
  const list = data[tab];

  return (
    <div className="space-y-7">
      <header>
        <p className="text-[11.5px] font-bold tracking-[0.12em] uppercase text-[#e11d48]">Location</p>
        <h1 className="font-serif text-[clamp(32px,4vw,44px)] leading-[1.1]">Mes locations</h1>
        <p className="text-[#7d6e64] mt-2 max-w-xl">Les demandes reçues pour vos articles et celles que vous avez envoyées. Une fois acceptée, convenez de la remise et de la caution par la messagerie.</p>
      </header>

      <div className="flex gap-1 border-b border-[#e6ddd6]">
        {([['received', `Demandes reçues (${data.received.length})`], ['sent', `Mes demandes (${data.sent.length})`]] as const).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`px-4 py-2.5 text-sm border-b-2 -mb-px whitespace-nowrap transition-colors ${tab === id ? 'border-[#e11d48] text-[#e11d48] font-semibold' : 'border-transparent text-[#7d6e64] hover:text-[#1c1815]'}`}>
            {label}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="bg-white border border-[#e6ddd6] rounded-[10px] p-14 text-center">
          <CalendarClock className="w-9 h-9 text-[#d9cdc4] mx-auto mb-3" />
          <p className="text-sm text-[#7d6e64]">{tab === 'received' ? 'Aucune demande pour le moment. Proposez vos articles à la location en les modifiant (« Vendre ou louer »).' : 'Vous n’avez pas encore fait de demande de location.'}</p>
          {tab === 'sent' && <Link href="/occasions-mariage/annonces" className="inline-block mt-3 text-sm font-semibold text-[#e11d48] hover:underline">Parcourir les annonces →</Link>}
        </div>
      ) : (
        <ul className="space-y-3">
          {list.map((r) => (
            <li key={r.id} className="bg-white border border-[#e6ddd6] rounded-[10px] p-4 sm:p-5">
              <div className="flex gap-4">
                {r.listing_snapshot.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.listing_snapshot.image} alt="" className="w-20 h-20 object-cover rounded-lg flex-shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <Link href={`/occasions-mariage/produit/${r.listing_snapshot.slug}`} className="font-serif text-lg leading-snug hover:text-[#e11d48] transition-colors">{r.listing_snapshot.title}</Link>
                    <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border whitespace-nowrap ${STATUS[r.status].cls}`}>{STATUS[r.status].label}</span>
                  </div>
                  <p className="text-sm text-[#6b5d55] mt-1">
                    {fr(r.start_date)} → {fr(r.end_date)} · {r.days} jour{r.days > 1 ? 's' : ''} · <strong className="text-[#1c1815]">{eur(r.rental_price)} €</strong>
                    {r.deposit > 0 && <span className="text-[#a39287]"> + {eur(r.deposit)} € de caution</span>}
                  </p>
                  {tab === 'received' && <p className="text-xs text-[#7d6e64] mt-1">Demandeur : {r.renter_name}</p>}
                </div>
              </div>

              <p className="mt-3 text-sm text-[#44403c] bg-[#f6f1ed] rounded-lg px-4 py-3 whitespace-pre-line break-words">{r.message}</p>
              {r.decline_reason && <p className="mt-2 text-xs text-red-700">Motif : {r.decline_reason}</p>}

              <div className="flex flex-wrap gap-2 mt-4">
                {tab === 'received' && r.status === 'requested' && (
                  <>
                    <button disabled={busy === r.id} onClick={() => act(r, 'accept', {}, 'Location acceptée, le locataire est prévenu')}
                      className="inline-flex items-center gap-1.5 h-10 px-5 rounded-md bg-[#e11d48] hover:bg-[#be123c] disabled:opacity-50 text-white text-[12.5px] font-bold tracking-[0.06em] uppercase transition-colors">
                      {busy === r.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Accepter
                    </button>
                    <button disabled={busy === r.id} onClick={() => { setDeclining(r); setReason(''); }}
                      className="inline-flex items-center gap-1.5 h-10 px-5 rounded-md border border-[#e6ddd6] hover:border-[#e11d48] hover:text-[#e11d48] text-[12.5px] font-bold tracking-[0.06em] uppercase transition-colors">
                      <X className="w-4 h-4" /> Refuser
                    </button>
                  </>
                )}
                {tab === 'received' && r.status === 'accepted' && r.start_date <= today() && (
                  <button disabled={busy === r.id} onClick={() => act(r, 'complete', {}, 'Location clôturée')}
                    className="h-10 px-5 rounded-md bg-[#3a2620] hover:bg-[#2a1a15] text-white text-[12.5px] font-bold tracking-[0.06em] uppercase transition-colors">Article restitué : clôturer</button>
                )}
                {tab === 'sent' && ['requested', 'accepted'].includes(r.status) && (
                  <button disabled={busy === r.id} onClick={() => { if (confirm('Annuler cette demande de location ?')) act(r, 'cancel', {}, 'Demande annulée'); }}
                    className="h-10 px-5 rounded-md border border-[#e6ddd6] hover:border-[#e11d48] hover:text-[#e11d48] text-[12.5px] font-bold tracking-[0.06em] uppercase transition-colors">Annuler</button>
                )}
                {r.status === 'accepted' && (
                  <Link href="/app/market/messages" className="inline-flex items-center h-10 px-5 text-[12.5px] font-bold tracking-[0.06em] uppercase text-[#e11d48] hover:underline">Ouvrir la messagerie</Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {declining && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 flex items-center justify-center p-4" onClick={() => setDeclining(null)}>
          <div className="bg-white w-full max-w-md rounded-2xl p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-serif text-xl">Refuser cette demande ?</h2>
            <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Motif (facultatif), ex : déjà réservé à ces dates"
              className="w-full px-4 py-3 border border-[#e6ddd6] rounded-lg text-sm resize-none focus:outline-none focus:border-[#e11d48]" />
            <div className="flex justify-end gap-2">
              <button onClick={() => setDeclining(null)} className="px-4 py-2 text-sm text-[#6b5d55]">Annuler</button>
              <button onClick={async () => { if (await act(declining, 'decline', { reason }, 'Demande refusée')) setDeclining(null); }}
                className="h-10 px-5 rounded-md bg-[#e11d48] hover:bg-[#be123c] text-white text-[12.5px] font-bold tracking-[0.06em] uppercase">Confirmer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
