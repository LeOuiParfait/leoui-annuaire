'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import ChampagneSpinner from '@/components/loaders/ChampagneSpinner';
import { ExtendModal, GiftModal, HistoryModal, TrialModal } from '@/features/billing-admin/ui/BillingModals';
import { PROVIDER_LABEL, STATE_LABEL, fmtDate, fmtEur } from '@/features/billing-admin/ui/format';
import { billingAdminApi } from '@/features/billing-admin/ui/billingAdminClient';
import { DoubleConfirmModal } from '@/components/admin/DoubleConfirmModal';
import { btnDanger, btnOutline, btnPrimary, btnSuccess } from '@/components/admin/buttons';
import { VendorProfileForm, type ProfileDraft } from '@/features/vendor-admin/ui/VendorProfileForm';
import { vendorAdminApi, type VendorDetailResponse } from '@/features/vendor-admin/ui/vendorAdminClient';
import { computeVendorScore } from '@/lib/subscription-plans';

const TABS = [
  { id: 'profil', label: 'Profil' },
  { id: 'stats', label: 'Statistiques' },
  { id: 'abonnement', label: 'Abonnement' },
  { id: 'compte', label: 'Compte' },
] as const;
type Tab = (typeof TABS)[number]['id'];

const toDraft = (d: VendorDetailResponse): ProfileDraft => {
  const { id, uid, rating, createdAt, updatedAt, status, scoreAdjustment, subscriptionTier, reviewCount, ...profile } = d.vendor;
  return profile;
};

