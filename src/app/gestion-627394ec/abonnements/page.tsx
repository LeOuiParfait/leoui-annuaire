'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { btnOutline, btnPrimary, small } from '@/components/admin/buttons';
import { toast } from 'sonner';
import ChampagneSpinner from '@/components/loaders/ChampagneSpinner';
import type { SubscriberState, SubscriberView, SubscriptionTotals } from '@/features/billing-admin/domain/billing-rules';
import { billingAdminApi } from '@/features/billing-admin/ui/billingAdminClient';
import { ExtendModal, GiftModal, HistoryModal, TrialModal } from '@/features/billing-admin/ui/BillingModals';
import { PROVIDER_LABEL, STATE_LABEL, fmtDate, fmtEur } from '@/features/billing-admin/ui/format';

const sel = 'bg-transparent border-0 border-b border-stone-300 focus:border-rose-600 focus:ring-0 text-sm py-1.5 pr-6 outline-none';
const STATE_DOT: Record<SubscriberState, string> = {
  active: 'bg-emerald-500', trial: 'bg-sky-500', gifted: 'bg-violet-500', past_due: 'bg-rose-500', canceling: 'bg-amber-400', canceled: 'bg-stone-300',
};

type Modal = { kind: 'trial' | 'gift' | 'extend' | 'history'; vendor: SubscriberView } | { kind: 'pick' } | null;

