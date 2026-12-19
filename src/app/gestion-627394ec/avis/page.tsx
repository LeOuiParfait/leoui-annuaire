'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, MessageSquareQuote, Star, X } from 'lucide-react';
import { toast } from 'sonner';
import PageLoader from '@/components/loaders/PageLoader';
import { btnDanger, btnPrimary, small } from '@/components/admin/buttons';
import { reviewModerationApi } from '@/features/review-moderation/ui/reviewModerationClient';
import type { ModerationReview, ReviewStatus } from '@/features/review-moderation/domain/types';

const TABS: { id: ReviewStatus; label: string }[] = [
  { id: 'pending', label: 'À valider' },
  { id: 'published', label: 'Publiés' },
  { id: 'rejected', label: 'Refusés' },
];

const fmt = (iso: string) => (iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '');

export default function AdminAvisPage() {
  const [tab, setTab] = useState<ReviewStatus>('pending');
  const [reviews, setReviews] = useState<ModerationReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<ModerationReview | null>(null);
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setReviews((await reviewModerationApi.list(tab)).reviews);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Chargement impossible');
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  const approve = async (r: ModerationReview) => {
    setBusyId(r.id);
    try {
      await reviewModerationApi.approve(r.id);
      toast.success('Avis publié, le prestataire est prévenu');
      setReviews((l) => l.filter((x) => x.id !== r.id));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur');
    } finally {
      setBusyId(null);
    }
  };

  const confirmReject = async () => {
    if (!rejecting) return;
    setBusyId(rejecting.id);
    try {
      await reviewModerationApi.reject(rejecting.id, reason);
      toast.success('Avis refusé');
      setReviews((l) => l.filter((x) => x.id !== rejecting.id));
      setRejecting(null);
      setReason('');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <p className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Administration</p>
        <h1 className="font-serif text-charcoal-900" style={{ fontSize: 'clamp(1.4rem, 2.5vw, 1.8rem)', fontWeight: 400 }}>Avis clients</h1>
        <p className="text-sm text-charcoal-500 mt-0.5">Un avis n’apparaît sur la fiche du prestataire qu’après votre validation.</p>
      </div>

      <div className="flex gap-1 border-b border-charcoal-100 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm whitespace-nowrap border-b-2 -mb-px transition-colors ${
              tab === t.id ? 'border-rose-600 text-rose-700 font-medium' : 'border-transparent text-charcoal-500 hover:text-charcoal-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <PageLoader variant="toast" className="!py-10" />
      ) : reviews.length === 0 ? (
        <div className="bg-white rounded-2xl border border-charcoal-100 p-14 text-center">
          <MessageSquareQuote className="w-9 h-9 text-charcoal-200 mx-auto mb-3" />
          <p className="text-sm text-charcoal-400">{tab === 'pending' ? 'Aucun avis en attente de validation.' : 'Aucun avis dans cette liste.'}</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {reviews.map((r) => (
            <li key={r.id} className="bg-white rounded-2xl border border-charcoal-100 p-5">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3 min-w-0">
                  {r.client_photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.client_photo} alt="" className="w-10 h-10 rounded-full object-cover flex-shrink-0" />
                  ) : (
                    <span className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center font-serif flex-shrink-0">
                      {(r.client_name || '?').charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-charcoal-900 truncate">{r.client_name}</p>
                    <p className="text-xs text-charcoal-500 truncate">
                      pour <strong className="font-medium text-charcoal-700">{r.vendor_name}</strong> · {fmt(r.created_at)}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-charcoal-900">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> {r.rating}/5
                </span>
              </div>

              <p className="mt-3 text-sm text-charcoal-700 leading-relaxed whitespace-pre-line break-words">{r.comment || <em className="text-charcoal-400">Sans commentaire</em>}</p>
              {r.rejection_reason && <p className="mt-2 text-xs text-rose-700">Motif du refus : {r.rejection_reason}</p>}

              {r.status !== 'published' && (
                <div className="flex flex-wrap gap-2 mt-4">
                  <button disabled={busyId === r.id} onClick={() => approve(r)} className={`${btnPrimary} ${small}`}>
                    <Check className="w-4 h-4" /> Valider et publier
                  </button>
                  {r.status === 'pending' && (
                    <button disabled={busyId === r.id} onClick={() => { setRejecting(r); setReason(''); }} className={`${btnDanger} ${small}`}>
                      <X className="w-4 h-4" /> Refuser
                    </button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {rejecting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60" onClick={() => setRejecting(null)}>
          <div className="bg-white w-full max-w-md rounded-2xl p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-serif text-xl text-charcoal-900">Refuser cet avis ?</h2>
            <p className="text-sm text-charcoal-500">L’avis de {rejecting.client_name} ne sera pas affiché. Vous pouvez indiquer un motif (conservé en interne et communiqué au couple).</p>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ex : propos injurieux, avis sans lien avec la prestation…"
              className="w-full px-4 py-3 border border-charcoal-200 rounded-xl text-sm resize-none focus:outline-none focus:border-rose-400"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setRejecting(null)} className="px-4 py-2 text-sm text-charcoal-600 hover:text-charcoal-900">Annuler</button>
              <button onClick={confirmReject} disabled={busyId === rejecting.id} className={`${btnDanger} ${small}`}>Confirmer le refus</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
