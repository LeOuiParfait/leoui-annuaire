'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import ChampagneSpinner from '@/components/loaders/ChampagneSpinner';
import { DoubleConfirmModal } from '@/components/admin/DoubleConfirmModal';
import { btnDanger, btnOutline, btnPrimary, small } from '@/components/admin/buttons';
import { LocationFilterInput, useLocationFilter } from '@/components/admin/LocationFilter';
import { auth } from '@/lib/firebase';
import { VENDOR_CATEGORY_GROUPS } from '@/lib/vendor-categories';
import { TIER_BADGE, type SubscriptionTier } from '@/lib/subscription-plans';
import { compareWithManualRank, manualRankOf, matchesCategory, matchesLocation, rankScopeKey } from '@/lib/vendor-ranking';
import type { RankableVendor } from '@/features/vendor-admin/domain/ranking';

async function call<T>(init?: RequestInit): Promise<T> {
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch('/api/admin/vendors/ranking', { ...init, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.ok === false) throw new Error(json.error || 'Une erreur est survenue.');
  return json as T;
}

const field = 'w-full border border-stone-300 focus:border-rose-600 focus:ring-0 outline-none text-sm px-3 py-2 bg-white';

export default function AdminClassementPage() {
  const [vendors, setVendors] = useState<RankableVendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('Tous');
  const where = useLocationFilter();
  const [order, setOrder] = useState<string[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setVendors((await call<{ vendors: RankableVendor[] }>()).vendors); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Chargement impossible'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const key = rankScopeKey(category, where.text);

  const baseList = useMemo(() => vendors
    .filter((v) => v.status !== 'inactive' && matchesCategory(v.category, category) && matchesLocation(v.location, where.text, where.area))
    .sort(compareWithManualRank<RankableVendor>(key, (a, b) => b.score - a.score)),
  [vendors, category, where.text, where.area, key]);

  const initialPinned = useMemo(() => baseList.filter((v) => manualRankOf(v, key) !== null).map((v) => v.id), [baseList, key]);
  useEffect(() => { setOrder(null); }, [key, vendors]);

  const byId = useMemo(() => new Map(baseList.map((v) => [v.id, v])), [baseList]);
  const pinned = order ?? initialPinned;
  const rest = baseList.map((v) => v.id).filter((id) => !pinned.includes(id));
  const ids = [...pinned, ...rest];
  const list = ids.map((id) => byId.get(id)).filter(Boolean) as RankableVendor[];
  const dirty = order !== null;
  const hasManual = baseList.some((v) => manualRankOf(v, key) !== null);

  const pin = (id: string, at = pinned.length) => {
    const next = pinned.filter((x) => x !== id);
    next.splice(Math.min(at, next.length), 0, id);
    setOrder(next);
  };
  const unpin = (id: string) => setOrder(pinned.filter((x) => x !== id));
  const move = (from: number, to: number) => {
    if (to < 0 || to >= pinned.length || from === to) return;
    const next = [...pinned];
    const [x] = next.splice(from, 1);
    next.splice(to, 0, x);
    setOrder(next);
  };

  const save = async () => {
    setSaving(true);
    try {
      if (pinned.length === 0) await call({ method: 'DELETE', body: JSON.stringify({ key }) });
      else await call({ method: 'PUT', body: JSON.stringify({ key, order: pinned }) });
      toast.success('Classement enregistré. Il s’applique à la liste publique correspondante.');
      await load();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Enregistrement impossible'); }
    finally { setSaving(false); }
  };

  const reset = async () => {
    setSaving(true);
    try { await call({ method: 'DELETE', body: JSON.stringify({ key }) }); toast.success('Retour à l’ordre automatique'); setConfirmReset(false); await load(); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Action impossible'); }
    finally { setSaving(false); }
  };

  return (
    <div className="max-w-4xl">
      <div className="mb-6">
        <p className="text-[10px] font-semibold tracking-[0.24em] uppercase text-rose-600">Visibilité</p>
        <h1 className="font-serif text-charcoal-900 text-3xl mt-1" style={{ fontWeight: 400 }}>Classement des prestataires</h1>
        <p className="text-sm text-charcoal-500 mt-1 max-w-2xl">
          Choisissez une liste (une catégorie, un lieu, ou les deux), par exemple « Wedding planner » à « Ris-Orangis ». Épinglez ensuite les prestataires que vous voulez mettre en avant et placez-les dans l’ordre voulu. Les épinglés passent en premier sur le site, les autres suivent dans l’ordre de l’algorithme. Le classement s’applique au tri « Pertinence ».
        </p>
      </div>

      <section className="bg-white shadow-sm p-5 mb-6">
        <div className="flex flex-wrap gap-5 items-start">
          <div className="min-w-[240px]">
            <span className="block text-xs text-charcoal-500 mb-1">Catégorie</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={field}>
              <option value="Tous">Toutes les catégories</option>
              {VENDOR_CATEGORY_GROUPS.map((g) => (
                <optgroup key={g.label} label={g.label}>{g.items.map((c) => <option key={c} value={c}>{c}</option>)}</optgroup>
              ))}
            </select>
          </div>
          <LocationFilterInput filter={where} />
        </div>
        <p className="text-xs text-charcoal-400 mt-4">
          Liste en cours : <strong className="text-charcoal-700">{category === 'Tous' ? 'Toutes catégories' : category}{where.text ? `, ${where.text}` : ', toute la France'}</strong>
          {' '}({list.length} prestataire{list.length > 1 ? 's' : ''}, {pinned.length} épinglé{pinned.length > 1 ? 's' : ''}){hasManual ? ' · classement manuel actif' : ' · ordre automatique'}
        </p>
      </section>

      <section className="bg-white shadow-sm">
        {loading ? (
          <div className="p-12 flex justify-center"><ChampagneSpinner className="w-5 h-5 text-rose-400" /></div>
        ) : list.length === 0 ? (
          <p className="p-12 text-center text-sm text-charcoal-400">Aucun prestataire dans cette liste.</p>
        ) : (
          <ol>
            {list.map((v, i) => {
              const badge = TIER_BADGE[v.tier as SubscriptionTier];
              const isPinned = i < pinned.length;
              return (
                <li key={v.id} draggable onDragStart={() => setDragId(v.id)} onDragEnd={() => setDragId(null)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => { if (dragId && isPinned) pin(dragId, i); setDragId(null); }}
                  className={`flex items-center gap-4 px-5 py-3 border-b border-stone-100 last:border-0 ${isPinned ? 'bg-rose-50/40' : 'bg-white'} ${dragId === v.id ? 'opacity-40' : ''}`}>
                  <span className="w-8 text-center font-serif text-xl text-charcoal-900" aria-label={isPinned ? `Position ${i + 1}` : 'Non épinglé'}>{isPinned ? i + 1 : '·'}</span>
                  <span className="cursor-grab text-charcoal-300 select-none text-lg" title="Glisser pour déplacer" aria-hidden>⋮⋮</span>
                  <div className="w-12 h-12 bg-stone-100 flex-shrink-0 overflow-hidden">{v.imageUrl && <img src={v.imageUrl} alt="" className="w-full h-full object-cover" />}</div>
                  <div className="flex-1 min-w-0">
                    <Link href={`/gestion-627394ec/prestataires/${v.id}`} className="text-sm font-medium text-charcoal-900 hover:text-rose-600 truncate block">{v.name}</Link>
                    <p className="text-xs text-charcoal-400 truncate">{v.category} · {v.location || 'Lieu non renseigné'}</p>
                    <p className="text-[11px] text-charcoal-400 mt-0.5">
                      {badge ? badge.label : 'Gratuit'} · score {v.score} · {isPinned ? (dirty ? 'épinglé, à enregistrer' : 'épinglé') : 'ordre automatique'}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {isPinned ? (
                      <>
                        <button onClick={() => move(i, 0)} disabled={i === 0} className={`${btnOutline} ${small}`} title="Mettre en premier">En premier</button>
                        <button onClick={() => move(i, i - 1)} disabled={i === 0} className={`${btnOutline} ${small}`} aria-label="Monter" title="Monter">Monter</button>
                        <button onClick={() => move(i, i + 1)} disabled={i === pinned.length - 1} className={`${btnOutline} ${small}`} aria-label="Descendre" title="Descendre">Descendre</button>
                        <button onClick={() => unpin(v.id)} className={`${btnDanger} ${small}`} title="Retirer du classement">Désépingler</button>
                      </>
                    ) : (
                      <button onClick={() => pin(v.id)} className={`${btnPrimary} ${small}`} title="Ajouter à la fin des prestataires épinglés">Épingler</button>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {confirmReset && (
        <DoubleConfirmModal
          title="Revenir à l’ordre automatique ?"
          description="Le classement manuel de cette liste sera effacé. Les prestataires reprendront l’ordre de l’algorithme."
          confirmWord="CONFIRMER"
          actionLabel="Effacer le classement"
          busy={saving}
          onConfirm={reset}
          onClose={() => setConfirmReset(false)}
        />
      )}

      <div className="sticky bottom-0 bg-stone-50/95 backdrop-blur py-4 mt-4 flex items-center justify-between gap-4 flex-wrap">
        <p className="text-sm text-charcoal-500">{dirty ? 'Ordre modifié, pensez à enregistrer.' : 'Épinglez les prestataires voulus, puis réordonnez-les avec les boutons ou en les faisant glisser.'}</p>
        <div className="flex gap-3">
          <button onClick={() => setConfirmReset(true)} disabled={saving || !hasManual} className={btnDanger}>Revenir à l’ordre automatique</button>
          <button onClick={save} disabled={saving || !dirty} className={btnPrimary}>
            {saving && <ChampagneSpinner className="w-4 h-4" />} Enregistrer le classement
          </button>
        </div>
      </div>
    </div>
  );
}