export default function AdminAbonnementsPage() {
  const [subs, setSubs] = useState<SubscriberView[]>([]);
  const [totals, setTotals] = useState<SubscriptionTotals | null>(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [state, setState] = useState('');
  const [tier, setTier] = useState('');
  const [modal, setModal] = useState<Modal>(null);

  const load = useCallback(async () => {
    try {
      const r = await billingAdminApi.list();
      setSubs(r.subscribers);
      setTotals(r.totals);
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Chargement impossible'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const rows = useMemo(() => subs.filter((s) => {
    const t = q.trim().toLowerCase();
    return (!t || s.name.toLowerCase().includes(t) || s.email.toLowerCase().includes(t))
      && (!state || s.state === state)
      && (!tier || s.tier === tier);
  }), [subs, q, state, tier]);

  const done = () => { setModal(null); load(); };

  const revoke = async (v: SubscriberView) => {
    if (!confirm(`Retirer l’accès offert à ${v.name} ? Il repasse immédiatement en gratuit.`)) return;
    try { await billingAdminApi.revokeGrant(v.id); toast.success('Accès offert retiré'); load(); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Action impossible'); }
  };

  return (
    <div>
      <div className="mb-6 flex items-end justify-between gap-4 flex-wrap">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.24em] uppercase text-rose-600">Facturation</p>
          <h1 className="font-serif text-charcoal-900 text-3xl mt-1" style={{ fontWeight: 400 }}>Abonnements</h1>
          <p className="text-sm text-charcoal-500 mt-1">Suivez les abonnés, offrez des périodes d’essai et décalez une échéance.</p>
        </div>
        <button onClick={() => setModal({ kind: 'pick' })} className={btnPrimary}>
          Accorder un essai
        </button>
      </div>

      <dl className="grid grid-cols-2 lg:grid-cols-5 bg-white shadow-sm divide-x divide-y lg:divide-y-0 divide-stone-100 mb-6">
        {[
          { k: 'Revenu mensuel récurrent', v: totals ? fmtEur(totals.mrr) : '' },
          { k: 'Abonnés payants', v: totals?.paying },
          { k: 'Essais offerts en cours', v: totals?.trials },
          { k: 'Formules offertes en cours', v: totals?.gifted },
          { k: 'Paiements en échec', v: totals?.pastDue, alert: (totals?.pastDue ?? 0) > 0 },
        ].map((s) => (
          <div key={s.k} className="px-5 py-4">
            <dt className="text-[10px] font-semibold tracking-[0.18em] uppercase text-charcoal-400">{s.k}</dt>
            <dd className={`font-serif text-3xl mt-1 ${s.alert ? 'text-rose-600' : 'text-charcoal-900'}`} style={{ fontWeight: 400 }}>{s.v ?? '–'}</dd>
          </div>
        ))}
      </dl>

      <section className="bg-white shadow-sm">
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3 px-5 pt-4 pb-3 border-b border-stone-100">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un prestataire" aria-label="Rechercher"
            className="flex-1 min-w-[200px] border-0 border-b border-stone-300 focus:border-rose-600 focus:ring-0 outline-none text-sm py-1.5 px-0" />
          <select value={state} onChange={(e) => setState(e.target.value)} className={sel} aria-label="Statut">
            <option value="">Tous les statuts</option>
            {Object.entries(STATE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <select value={tier} onChange={(e) => setTier(e.target.value)} className={sel} aria-label="Offre">
            <option value="">Toutes les offres</option>
            <option value="starter">Essentiel</option>
            <option value="pro">Visibilité</option>
            <option value="elite">Signature</option>
          </select>
        </div>

        {loading ? (
          <div className="p-12 flex justify-center"><ChampagneSpinner className="w-5 h-5 text-rose-400" /></div>
        ) : rows.length === 0 ? (
          <p className="p-12 text-center font-serif italic text-charcoal-400">Aucun abonné ne correspond.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] font-semibold tracking-[0.16em] uppercase text-charcoal-400 border-b border-stone-100">
                  <th className="px-5 py-3 font-semibold">Prestataire</th>
                  <th className="px-3 py-3 font-semibold">Offre</th>
                  <th className="px-3 py-3 font-semibold">Statut</th>
                  <th className="px-3 py-3 font-semibold">Paiement</th>
                  <th className="px-3 py-3 font-semibold text-right">Par mois</th>
                  <th className="px-3 py-3 font-semibold">Échéance</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {rows.map((s) => (
                  <tr key={s.id} className="hover:bg-stone-50/70">
                    <td className="px-5 py-3.5">
                      <p className="text-charcoal-900">{s.name || 'Sans nom'}</p>
                      <p className="text-xs text-charcoal-400">{s.email || s.category}</p>
                    </td>
                    <td className="px-3 py-3.5 text-charcoal-700 whitespace-nowrap">{s.tier === 'free' ? 'Gratuit' : s.planName.replace('Le Oui ', '')}</td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-2 text-charcoal-700">
                        <span className={`w-2 h-2 rounded-full ${STATE_DOT[s.state]}`} />{STATE_LABEL[s.state]}
                      </span>
                    </td>
                    <td className="px-3 py-3.5 text-charcoal-500 whitespace-nowrap">{s.provider ? PROVIDER_LABEL[s.provider] : ''}</td>
                    <td className="px-3 py-3.5 text-right text-charcoal-900 whitespace-nowrap">{s.monthlyAmount ? fmtEur(s.monthlyAmount) : '0 €'}</td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      {s.periodEnd ? (
                        <>
                          <p className="text-charcoal-700">{fmtDate(s.periodEnd)}</p>
                          <p className={`text-xs ${s.daysLeft !== null && s.daysLeft <= 3 ? 'text-rose-600' : 'text-charcoal-400'}`}>
                            {s.daysLeft !== null && s.daysLeft >= 0 ? `dans ${s.daysLeft} jour${s.daysLeft > 1 ? 's' : ''}` : 'dépassée'}
                          </p>
                        </>
                      ) : <span className="text-charcoal-300">–</span>}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-right">
                      <div className="inline-flex gap-2">
                        <button onClick={() => setModal({ kind: 'extend', vendor: s })} disabled={s.tier === 'free'} className={`${btnPrimary} ${small}`}>Prolonger</button>
                        <button onClick={() => setModal({ kind: 'gift', vendor: s })} className={`${btnOutline} ${small}`}>Offrir</button>
                        <button onClick={() => setModal({ kind: 'trial', vendor: s })} className={`${btnOutline} ${small}`}>Essai</button>
                        {s.state !== 'gifted' && s.state !== 'trial' ? null : <button onClick={() => revoke(s)} className={`${btnOutline} ${small}`}>Retirer</button>}
                        <button onClick={() => setModal({ kind: 'history', vendor: s })} className={`${btnOutline} ${small}`}>Historique</button>
                        <Link href={`/gestion-627394ec/prestataires/${s.id}`} className={`${btnOutline} ${small}`}>Fiche</Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modal?.kind === 'gift' && <GiftModal vendor={modal.vendor} onClose={() => setModal(null)} onDone={done} />}
      {modal?.kind === 'trial' && <TrialModal vendor={modal.vendor} onClose={() => setModal(null)} onDone={done} />}
      {modal?.kind === 'extend' && <ExtendModal vendor={modal.vendor} onClose={() => setModal(null)} onDone={done} />}
      {modal?.kind === 'history' && <HistoryModal vendor={modal.vendor} onClose={() => setModal(null)} />}
      {modal?.kind === 'pick' && <VendorPicker onClose={() => setModal(null)} onPick={(v) => setModal({ kind: 'gift', vendor: v })} />}
    </div>
  );
}

function VendorPicker({ onClose, onPick }: { onClose: () => void; onPick: (v: SubscriberView) => void }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<SubscriberView[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      billingAdminApi.search(q).then((r) => !cancelled && setResults(r)).catch(() => !cancelled && setResults([]));
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [q]);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-charcoal-900/40 sm:p-4" onClick={onClose}>
      <div className="bg-white w-full sm:max-w-lg max-h-[80vh] flex flex-col shadow-xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="px-6 pt-5 pb-3 border-b border-stone-100">
          <h2 className="font-serif text-charcoal-900 text-xl" style={{ fontWeight: 400 }}>Choisir un prestataire</h2>
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom ou e-mail"
            className="w-full mt-3 border-0 border-b border-stone-300 focus:border-rose-600 focus:ring-0 outline-none text-sm py-2 px-0" />
        </div>
        <ul className="overflow-y-auto divide-y divide-stone-100">
          {!results ? (
            <li className="p-8 flex justify-center"><ChampagneSpinner className="w-4 h-4 text-rose-400" /></li>
          ) : results.length === 0 ? (
            <li className="p-8 text-center text-sm text-charcoal-400 italic font-serif">Aucun prestataire trouvé.</li>
          ) : results.map((v) => (
            <li key={v.id}>
              <button onClick={() => onPick(v)} className="w-full text-left px-6 py-3 hover:bg-stone-50 transition-colors">
                <p className="text-sm text-charcoal-900">{v.name || 'Sans nom'}</p>
                <p className="text-xs text-charcoal-400">{v.category}{v.tier !== 'free' ? ` · ${v.planName}` : ''}</p>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