const fmtDateTime = (iso: string | null) => (iso ? new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Jamais');

function ScoreCard({ vendor, onSave }: { vendor: VendorDetailResponse['vendor']; onSave: (n: number) => Promise<void> }) {
  const [adj, setAdj] = useState(String(vendor.scoreAdjustment || 0));
  const [saving, setSaving] = useState(false);
  const n = Math.trunc(Number(adj));
  const valid = Number.isFinite(n) && Math.abs(n) <= 10000;
  const base = computeVendorScore({ ...vendor, scoreAdjustment: 0 });
  const bump = (d: number) => setAdj(String((valid ? n : 0) + d));
  return (
    <section className="bg-white shadow-sm p-6">
      <h3 className="font-serif text-lg text-charcoal-900" style={{ fontWeight: 400 }}>Score de classement</h3>
      <p className="text-sm text-charcoal-500 mt-1">Le score détermine l’ordre « Recommandés » (formule + note + avis + mariages). Ajoutez ou retirez des points pour remonter ou descendre cette fiche.</p>
      <div className="grid grid-cols-3 gap-px bg-stone-100 mt-4 text-center">
        {[['Score de base', base], ['Ajustement', valid ? n : '?'], ['Score final', valid ? base + n : '?']].map(([k, v]) => (
          <div key={String(k)} className="bg-white py-3"><p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-charcoal-400">{k}</p><p className="font-serif text-2xl text-charcoal-900">{v}</p></div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2 mt-4">
        {[-100, -10].map((d) => <button key={d} type="button" onClick={() => bump(d)} className={`${btnOutline} !h-9 !px-3`}>{d}</button>)}
        <input type="number" step="1" value={adj} onChange={(e) => setAdj(e.target.value)} className="w-28 h-9 px-3 border border-stone-300 text-center text-sm focus:outline-none focus:border-rose-600" aria-label="Ajustement du score" />
        {[10, 100].map((d) => <button key={d} type="button" onClick={() => bump(d)} className={`${btnOutline} !h-9 !px-3`}>+{d}</button>)}
        <button type="button" onClick={() => setAdj('0')} className="text-xs text-charcoal-500 hover:text-charcoal-900 underline px-2">Remettre à 0</button>
        <button type="button" disabled={!valid || saving || n === (vendor.scoreAdjustment || 0)} onClick={async () => { setSaving(true); try { await onSave(n); } finally { setSaving(false); } }} className={`${btnPrimary} !h-9 ml-auto`}>Enregistrer</button>
      </div>
      {!valid && <p className="text-xs text-rose-600 mt-2">Entier entre −10 000 et 10 000.</p>}
    </section>
  );
}

export default function AdminVendorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<VendorDetailResponse | null>(null);
  const [tab, setTab] = useState<Tab>('profil');
  const [error, setError] = useState('');
  const [modal, setModal] = useState<'trial' | 'gift' | 'extend' | 'history' | null>(null);

  const load = useCallback(async () => {
    try { setData(await vendorAdminApi.get(id)); }
    catch (e) { setError(e instanceof Error ? e.message : 'Chargement impossible'); }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const saveSection = async (patch: Partial<ProfileDraft>) => {
    try {
      await vendorAdminApi.patch(id, patch);
      toast.success('Modifications enregistrées');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Enregistrement impossible');
      throw e;
    }
  };

  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);

  const deleteVendor = async () => {
    setBusy(true);
    try {
      await vendorAdminApi.remove(id, vendor.name);
      toast.success('Prestataire supprimé définitivement');
      router.push('/gestion-627394ec/prestataires');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Suppression impossible');
      setBusy(false);
    }
  };

  const revoke = async () => {
    if (!subscription) return;
    if (!confirm(`Retirer l’accès offert à ${vendor.name} ? Il repasse immédiatement en gratuit.`)) return;
    try { await billingAdminApi.revokeGrant(subscription.id); toast.success('Accès offert retiré'); load(); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Action impossible'); }
  };

  const toggleStatus = async () => {
    if (!data) return;
    const next = data.vendor.status === 'active' ? 'inactive' : 'active';
    try {
      await vendorAdminApi.patch(id, { status: next });
      toast.success(next === 'active' ? 'Fiche remise en ligne' : 'Fiche désactivée');
      load();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Action impossible'); }
  };

  if (error) return <p className="py-20 text-center font-serif italic text-charcoal-500">{error}</p>;
  if (!data) return <div className="py-24 flex justify-center"><ChampagneSpinner className="w-5 h-5 text-rose-400" /></div>;

  const { vendor, stats, account, subscription, recentReviews } = data;
  const active = vendor.status === 'active';

  return (
    <div className="max-w-5xl pb-24">
      <Link href="/gestion-627394ec/prestataires" className="text-xs text-charcoal-400 hover:text-rose-600">Retour aux prestataires</Link>

      <div className="mt-3 mb-6 flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-16 h-16 bg-stone-100 flex-shrink-0 overflow-hidden">
            {vendor.images[0] && <img src={vendor.images[0]} alt="" className="w-full h-full object-cover" />}
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold tracking-[0.24em] uppercase text-rose-600">{vendor.category || 'Sans catégorie'}</p>
            <h1 className="font-serif text-charcoal-900 text-3xl truncate" style={{ fontWeight: 400 }}>{vendor.name || 'Sans nom'}</h1>
            <p className="text-xs text-charcoal-400 mt-0.5">{vendor.location || 'Lieu non renseigné'} · Fiche {active ? 'en ligne' : 'désactivée'}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <a href={`/vendors/${vendor.id}`} target="_blank" rel="noreferrer" className={btnOutline}>Voir la fiche publique</a>
          <button onClick={toggleStatus} className={active ? btnDanger : btnSuccess}>
            {active ? 'Désactiver la fiche' : 'Remettre en ligne'}
          </button>
          <button onClick={() => setDeleting(true)} className="inline-flex items-center justify-center h-10 px-5 text-[13px] font-medium rounded-sm border border-red-600 bg-red-600 text-white hover:bg-red-700 transition-colors">
            Supprimer définitivement
          </button>
        </div>
      </div>

      {deleting && (
        <DoubleConfirmModal
          title="Supprimer définitivement ce prestataire ?"
          description={<>
            Seront supprimés : le compte de connexion, la fiche, les conversations et messages, les avis, les contrats, les promotions, les collaborations avec les couples, les notifications et l&apos;historique d&apos;abonnement. Un abonnement Stripe ou PayPal actif sera résilié immédiatement.
            <span className="block mt-2">Pour seulement retirer le pro du site et de Google, utilisez plutôt « Désactiver la fiche ».</span>
          </>}
          confirmWord={vendor.name}
          busy={busy}
          onConfirm={deleteVendor}
          onClose={() => setDeleting(false)}
        />
      )}

      <nav className="flex gap-7 border-b border-stone-200 mb-6" aria-label="Sections">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`pb-3 -mb-px text-sm border-b-2 transition-colors ${tab === t.id ? 'border-rose-600 text-charcoal-900' : 'border-transparent text-charcoal-400 hover:text-charcoal-700'}`}>
            {t.label}
          </button>
        ))}
      </nav>

      {tab === 'profil' && <VendorProfileForm draft={toDraft(data)} onSave={saveSection} />}

      {tab === 'stats' && (
        <div className="space-y-6">
          <dl className="grid grid-cols-2 lg:grid-cols-4 bg-white shadow-sm divide-x divide-y divide-stone-100">
            {[
              { k: 'Couples ayant ajouté ce prestataire', v: stats.couples },
              { k: 'Conversations ouvertes', v: stats.conversations },
              { k: 'Contrats signés', v: `${stats.contractsSigned} / ${stats.contracts}` },
              { k: 'Mariages déclarés', v: vendor.weddingsCompleted },
              { k: 'Avis publiés', v: `${stats.reviewsPublished} / ${stats.reviews}` },
              { k: 'Note moyenne', v: stats.averageRating ?? 'Aucun avis' },
              { k: 'Événements au planning', v: stats.plannedEvents },
              { k: 'Fiche créée le', v: fmtDate(vendor.createdAt) || 'Inconnue' },
            ].map((s) => (
              <div key={s.k} className="px-5 py-4">
                <dt className="text-[10px] font-semibold tracking-[0.16em] uppercase text-charcoal-400">{s.k}</dt>
                <dd className="font-serif text-2xl text-charcoal-900 mt-1" style={{ fontWeight: 400 }}>{s.v}</dd>
              </div>
            ))}
          </dl>
          <ScoreCard vendor={vendor} onSave={async (n) => { await saveSection({ scoreAdjustment: n } as Partial<ProfileDraft>); }} />
          <section className="bg-white shadow-sm">
            <h3 className="px-6 pt-5 pb-3 border-b border-stone-100 font-serif text-lg text-charcoal-900" style={{ fontWeight: 400 }}>Derniers avis</h3>
            {recentReviews.length === 0 ? (
              <p className="p-8 text-center text-sm italic font-serif text-charcoal-400">Aucun avis pour le moment.</p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {recentReviews.map((r) => (
                  <li key={r.id} className="px-6 py-4">
                    <p className="text-sm text-charcoal-900">{r.author} · {r.rating}/5 <span className="text-xs text-charcoal-400">· {r.status === 'published' ? 'publié' : r.status || 'en attente'} · {fmtDate(r.createdAt)}</span></p>
                    {r.comment && <p className="text-sm text-charcoal-600 mt-1">{r.comment}</p>}
                    {r.reply && <p className="text-xs text-charcoal-400 mt-1.5 border-l-2 border-stone-200 pl-3">Réponse du prestataire : {r.reply}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {tab === 'abonnement' && subscription && (
        <section className="bg-white shadow-sm">
          <dl className="divide-y divide-stone-100 text-sm">
            {[
              ['Offre', subscription.tier === 'free' ? 'Gratuit' : subscription.planName],
              ['Statut', subscription.tier === 'free' && !subscription.status ? 'Aucun abonnement' : STATE_LABEL[subscription.state]],
              ['Paiement', subscription.provider ? PROVIDER_LABEL[subscription.provider] : 'Aucun'],
              ['Montant mensuel', subscription.monthlyAmount ? fmtEur(subscription.monthlyAmount) : '0 €'],
              ['Échéance', subscription.periodEnd ? `${fmtDate(subscription.periodEnd)}${subscription.daysLeft !== null ? ` (${subscription.daysLeft >= 0 ? `dans ${subscription.daysLeft} j` : 'dépassée'})` : ''}` : 'Aucune'],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between px-6 py-3.5"><dt className="text-charcoal-500">{k}</dt><dd className="text-charcoal-900">{v}</dd></div>
            ))}
          </dl>
          <div className="px-6 py-5 border-t border-stone-100 flex flex-wrap gap-3">
            <button onClick={() => setModal('gift')} className={btnPrimary}>Offrir une formule</button>
            <button onClick={() => setModal('trial')} className={btnOutline}>Accorder un essai</button>
            <button onClick={() => setModal('extend')} disabled={subscription.tier === 'free'} className={btnOutline}>Prolonger l’abonnement</button>
            {(subscription.state === 'trial' || subscription.state === 'gifted') && (
              <button onClick={revoke} className={btnDanger}>Retirer l’accès offert</button>
            )}
            <button onClick={() => setModal('history')} className={btnOutline}>Historique</button>
          </div>
        </section>
      )}

      {tab === 'compte' && (
        <section className="bg-white shadow-sm">
          {account ? (
            <dl className="divide-y divide-stone-100 text-sm">
              {[
                ['E-mail de connexion', account.email],
                ['Téléphone', account.phone || '—'],
                ['E-mail vérifié', account.emailVerified ? 'Oui' : 'Non'],
                ['Compte', account.disabled ? 'Bloqué' : 'Actif'],
                ['Inscrit le', fmtDateTime(account.createdAt)],
                ['Dernière connexion', fmtDateTime(account.lastSignInAt)],
                ['Identifiant', account.uid],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6 px-6 py-3.5"><dt className="text-charcoal-500">{k}</dt><dd className="text-charcoal-900 break-all text-right">{v}</dd></div>
              ))}
            </dl>
          ) : (
            <p className="p-8 text-center text-sm italic font-serif text-charcoal-400">Aucun compte de connexion lié à cette fiche (fiche créée manuellement).</p>
          )}
        </section>
      )}

      {subscription && modal === 'gift' && <GiftModal vendor={subscription} onClose={() => setModal(null)} onDone={() => { setModal(null); load(); }} />}
      {subscription && modal === 'trial' && <TrialModal vendor={subscription} onClose={() => setModal(null)} onDone={() => { setModal(null); load(); }} />}
      {subscription && modal === 'extend' && <ExtendModal vendor={subscription} onClose={() => setModal(null)} onDone={() => { setModal(null); load(); }} />}
      {subscription && modal === 'history' && <HistoryModal vendor={subscription} onClose={() => setModal(null)} />}
    </div>
  );
}
