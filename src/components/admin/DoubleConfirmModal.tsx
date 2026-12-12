'use client';

import React, { useState } from 'react';
import { btnOutline } from '@/components/admin/buttons';

const dangerSolid = 'inline-flex items-center justify-center h-10 px-5 text-[13px] font-medium rounded-sm border border-red-600 bg-red-600 text-white hover:bg-red-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed';

interface Props {
  title: string;
  description: React.ReactNode;
  /** Mot à retaper à la 2e étape (par défaut SUPPRIMER). */
  confirmWord?: string;
  actionLabel?: string;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}

/** Suppression en deux étapes : lecture de l'avertissement, puis saisie d'un mot de confirmation. */
export function DoubleConfirmModal({ title, description, confirmWord = 'SUPPRIMER', actionLabel = 'Supprimer définitivement', busy, onConfirm, onClose }: Props) {
  const [step, setStep] = useState<1 | 2>(1);
  const [typed, setTyped] = useState('');
  const ok = typed.trim().toLowerCase() === confirmWord.trim().toLowerCase();

  return (
    <div className="fixed inset-0 z-50 bg-charcoal-900/50 flex items-center justify-center p-4" role="dialog" aria-modal="true" onClick={busy ? undefined : onClose}>
      <div className="bg-white max-w-lg w-full p-7 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <p className="text-[10px] font-semibold tracking-[0.24em] uppercase text-red-600">Confirmation {step} sur 2</p>
        <h2 className="mt-1 font-serif text-2xl text-charcoal-900" style={{ fontWeight: 400 }}>{title}</h2>
        {step === 1 ? (
          <>
            <div className="mt-3 text-sm text-charcoal-600 leading-relaxed">{description}</div>
            <p className="mt-3 text-sm font-medium text-red-700">Cette action est irréversible.</p>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={onClose} className={btnOutline}>Annuler</button>
              <button onClick={() => setStep(2)} className={dangerSolid}>Je comprends, continuer</button>
            </div>
          </>
        ) : (
          <>
            <label className="block mt-4 text-sm text-charcoal-700">
              Pour confirmer, tapez <span className="font-semibold text-charcoal-900">{confirmWord}</span> ci-dessous.
              <input value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus disabled={busy}
                className="mt-2 w-full h-10 px-3 border border-stone-300 text-sm focus:outline-none focus:border-red-500" />
            </label>
            <div className="mt-6 flex justify-between gap-3">
              <button onClick={() => { setStep(1); setTyped(''); }} disabled={busy} className={btnOutline}>Retour</button>
              <div className="flex gap-3">
                <button onClick={onClose} disabled={busy} className={btnOutline}>Annuler</button>
                <button onClick={() => onConfirm()} disabled={!ok || busy} className={dangerSolid}>{busy ? 'Suppression...' : actionLabel}</button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
