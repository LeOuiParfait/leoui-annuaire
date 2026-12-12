'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { btnOutline, btnPrimary } from '@/components/admin/buttons';
import dynamic from 'next/dynamic';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import ChampagneSpinner from '@/components/loaders/ChampagneSpinner';
import MediaList from '@/components/admin/MediaList';
import { uploadFile } from '@/lib/storage';
import { ARTICLE_CATEGORIES } from '@/features/articles-admin/domain/article-input';
import { readTimeFromContent } from '@/features/articles-admin/domain/article-content';
import { articlesAdminApi, type ArticleDraft } from '@/features/articles-admin/ui/articlesAdminClient';

const RichTextEditor = dynamic(() => import('@/features/articles-admin/ui/RichTextEditor'), {
  ssr: false,
  loading: () => <div className="min-h-[520px] bg-white border border-stone-200" />,
});

const line = 'w-full border-0 border-b border-stone-300 focus:border-rose-600 focus:ring-0 outline-none text-sm py-2 px-0 bg-transparent';
const lab = 'block text-[10px] font-semibold tracking-[0.18em] uppercase text-charcoal-400 mb-1';
const monthYear = () => new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

const blank = (): ArticleDraft => ({
  title: '', excerpt: '', content: '', contentFormat: 'html', imageUrl: '', category: 'Conseils', readTime: '1 min',
  date: monthYear(), published_at: new Date().toISOString(), author: '', authorRole: '', authorPhoto: '', featured: false,
  tags: [], gallery: [], quote: '', quoteAuthor: '', vendorsCredit: [], status: 'draft',
});

const Panel = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="bg-white shadow-sm">
    <h3 className="px-5 pt-4 pb-2 text-[10px] font-semibold tracking-[0.22em] uppercase text-charcoal-500">{title}</h3>
    <div className="px-5 pb-5 space-y-4">{children}</div>
  </section>
);

function SingleImage({ url, onChange, folder, label }: { url: string; onChange: (u: string) => void; folder: string; label: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try { onChange(await uploadFile(f, folder)); } catch (e) { toast.error(e instanceof Error ? e.message : 'Envoi impossible'); }
    finally { setBusy(false); if (ref.current) ref.current.value = ''; }
  };
  return (
    <div>
      <span className={lab}>{label}</span>
      {url && <img src={url} alt="" className="w-full aspect-[16/9] object-cover bg-stone-100 mb-2" />}
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      <div className="flex items-center gap-4 text-[13px]">
        <button type="button" onClick={() => ref.current?.click()} disabled={busy} className="text-rose-600 hover:text-rose-800 flex items-center gap-2">
          {busy && <ChampagneSpinner className="w-3 h-3" />}{url ? 'Remplacer' : 'Importer une image'}
        </button>
        {url && <button type="button" onClick={() => onChange('')} className="text-charcoal-400 hover:text-rose-700">Retirer</button>}
      </div>
    </div>
  );
}

