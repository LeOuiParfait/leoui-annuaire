'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import PageLoader from '@/components/loaders/PageLoader';
import { verificationApi } from '@/features/vendor-verification/ui/verificationClient';
import type { VerificationListItem, VerificationStatus } from '@/features/vendor-verification/domain/types';

const TABS = [
  { id: 'submitted', label: 'À vérifier' },
  { id: 'changes_requested', label: 'En correction' },
  { id: 'closed', label: 'Clôturés' },
] as const;

const STATUS_LABEL: Record<VerificationStatus, { label: string; cls: string }> = {
  incomplete: { label: 'Dossier incomplet', cls: 'bg-stone-100 text-stone-600' },
  submitted: { label: 'À vérifier', cls: 'bg-amber-50 text-amber-700' },
  changes_requested: { label: 'Corrections demandées', cls: 'bg-rose-50 text-rose-700' },
  validated: { label: 'Validé', cls: 'bg-emerald-50 text-emerald-700' },
  rejected: { label: 'Refusé', cls: 'bg-red-50 text-red-700' },
};

const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '');

export default function AdminVerificationsPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('submitted');
  const [items, setItems] = useState<VerificationListItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems((await verificationApi.adminList(tab)).items);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Chargement impossible');
    } finally {
      setLoading(false);
    }
  }, [tab]);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <p className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Administration</p>
        <h1 className="font-serif text-charcoal-900" style={{ fontSize: 'clamp(1.4rem, 2.5vw, 1.8rem)', fontWeight: 400 }}>Vérification des professionnels</h1>
        <p className="text-sm text-charcoal-500 mt-0.5">Examinez les dossiers, validez élément par élément, demandez des corrections ou refusez.</p>
      </div>

      <div className="flex gap-1 border-b border-charcoal-100 overflow-x-auto">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm whitespace-nowrap border-b-2 -mb-px transition-colors ${tab === t.id ? 'border-rose-600 text-rose-700 font-medium' : 'border-transparent text-charcoal-500 hover:text-charcoal-900'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <PageLoader variant="toast" className="!py-10" />
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-charcoal-100 p-14 text-center">
          <ShieldCheck className="w-9 h-9 text-charcoal-200 mx-auto mb-3" />
          <p className="text-sm text-charcoal-400">Aucun dossier dans cette liste.</p>
        </div>
      ) : (
        <ul className="bg-white rounded-2xl border border-charcoal-100 divide-y divide-charcoal-100 overflow-hidden">
          {items.map((i) => (
            <li key={i.vendor_id}>
              <Link href={`/gestion-627394ec/verifications/${i.vendor_id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-stone-50 transition-colors">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-charcoal-900 truncate">{i.vendor_name}</p>
                  <p className="text-xs text-charcoal-500 mt-0.5">
                    {i.submitted_at ? `Soumis le ${fmt(i.submitted_at)}` : 'Non soumis'}
                    {i.deletion_scheduled_at && ` · suppression le ${fmt(i.deletion_scheduled_at)}`}
                  </p>
                </div>
                <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${STATUS_LABEL[i.status].cls}`}>{STATUS_LABEL[i.status].label}</span>
                <ChevronRight className="w-4 h-4 text-charcoal-300 flex-shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
