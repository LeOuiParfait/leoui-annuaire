'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { btnDanger, btnOutline, btnPrimary, small } from '@/components/admin/buttons';
import { toast } from 'sonner';
import ChampagneSpinner from '@/components/loaders/ChampagneSpinner';
import type { Article } from '@/lib/articles';
import { articlesAdminApi } from '@/features/articles-admin/ui/articlesAdminClient';

const sel = 'bg-transparent border-0 border-b border-stone-300 focus:border-rose-600 focus:ring-0 text-sm py-1.5 pr-6 outline-none';
const PAGE_SIZE = 15;

export default function AdminArticlesPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<Article | null>(null);

  const load = useCallback(async () => {
    try { setArticles(await articlesAdminApi.list()); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Chargement impossible'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => setPage(1), [q, status]);

  const rows = useMemo(() => articles.filter((a) => {
    const t = q.trim().toLowerCase();
    return (!t || a.title.toLowerCase().includes(t) || a.category.toLowerCase().includes(t)) && (!status || a.status === status);
  }), [articles, q, status]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const visible = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const act = async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); toast.success(ok); await load(); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Action impossible'); }
  };

  return (
    <div>
      <div className="mb-6 flex items-end justify-between gap-4 flex-wrap">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.24em] uppercase text-rose-600">Média</p>
          <h1 className="font-serif text-charcoal-900 text-3xl mt-1" style={{ fontWeight: 400 }}>Articles</h1>
          <p className="text-sm text-charcoal-500 mt-1">{articles.filter((a) => a.status === 'published').length} publiés, {articles.filter((a) => a.status !== 'published').length} brouillons</p>
        </div>
        <Link href="/gestion-627394ec/articles/nouveau" className={btnPrimary}>
          Nouvel article
        </Link>
      </div>

      <section className="bg-white shadow-sm">
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3 px-5 pt-4 pb-3 border-b border-stone-100">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un article" aria-label="Rechercher"
            className="flex-1 min-w-[200px] border-0 border-b border-stone-300 focus:border-rose-600 focus:ring-0 outline-none text-sm py-1.5 px-0" />
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={sel} aria-label="Statut">
            <option value="">Tous les statuts</option>
            <option value="published">Publiés</option>
            <option value="draft">Brouillons</option>
          </select>
        </div>

        {loading ? (
          <div className="p-12 flex justify-center"><ChampagneSpinner className="w-5 h-5 text-rose-400" /></div>
        ) : visible.length === 0 ? (
          <p className="p-12 text-center font-serif italic text-charcoal-400">Aucun article.</p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {visible.map((a) => (
              <li key={a.id} className="flex items-center gap-4 px-5 py-4 hover:bg-stone-50/70">
                <div className="w-20 h-14 bg-stone-100 flex-shrink-0 overflow-hidden">
                  {a.imageUrl && <img src={a.imageUrl} alt="" className="w-full h-full object-cover" />}
                </div>
                <div className="flex-1 min-w-0">
                  <Link href={`/gestion-627394ec/articles/${a.id}`} className="font-serif text-lg text-charcoal-900 hover:text-rose-600 transition-colors line-clamp-1">{a.title}</Link>
                  <p className="text-xs text-charcoal-400 mt-0.5">
                    {a.category} · {a.readTime} · {a.date}
                    {a.featured && <span className="text-rose-600"> · À la une</span>}
                  </p>
                </div>
                <span className="hidden sm:inline-flex items-center gap-2 text-sm text-charcoal-600 whitespace-nowrap">
                  <span className={`w-2 h-2 rounded-full ${a.status === 'published' ? 'bg-emerald-500' : 'bg-stone-300'}`} />
                  {a.status === 'published' ? 'Publié' : 'Brouillon'}
                </span>
                <div className="flex items-center gap-2 whitespace-nowrap">
                  <Link href={`/gestion-627394ec/articles/${a.id}`} className={`${btnPrimary} ${small}`}>Modifier</Link>
                  <button onClick={() => act(() => articlesAdminApi.setStatus(a.id, a.status === 'published' ? 'draft' : 'published'), a.status === 'published' ? 'Article retiré du site' : 'Article publié')}
                    className={`${btnOutline} ${small}`}>{a.status === 'published' ? 'Dépublier' : 'Publier'}</button>
                  <button onClick={() => setToDelete(a)} className={`${btnDanger} ${small}`}>Supprimer</button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {pages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-stone-100 text-sm text-charcoal-500">
            <span>Page {page} sur {pages}</span>
            <div className="flex gap-5">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="disabled:text-charcoal-300 hover:text-charcoal-900">Précédente</button>
              <button onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page === pages} className="disabled:text-charcoal-300 hover:text-charcoal-900">Suivante</button>
            </div>
          </div>
        )}
      </section>

      {toDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal-900/40 p-4" onClick={() => setToDelete(null)}>
          <div className="bg-white max-w-md w-full p-6 shadow-xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h2 className="font-serif text-xl text-charcoal-900" style={{ fontWeight: 400 }}>Supprimer cet article ?</h2>
            <p className="text-sm text-charcoal-500 mt-2">« {toDelete.title} » sera définitivement supprimé. Cette action est irréversible.</p>
            <div className="flex justify-end gap-5 mt-6 text-[13px]">
              <button onClick={() => setToDelete(null)} className={btnOutline}>Annuler</button>
              <button onClick={() => { const a = toDelete; setToDelete(null); act(() => articlesAdminApi.remove(a.id), 'Article supprimé'); }}
                className={btnPrimary}>Supprimer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
