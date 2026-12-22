'use client';

import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import ChampagneSpinner from '@/components/loaders/ChampagneSpinner';
import { PAID_PLANS, type SubscriptionTier } from '@/lib/subscription-plans';
import { ANALYTICS_LABELS, ENTITLEMENT_OPTIONS, entitlementsFromTier, type SubscriptionEntitlements } from '@/lib/subscription-access';
import { MAX_GIFT_MONTHS } from '../domain/billing-rules';
import { MAX_GRANT_DAYS, type ExtensionQuote, type SubscriberView } from '../domain/billing-rules';
import type { BillingEvent } from '../domain/types';
import { billingAdminApi } from './billingAdminClient';
import { EVENT_LABEL, fmtDate, fmtEur } from './format';

const field = 'w-full border-0 border-b border-stone-300 focus:border-rose-600 focus:ring-0 outline-none text-sm py-2 px-0 bg-transparent';
const label = 'block text-[10px] font-semibold tracking-[0.18em] uppercase text-charcoal-400 mb-1';
const primary = 'h-10 px-5 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-[13px] font-medium rounded-sm flex items-center gap-2 transition-colors';

function Modal({ title, subtitle, onClose, children }: { title: string; subtitle?: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-charcoal-900/40 p-0 sm:p-4" onClick={onClose}>
      <div className="bg-white w-full sm:max-w-lg max-h-[90vh] overflow-y-auto shadow-xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="px-6 pt-5 pb-4 border-b border-stone-100 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-serif text-charcoal-900 text-xl leading-tight" style={{ fontWeight: 400 }}>{title}</h2>
            {subtitle && <p className="text-xs text-charcoal-400 mt-1">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="text-charcoal-400 hover:text-charcoal-900 text-sm" aria-label="Fermer">Fermer</button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

function DaysPicker({ value, onChange, presets }: { value: number; onChange: (n: number) => void; presets: number[] }) {
  return (
    <div>
      <span className={label}>Nombre de jours</span>
      <div className="flex items-end gap-4">
        <input type="number" min={1} max={MAX_GRANT_DAYS} value={value || ''} onChange={(e) => onChange(Number(e.target.value))} className={`${field} w-24`} />
        <div className="flex gap-2 pb-1.5">
          {presets.map((d) => (
            <button key={d} type="button" onClick={() => onChange(d)}
              className={`px-2.5 py-1 text-xs border rounded-sm transition-colors ${value === d ? 'border-rose-600 text-rose-700 bg-rose-50' : 'border-stone-200 text-charcoal-500 hover:border-stone-400'}`}>
              {d} j
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Options de formule : coches par défaut du tier, modifiables avant l'envoi du mail. */
function EntitlementPicker({ value, onChange }: { value: SubscriptionEntitlements; onChange: (e: SubscriptionEntitlements) => void }) {
  const toggle = (k: keyof Omit<SubscriptionEntitlements, 'analyticsLevel'>) => onChange({ ...value, [k]: !value[k] });
  return (
    <div>
      <span className={label}>Options activées (listées dans l’e-mail)</span>
      <div className="space-y-1 border border-stone-100 px-3 py-2.5">
        {ENTITLEMENT_OPTIONS.map((o) => (
          <label key={o.key} className="flex items-center gap-2.5 py-1 cursor-pointer text-sm text-charcoal-700">
            <input
              type="checkbox"
              checked={value[o.key]}
              onChange={() => toggle(o.key)}
              className="w-4 h-4 accent-rose-600"
            />
            {o.label}
          </label>
        ))}
        <div className="flex items-center gap-2.5 py-1">
          <input type="checkbox" checked={value.analyticsLevel !== 'none'} readOnly disabled className="w-4 h-4 accent-rose-600 opacity-40" />
          <select
            value={value.analyticsLevel}
            onChange={(e) => onChange({ ...value, analyticsLevel: e.target.value as SubscriptionEntitlements['analyticsLevel'] })}
            className="flex-1 bg-transparent border-0 border-b border-stone-300 focus:border-rose-600 focus:ring-0 text-sm py-0.5 outline-none text-charcoal-700"
          >
            {Object.entries(ANALYTICS_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>
      </div>
    </div>
  );
}

function CustomPerksInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <span className={label}>Avantages personnalisés (optionnel, un par ligne)</span>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={2}
        placeholder={'Ex : Shooting photo offert\nAppel onboarding 30 min'}
        className={`${field} resize-none placeholder:text-charcoal-300`}
      />
    </div>
  );
}

const perksPayload = (ent: SubscriptionEntitlements, perksText: string) => ({
  entitlements: ent,
  customPerks: perksText.split('\n').map((s) => s.trim()).filter(Boolean),
});

const Row = ({ k, v, strong }: { k: string; v: string; strong?: boolean }) => (
  <div className="flex items-baseline justify-between py-2.5">
    <dt className="text-charcoal-500">{k}</dt>
    <dd className={strong ? 'font-medium text-charcoal-900' : 'text-charcoal-700'}>{v}</dd>
  </div>
);

export function TrialModal({ vendor, onClose, onDone }: { vendor: SubscriberView; onClose: () => void; onDone: () => void }) {
  const [tier, setTier] = useState<SubscriptionTier>(PAID_PLANS[1].id);
  const [days, setDays] = useState(14);
  const [ent, setEnt] = useState<SubscriptionEntitlements>(() => entitlementsFromTier(PAID_PLANS[1].id));
  const [perks, setPerks] = useState('');
  const [busy, setBusy] = useState(false);

  const changeTier = (t: SubscriptionTier) => { setTier(t); setEnt(entitlementsFromTier(t)); };

  const submit = async () => {
    setBusy(true);
    try {
      const r = await billingAdminApi.grantTrial(vendor.id, tier, days, perksPayload(ent, perks));
      toast.success(`Essai accordé jusqu’au ${fmtDate(r.endsAt)}. Un e-mail a été envoyé.`);
      onDone();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Action impossible'); }
    finally { setBusy(false); }
  };

  return (
    <Modal title="Accorder une période d’essai" subtitle={vendor.name} onClose={onClose}>
      <div className="space-y-6">
        <div>
          <span className={label}>Offre offerte</span>
          <select value={tier} onChange={(e) => changeTier(e.target.value as SubscriptionTier)} className={field}>
            {PAID_PLANS.map((p) => <option key={p.id} value={p.id}>{p.name} ({fmtEur(p.price)}/mois)</option>)}
          </select>
        </div>
        <DaysPicker value={days} onChange={setDays} presets={[7, 14, 30]} />
        <EntitlementPicker value={ent} onChange={setEnt} />
        <CustomPerksInput value={perks} onChange={setPerks} />
        <p className="text-xs text-charcoal-500 leading-relaxed border-l-2 border-stone-200 pl-3">
          Les avantages de l’offre sont actifs immédiatement, sans paiement. Le prestataire reçoit un e-mail de confirmation, un rappel 3 jours avant la fin, puis repasse en formule gratuite à l’échéance s’il n’a pas souscrit.
        </p>
        <div className="flex justify-end">
          <button onClick={submit} disabled={busy || !days} className={primary}>
            {busy && <ChampagneSpinner className="w-4 h-4" />} Accorder {days || 0} jours
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function GiftModal({ vendor, onClose, onDone }: { vendor: SubscriberView; onClose: () => void; onDone: () => void }) {
  const [tier, setTier] = useState<SubscriptionTier>(PAID_PLANS[1].id);
  const [months, setMonths] = useState<number | null>(6);
  const [ent, setEnt] = useState<SubscriptionEntitlements>(() => entitlementsFromTier(PAID_PLANS[1].id));
  const [perks, setPerks] = useState('');
  const [busy, setBusy] = useState(false);

  const changeTier = (t: SubscriptionTier) => { setTier(t); setEnt(entitlementsFromTier(t)); };

  const submit = async () => {
    setBusy(true);
    try {
      const r = await billingAdminApi.grantGift(vendor.id, tier, months, perksPayload(ent, perks));
      toast.success(r.endsAt ? `Formule offerte jusqu’au ${fmtDate(r.endsAt)}. Un e-mail a été envoyé.` : 'Formule offerte sans limite de date. Un e-mail a été envoyé.');
      onDone();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Action impossible'); }
    finally { setBusy(false); }
  };

  return (
    <Modal title="Offrir une formule" subtitle={vendor.name} onClose={onClose}>
      <div className="space-y-6">
        <div>
          <span className={label}>Formule offerte</span>
          <select value={tier} onChange={(e) => changeTier(e.target.value as SubscriptionTier)} className={field}>
            {PAID_PLANS.map((p) => <option key={p.id} value={p.id}>{p.name} ({fmtEur(p.price)}/mois)</option>)}
          </select>
        </div>
        <div>
          <span className={label}>Durée</span>
          <div className="flex flex-wrap gap-2">
            {[1, 3, 6, 12].map((m) => (
              <button key={m} type="button" onClick={() => setMonths(m)}
                className={`px-3 py-1.5 text-xs border rounded-sm transition-colors ${months === m ? 'border-rose-600 text-rose-700 bg-rose-50' : 'border-stone-200 text-charcoal-500 hover:border-stone-400'}`}>
                {m} mois
              </button>
            ))}
            <button type="button" onClick={() => setMonths(null)}
              className={`px-3 py-1.5 text-xs border rounded-sm transition-colors ${months === null ? 'border-rose-600 text-rose-700 bg-rose-50' : 'border-stone-200 text-charcoal-500 hover:border-stone-400'}`}>
              Illimitée
            </button>
          </div>
          {months !== null && (
            <div className="mt-3 flex items-end gap-3">
              <input type="number" min={1} max={MAX_GIFT_MONTHS} value={months} onChange={(e) => setMonths(Number(e.target.value))} className={`${field} w-24`} />
              <span className="text-xs text-charcoal-400 pb-2">mois (max {MAX_GIFT_MONTHS})</span>
            </div>
          )}
        </div>
        <EntitlementPicker value={ent} onChange={setEnt} />
        <CustomPerksInput value={perks} onChange={setPerks} />
        <p className="text-xs text-charcoal-500 leading-relaxed border-l-2 border-stone-200 pl-3">
          Tous les avantages de la formule sont actifs immédiatement, sans paiement. Le prestataire reçoit un e-mail de confirmation.
          {months ? ' Un rappel part 3 jours avant la fin, puis il repasse en gratuit à l’échéance.' : ' L’accès reste actif jusqu’à ce que vous le retiriez.'}
          {' '}Retirable à tout moment via « Retirer ».
        </p>
        <div className="flex justify-end">
          <button onClick={submit} disabled={busy} className={primary}>
            {busy && <ChampagneSpinner className="w-4 h-4" />} Offrir {months ? `${months} mois` : 'à durée illimitée'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function ExtendModal({ vendor, onClose, onDone }: { vendor: SubscriberView; onClose: () => void; onDone: () => void }) {
  const isTrial = vendor.provider === 'admin_trial';
  const [days, setDays] = useState(10);
  const [bill, setBill] = useState(true);
  const [quote, setQuote] = useState<ExtensionQuote | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!days) { setQuote(null); return; }
    let cancelled = false;
    const t = setTimeout(() => {
      billingAdminApi.quote(vendor.id, days, bill)
        .then((q) => { if (!cancelled) { setQuote(q); setError(''); } })
        .catch((e) => { if (!cancelled) { setQuote(null); setError(e.message); } });
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [vendor.id, days, bill]);

  const submit = async () => {
    setBusy(true);
    try {
      const r = await billingAdminApi.extend(vendor.id, days, bill);
      toast.success(`Échéance repoussée au ${fmtDate(r.quote.newEnd)}. Un e-mail a été envoyé.`);
      if (r.note) toast.message(r.note, { duration: 9000 });
      onDone();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Action impossible'); }
    finally { setBusy(false); }
  };

  return (
    <Modal title="Prolonger l’abonnement" subtitle={`${vendor.name} · ${vendor.planName}`} onClose={onClose}>
      <div className="space-y-6">
        <DaysPicker value={days} onChange={setDays} presets={[7, 10, 15, 30]} />

        {!isTrial && (
          <div>
            <span className={label}>Jours de prolongation</span>
            <div className="grid grid-cols-2 gap-2">
              {[{ v: true, t: 'Facturés au prorata', d: 'Ajoutés au prochain prélèvement' }, { v: false, t: 'Offerts', d: 'Aucun supplément' }].map((o) => (
                <button key={String(o.v)} type="button" onClick={() => setBill(o.v)}
                  className={`text-left px-3 py-2.5 border rounded-sm transition-colors ${bill === o.v ? 'border-rose-600 bg-rose-50/60' : 'border-stone-200 hover:border-stone-400'}`}>
                  <p className="text-sm text-charcoal-900">{o.t}</p>
                  <p className="text-xs text-charcoal-400 mt-0.5">{o.d}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        <dl className="text-sm border-t border-b border-stone-100 divide-y divide-stone-100 min-h-[132px]">
          {error ? (
            <p className="py-4 text-rose-700">{error}</p>
          ) : quote ? (
            <>
              <Row k="Échéance actuelle" v={fmtDate(quote.previousEnd)} />
              <Row k="Nouvelle échéance" v={fmtDate(quote.newEnd)} strong />
              {!isTrial && <Row k="Supplément pour les jours prolongés" v={quote.extraCharge ? fmtEur(quote.extraCharge) : 'Offert'} />}
              {!isTrial && <Row k="Prochain prélèvement" v={fmtEur(quote.nextInvoice)} strong />}
            </>
          ) : (
            <div className="py-10 flex justify-center"><ChampagneSpinner className="w-4 h-4 text-rose-400" /></div>
          )}
        </dl>

        {vendor.provider === 'paypal' && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2">
            PayPal ne permet pas de décaler un prélèvement : l’accès est prolongé sur le site, mais PayPal débitera à sa date habituelle.
          </p>
        )}

        <div className="flex justify-end">
          <button onClick={submit} disabled={busy || !quote} className={primary}>
            {busy && <ChampagneSpinner className="w-4 h-4" />} Confirmer la prolongation
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function HistoryModal({ vendor, onClose }: { vendor: SubscriberView; onClose: () => void }) {
  const [events, setEvents] = useState<BillingEvent[] | null>(null);
  useEffect(() => { billingAdminApi.events(vendor.id).then(setEvents).catch(() => setEvents([])); }, [vendor.id]);

  return (
    <Modal title="Historique" subtitle={vendor.name} onClose={onClose}>
      {!events ? (
        <div className="py-8 flex justify-center"><ChampagneSpinner className="w-4 h-4 text-rose-400" /></div>
      ) : events.length === 0 ? (
        <p className="text-sm text-charcoal-400 italic font-serif py-6 text-center">Aucune action enregistrée.</p>
      ) : (
        <ul className="divide-y divide-stone-100">
          {events.map((e) => (
            <li key={e.id} className="py-3">
              <p className="text-sm text-charcoal-900">{EVENT_LABEL[e.type] ?? e.type}{e.days ? ` · ${e.days} jours` : ''}</p>
              <p className="text-xs text-charcoal-400 mt-0.5">
                {fmtDate(e.created_at)}
                {e.new_end ? ` · échéance ${fmtDate(e.new_end)}` : ''}
                {e.extra_charge > 0 ? ` · supplément ${fmtEur(e.extra_charge)}` : ''}
              </p>
              {e.note && <p className="text-xs text-amber-800 mt-1">{e.note}</p>}
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
