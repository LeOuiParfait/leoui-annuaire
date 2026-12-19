'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Check, FileText, Loader2, ShieldCheck, X } from 'lucide-react';
import { toast } from 'sonner';
import PageLoader from '@/components/loaders/PageLoader';
import { btnDanger, btnOutline, btnPrimary } from '@/components/admin/buttons';
import { verificationApi } from '@/features/vendor-verification/ui/verificationClient';
import {
  COMPANY_FIELDS, FIELD_LABELS,
  type DocKind, type ReviewKey, type VendorContact, type VendorVerification,
} from '@/features/vendor-verification/domain/types';

const RC_LABEL: Record<string, string> = {
  yes: 'Oui, dispose d’une RC Pro', no: 'Non, pas de RC Pro', in_progress: 'En cours de souscription', not_applicable: 'Non applicable à son activité',
};
const REG_LABEL: Record<string, string> = { kbis: 'Extrait Kbis', rne: 'Justificatif RNE', sirene: 'Avis de situation Sirene' };

export default function VerificationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [v, setV] = useState<VendorVerification | null>(null);
  const [vendor, setVendor] = useState<VendorContact | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [viewer, setViewer] = useState<{ kind: DocKind; url: string; format: string; name: string } | null>(null);
  const [fixing, setFixing] = useState<ReviewKey | null>(null);
  const [fixNote, setFixNote] = useState('');
  const [message, setMessage] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    try {
      const r = await verificationApi.adminDetail(id);
      setV(r.verification);
      setVendor(r.vendor);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Dossier introuvable');
    } finally {
      setLoading(false);
    }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const act = async (body: Record<string, unknown>, ok?: string) => {
    setBusy(true);
    try {
      setV((await verificationApi.adminAct(id, body)).verification);
      if (ok) toast.success(ok);
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Action impossible');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const openDoc = async (kind: DocKind) => {
    try {
      const d = await verificationApi.adminDocument(id, kind);
      setViewer({ kind, ...d });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Document indisponible');
    }
  };

  if (loading) return <PageLoader variant="toast" className="!py-12" />;
  if (!v || !vendor) return <p className="text-sm text-charcoal-500">Dossier introuvable.</p>;

  const reviewable = v.status === 'submitted';
  const closed = v.status === 'validated' || v.status === 'rejected';

  const status = (k: ReviewKey) => v.review[k];
  const markRow = (k: ReviewKey, value: React.ReactNode, extra?: React.ReactNode) => {
    const m = status(k);
    return (
      <div key={k} className={`px-5 py-4 flex flex-wrap items-start gap-x-4 gap-y-2 ${m?.status === 'to_fix' ? 'bg-rose-50/50' : m?.status === 'approved' ? 'bg-emerald-50/40' : ''}`}>
        <div className="min-w-0 flex-1 basis-60">
          <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-charcoal-400">{FIELD_LABELS[k]}</p>
          <div className="text-sm text-charcoal-900 mt-0.5 break-words">{value || <span className="text-charcoal-300">Non renseigné</span>}</div>
          {m?.status === 'to_fix' && m.note && <p className="text-xs text-rose-700 mt-1">À corriger : {m.note}</p>}
        </div>
        {extra}
        {reviewable && (
          <div className="flex gap-1.5 flex-shrink-0">
            <button disabled={busy} onClick={() => act({ action: 'mark', key: k, status: 'approved' })} title="Valider"
              className={`w-9 h-9 flex items-center justify-center rounded-lg border transition-colors ${m?.status === 'approved' ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-charcoal-200 text-charcoal-500 hover:border-emerald-500 hover:text-emerald-600'}`}>
              <Check className="w-4 h-4" />
            </button>
            <button disabled={busy} onClick={() => { setFixing(k); setFixNote(m?.status === 'to_fix' ? m.note || '' : ''); }} title="Demander une correction"
              className={`w-9 h-9 flex items-center justify-center rounded-lg border transition-colors ${m?.status === 'to_fix' ? 'bg-rose-600 border-rose-600 text-white' : 'border-charcoal-200 text-charcoal-500 hover:border-rose-500 hover:text-rose-600'}`}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    );
  };

  const docButton = (kind: DocKind) =>
    v.documents[kind] ? (
      <button onClick={() => openDoc(kind)} className="inline-flex items-center gap-1.5 px-3 h-9 text-xs font-medium border border-charcoal-200 hover:border-rose-500 hover:text-rose-700 rounded-lg transition-colors">
        <FileText className="w-3.5 h-3.5" /> Voir le document
      </button>
    ) : null;

  return (
    <div className="space-y-6 max-w-4xl pb-10">
      <Link href="/gestion-627394ec/verifications" className="inline-flex items-center gap-1.5 text-sm text-charcoal-500 hover:text-charcoal-900"><ArrowLeft className="w-4 h-4" /> Retour aux dossiers</Link>

      <header className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Dossier de vérification</p>
          <h1 className="font-serif text-charcoal-900" style={{ fontSize: 'clamp(1.5rem, 2.6vw, 2rem)', fontWeight: 400 }}>{vendor.name}</h1>
          <p className="text-sm text-charcoal-500 mt-0.5">{vendor.email}</p>
        </div>
        <Link href={`/gestion-627394ec/prestataires/${id}`} className={`${btnOutline} !h-9 !text-xs`}>Fiche prestataire</Link>
      </header>

      {closed && (
        <div className={`flex gap-3 p-4 rounded-xl border ${v.status === 'validated' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'}`}>
          <ShieldCheck className="w-5 h-5 flex-shrink-0" />
          <div className="text-sm">
            {v.status === 'validated' ? 'Dossier validé : compte activé.' : <>Dossier refusé. Suppression programmée le {new Date(v.deletion_scheduled_at || '').toLocaleDateString('fr-FR')}.<br />Motif : {v.admin_message}</>}
          </div>
        </div>
      )}
      {v.status === 'changes_requested' && <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">En attente des corrections du prestataire.</p>}
      {v.status === 'incomplete' && <p className="text-sm text-charcoal-600 bg-stone-100 rounded-xl px-4 py-3">Le prestataire n’a pas encore soumis son dossier.</p>}

      <section>
        <h2 className="font-serif text-xl text-charcoal-900 pb-2 mb-3 border-b border-charcoal-900">Informations de l’entreprise</h2>
        <div className="bg-white rounded-2xl border border-charcoal-100 divide-y divide-charcoal-100 overflow-hidden">
          {COMPANY_FIELDS.map((f) => markRow(f, v.company[f]))}
        </div>
      </section>

      <section>
        <h2 className="font-serif text-xl text-charcoal-900 pb-2 mb-3 border-b border-charcoal-900">Justificatifs</h2>
        <div className="bg-white rounded-2xl border border-charcoal-100 divide-y divide-charcoal-100 overflow-hidden">
          {markRow('identity', v.documents.identity?.original_name, docButton('identity'))}
          {markRow('registration', v.documents.registration ? `${REG_LABEL[v.registration_type || ''] || 'Justificatif'} · ${v.documents.registration.original_name}` : '', docButton('registration'))}
          {v.documents.insurance && markRow('insurance', v.documents.insurance.original_name, docButton('insurance'))}
        </div>
        <p className="text-sm text-charcoal-600 mt-3"><strong className="font-medium">RC Pro :</strong> {RC_LABEL[v.rc_pro || ''] || 'Non renseigné'} <span className="text-charcoal-400">(déclaratif, non bloquant)</span></p>
      </section>

      {reviewable && (
        <section className="bg-white rounded-2xl border border-charcoal-100 p-5 space-y-4">
          <h2 className="font-serif text-xl text-charcoal-900">Décision</h2>
          <textarea rows={2} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Message au prestataire pour accompagner les corrections (facultatif)"
            className="w-full px-4 py-3 border border-charcoal-200 rounded-xl text-sm resize-none focus:outline-none focus:border-rose-400" />
          <div className="flex flex-wrap gap-2">
            <button disabled={busy} onClick={() => act({ action: 'validate' }, 'Compte validé et activé')} className={btnPrimary}>
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Tout est bon : valider le compte
            </button>
            <button disabled={busy} onClick={() => act({ action: 'request_changes', message }, 'Corrections demandées, e-mail envoyé')} className={btnOutline}>Demander des corrections</button>
            <button disabled={busy} onClick={() => { setRejecting(true); setReason(''); }} className={btnDanger}>Refuser le dossier</button>
          </div>
          <p className="text-xs text-charcoal-400">Validez chaque élément avec le crochet, ou signalez-le avec la croix. Les éléments validés restent verrouillés côté prestataire.</p>
        </section>
      )}

      {/* Visionneuse intégrée */}
      {viewer && (
        <div className="fixed inset-0 z-50 bg-stone-900/80 flex items-center justify-center p-3 sm:p-6" onClick={() => setViewer(null)}>
          <div className="bg-white w-full max-w-4xl h-[88vh] flex flex-col rounded-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-charcoal-100">
              <div className="min-w-0"><p className="text-sm font-medium text-charcoal-900 truncate">{FIELD_LABELS[viewer.kind]}</p><p className="text-xs text-charcoal-500 truncate">{viewer.name}</p></div>
              <button onClick={() => setViewer(null)} className="w-9 h-9 rounded-full hover:bg-stone-100 flex items-center justify-center"><X className="w-4 h-4" /></button>
            </div>
            <div className="flex-1 bg-stone-100 overflow-auto flex items-center justify-center">
              {viewer.format?.toLowerCase() === 'pdf' ? (
                <iframe src={viewer.url} title={viewer.name} className="w-full h-full" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={viewer.url} alt={viewer.name} className="max-w-full max-h-full object-contain" />
              )}
            </div>
            <p className="px-5 py-2 text-[11px] text-charcoal-400 border-t border-charcoal-100">Lien sécurisé valable 5 minutes. Document confidentiel : ne pas télécharger ni partager.</p>
          </div>
        </div>
      )}

      {fixing && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 flex items-center justify-center p-4" onClick={() => setFixing(null)}>
          <div className="bg-white w-full max-w-md rounded-2xl p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-serif text-xl">À corriger : {FIELD_LABELS[fixing]}</h2>
            <textarea rows={3} autoFocus value={fixNote} onChange={(e) => setFixNote(e.target.value)} placeholder="Ex : le Kbis est illisible, merci d’envoyer un scan plus net."
              className="w-full px-4 py-3 border border-charcoal-200 rounded-xl text-sm resize-none focus:outline-none focus:border-rose-400" />
            <div className="flex justify-end gap-2">
              <button onClick={() => setFixing(null)} className="px-4 py-2 text-sm text-charcoal-600">Annuler</button>
              <button disabled={!fixNote.trim() || busy} onClick={async () => { if (await act({ action: 'mark', key: fixing, status: 'to_fix', note: fixNote })) setFixing(null); }} className={btnPrimary}>Enregistrer</button>
            </div>
          </div>
        </div>
      )}

      {rejecting && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 flex items-center justify-center p-4" onClick={() => setRejecting(false)}>
          <div className="bg-white w-full max-w-md rounded-2xl p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-serif text-xl">Refuser ce dossier ?</h2>
            <p className="text-sm text-charcoal-500">Le profil et toutes les données de {vendor.name} seront supprimés définitivement après 30 jours. Le prestataire en est informé par e-mail avec le motif.</p>
            <textarea rows={3} autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Motif du refus (obligatoire)"
              className="w-full px-4 py-3 border border-charcoal-200 rounded-xl text-sm resize-none focus:outline-none focus:border-rose-400" />
            <div className="flex justify-end gap-2">
              <button onClick={() => setRejecting(false)} className="px-4 py-2 text-sm text-charcoal-600">Annuler</button>
              <button disabled={!reason.trim() || busy} onClick={async () => { if (await act({ action: 'reject', reason }, 'Dossier refusé, suppression programmée')) setRejecting(false); }} className={btnDanger}>Confirmer le refus</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