export default function AdminArticleEditorPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const isNew = id === 'nouveau';
  const [form, setForm] = useState<ArticleDraft | null>(isNew ? blank() : null);
  const [initial, setInitial] = useState(isNew ? JSON.stringify(blank()) : '');
  const [editorKey, setEditorKey] = useState(0);
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [tag, setTag] = useState('');

  useEffect(() => {
    if (isNew) return;
    articlesAdminApi.get(id)
      .then(({ ...a }) => {
        const { id: _i, created_at: _c, updated_at: _u, ...draft } = a as typeof a & { created_at: string; updated_at: string };
        setForm(draft); setInitial(JSON.stringify(draft)); setEditorKey((k) => k + 1);
      })
      .catch((e) => setError(e.message));
  }, [id, isNew]);

  const dirty = useMemo(() => !!form && JSON.stringify(form) !== initial, [form, initial]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  if (error) return <p className="py-20 text-center font-serif italic text-charcoal-500">{error}</p>;
  if (!form) return <div className="py-24 flex justify-center"><ChampagneSpinner className="w-5 h-5 text-rose-400" /></div>;

  const set = (p: Partial<ArticleDraft>) => setForm((f) => (f ? { ...f, ...p } : f));
  const addTag = () => { const t = tag.trim(); if (t) { set({ tags: [...new Set([...form.tags, t])] }); setTag(''); } };

  const save = async (status: 'draft' | 'published') => {
    setSaving(true);
    try {
      const payload = { ...form, status };
      if (isNew) {
        const r = await articlesAdminApi.create(payload);
        toast.success(status === 'published' ? 'Article publié' : 'Brouillon enregistré');
        router.replace(`/gestion-627394ec/articles/${r.id}`);
      } else {
        await articlesAdminApi.update(id, payload);
        set({ status });
        setInitial(JSON.stringify({ ...form, status }));
        toast.success(status === 'published' ? 'Article publié' : 'Brouillon enregistré');
      }
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Enregistrement impossible'); }
    finally { setSaving(false); }
  };

  const ready = form.title.trim() && form.excerpt.trim() && form.author.trim() && form.content.trim();

  return (
    <div className="max-w-6xl pb-24">
      <div className="flex items-center justify-between gap-4 flex-wrap mb-6">
        <div>
          <Link href="/gestion-627394ec/articles" className="text-xs text-charcoal-400 hover:text-rose-600">Retour aux articles</Link>
          <h1 className="font-serif text-charcoal-900 text-3xl mt-1" style={{ fontWeight: 400 }}>{isNew ? 'Nouvel article' : 'Modifier l’article'}</h1>
          <p className="text-xs text-charcoal-400 mt-1">
            {form.status === 'published' ? 'Publié' : 'Brouillon'} · {readTimeFromContent(form.content, 'html')} de lecture{dirty ? ' · modifications non enregistrées' : ''}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <button onClick={() => setPreview((p) => !p)} className={btnOutline}>{preview ? 'Revenir à l’édition' : 'Aperçu'}</button>
          <button onClick={() => save('draft')} disabled={saving || !form.title.trim()} className={btnOutline}>
            Enregistrer en brouillon
          </button>
          <button onClick={() => save('published')} disabled={saving || !ready}
            className={btnPrimary}>
            {saving && <ChampagneSpinner className="w-4 h-4" />}{form.status === 'published' && !isNew ? 'Mettre à jour' : 'Publier'}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_300px] gap-6 items-start">
        <div className="space-y-5 min-w-0">
          {preview ? (
            <article className="bg-white shadow-sm px-8 py-10">
              <span className="px-4 py-1.5 bg-champagne-100 text-champagne-800 text-xs font-semibold rounded-full">{form.category}</span>
              <h2 className="font-display text-display-sm text-charcoal-900 mt-5 mb-4">{form.title || 'Titre de l’article'}</h2>
              <p className="text-heading-sm text-charcoal-700 mb-6 leading-relaxed">{form.excerpt}</p>
              {form.imageUrl && <img src={form.imageUrl} alt="" className="w-full aspect-[16/9] object-cover rounded-2xl mb-8" />}
              <div className="article-body" dangerouslySetInnerHTML={{ __html: form.content }} />
            </article>
          ) : (
            <>
              <input value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="Titre de l’article" aria-label="Titre"
                className="w-full bg-transparent border-0 border-b border-stone-300 focus:border-rose-600 focus:ring-0 outline-none font-serif text-3xl text-charcoal-900 py-2 px-0" />
              <textarea value={form.excerpt} onChange={(e) => set({ excerpt: e.target.value })} rows={2} aria-label="Extrait"
                placeholder="Extrait : le résumé affiché sur la liste et dans Google"
                className="w-full bg-transparent border-0 border-b border-stone-300 focus:border-rose-600 focus:ring-0 outline-none text-base text-charcoal-700 py-2 px-0 resize-none" />
              <RichTextEditor key={editorKey} value={form.content} onChange={(content) => set({ content })} />
            </>
          )}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-4">
          <Panel title="Publication">
            <label className="block"><span className={lab}>Catégorie</span>
              <select value={form.category} onChange={(e) => set({ category: e.target.value })} className={line}>
                {ARTICLE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label className="block"><span className={lab}>Date affichée</span>
              <input value={form.date} onChange={(e) => set({ date: e.target.value })} placeholder="ex. Décembre 2026" className={line} />
            </label>
            <label className="flex items-center gap-2 text-sm text-charcoal-700">
              <input type="checkbox" checked={form.featured} onChange={(e) => set({ featured: e.target.checked })} className="rounded-sm border-stone-300 text-rose-600 focus:ring-0" />
              Article à la une
            </label>
            {form.featured && form.status !== 'published' && <p className="text-xs text-charcoal-400">La mise à la une ne s’applique qu’une fois l’article publié.</p>}
          </Panel>

          <Panel title="Image principale">
            <SingleImage url={form.imageUrl} onChange={(imageUrl) => set({ imageUrl })} folder="articles" label="Visuel de couverture" />
          </Panel>

          <Panel title="Auteur">
            <label className="block"><span className={lab}>Nom</span><input value={form.author} onChange={(e) => set({ author: e.target.value })} className={line} /></label>
            <label className="block"><span className={lab}>Fonction</span><input value={form.authorRole} onChange={(e) => set({ authorRole: e.target.value })} placeholder="ex. Rédactrice en chef" className={line} /></label>
            <SingleImage url={form.authorPhoto} onChange={(authorPhoto) => set({ authorPhoto })} folder="articles/authors" label="Photo" />
          </Panel>

          <Panel title="Étiquettes">
            <div className="flex flex-wrap gap-2">
              {form.tags.map((t) => (
                <span key={t} className="inline-flex items-center gap-2 bg-stone-100 text-charcoal-700 text-xs px-2.5 py-1">
                  {t}<button type="button" onClick={() => set({ tags: form.tags.filter((x) => x !== t) })} className="text-charcoal-400 hover:text-rose-700" aria-label={`Retirer ${t}`}>×</button>
                </span>
              ))}
            </div>
            <div className="flex items-end gap-3">
              <input value={tag} onChange={(e) => setTag(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }} placeholder="Nouvelle étiquette" className={line} />
              <button type="button" onClick={addTag} disabled={!tag.trim()} className="text-[13px] text-rose-600 disabled:text-charcoal-300 pb-2">Ajouter</button>
            </div>
          </Panel>

          <Panel title="Galerie de fin d’article">
            <MediaList kind="image" urls={form.gallery} onChange={(gallery) => set({ gallery })} folder="articles/gallery" />
          </Panel>

          <Panel title="Prestataires cités">
            {form.vendorsCredit?.map((v, i) => (
              <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-3 items-end">
                <input value={v.role} onChange={(e) => set({ vendorsCredit: form.vendorsCredit!.map((x, j) => (j === i ? { ...x, role: e.target.value } : x)) })} placeholder="Rôle" className={line} aria-label="Rôle" />
                <input value={v.name} onChange={(e) => set({ vendorsCredit: form.vendorsCredit!.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} placeholder="Nom" className={line} aria-label="Nom" />
                <button type="button" onClick={() => set({ vendorsCredit: form.vendorsCredit!.filter((_, j) => j !== i) })} className="text-[11px] text-rose-700 pb-2">Retirer</button>
              </div>
            ))}
            <button type="button" onClick={() => set({ vendorsCredit: [...(form.vendorsCredit || []), { role: '', name: '' }] })} className="text-[13px] text-rose-600 hover:text-rose-800">+ Ajouter un prestataire</button>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
