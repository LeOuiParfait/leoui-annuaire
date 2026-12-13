'use client';

import React, { useState } from 'react';
import CityAutocompleteInput from '@/components/CityAutocompleteInput';
import ChampagneSpinner from '@/components/loaders/ChampagneSpinner';
import MediaList from '@/components/admin/MediaList';
import VideoPlayer from '@/components/admin/VideoPlayer';
import { btnOutline, btnPrimary, small } from '@/components/admin/buttons';
import { LEGACY_CATEGORY_MAP, VENDOR_CATEGORY_GROUPS } from '@/lib/vendor-categories';
import type { Faq, Package, Reportage, TeamMember, VendorProfile } from '../domain/vendor-profile';

export type ProfileDraft = Omit<VendorProfile, 'status'>;
type Keys = (keyof ProfileDraft)[];
type Local = Partial<ProfileDraft>;

const input = 'w-full border-0 border-b border-stone-300 focus:border-rose-600 focus:ring-0 outline-none text-sm py-2 px-0 bg-transparent';
const area = 'w-full border border-stone-300 focus:border-rose-600 focus:ring-0 outline-none text-sm p-3 mt-1';
const lab = 'block text-[10px] font-semibold tracking-[0.18em] uppercase text-charcoal-400 mb-1';

const Field = ({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) => (
  <label className={`block ${wide ? 'sm:col-span-2' : ''}`}><span className={lab}>{label}</span>{children}</label>
);

const Info = ({ label, value, wide }: { label: string; value?: React.ReactNode; wide?: boolean }) => (
  <div className={wide ? 'sm:col-span-2' : ''}>
    <dt className={lab}>{label}</dt>
    <dd className="text-sm text-charcoal-900 break-words">{value || <span className="text-charcoal-300">Non renseigné</span>}</dd>
  </div>
);

const Empty = ({ children }: { children: React.ReactNode }) => <p className="text-sm text-charcoal-400">{children}</p>;

const Pencil = () => (
  <svg viewBox="0 0 20 20" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M13.5 3.5l3 3L7 16H4v-3l9.5-9.5z" /><path d="M12 5l3 3" />
  </svg>
);

/** Carte en lecture seule ; le crayon ouvre l'édition de cette carte uniquement. */
function Card({ title, hint, keys, data, onSave, view, edit }: {
  title: string; hint?: string; keys: Keys; data: ProfileDraft;
  onSave: (patch: Local) => Promise<void>;
  view: (d: ProfileDraft) => React.ReactNode;
  edit: (l: ProfileDraft, set: (p: Local) => void) => React.ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const [local, setLocal] = useState<ProfileDraft>(data);
  const [saving, setSaving] = useState(false);

  const open = () => { setLocal(JSON.parse(JSON.stringify(data))); setEditing(true); };
  const save = async () => {
    setSaving(true);
    try {
      const patch = Object.fromEntries(keys.map((k) => [k, local[k]])) as Local;
      await onSave(patch);
      setEditing(false);
    } catch { /* le message d'erreur est affiché par le parent */ }
    finally { setSaving(false); }
  };

  return (
    <section className={`bg-white shadow-sm border-l-2 ${editing ? 'border-rose-600' : 'border-transparent'}`}>
      <div className="px-6 pt-5 pb-3 border-b border-stone-100 flex items-start justify-between gap-4">
        <div>
          <h3 className="font-serif text-charcoal-900 text-lg" style={{ fontWeight: 400 }}>{title}</h3>
          {hint && <p className="text-xs text-charcoal-400 mt-0.5">{hint}</p>}
        </div>
        {!editing && (
          <button type="button" onClick={open} title={`Modifier : ${title}`} aria-label={`Modifier : ${title}`}
            className="flex-shrink-0 w-9 h-9 flex items-center justify-center rounded-sm border border-stone-300 text-charcoal-600 bg-white hover:border-rose-500 hover:text-rose-700 hover:bg-rose-50/50 transition-colors">
            <Pencil />
          </button>
        )}
      </div>
      <div className="px-6 py-5">
        {editing ? (
          <>
            {edit(local, (p) => setLocal((l) => ({ ...l, ...p })))}
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-stone-100">
              <button type="button" onClick={() => setEditing(false)} disabled={saving} className={btnOutline}>Annuler</button>
              <button type="button" onClick={save} disabled={saving} className={btnPrimary}>
                {saving && <ChampagneSpinner className="w-4 h-4" />} Enregistrer
              </button>
            </div>
          </>
        ) : view(data)}
      </div>
    </section>
  );
}

function Repeater<T>({ items, onChange, blank, addLabel, render }: {
  items: T[]; onChange: (i: T[]) => void; blank: T; addLabel: string;
  render: (item: T, set: (patch: Partial<T>) => void) => React.ReactNode;
}) {
  return (
    <div className="space-y-5">
      {items.map((it, i) => (
        <div key={i} className="border border-stone-200 p-4 relative">
          <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} className="absolute top-3 right-4 text-xs text-rose-700 hover:text-rose-900">Supprimer</button>
          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-4 pr-20">{render(it, (p) => onChange(items.map((x, j) => (j === i ? { ...x, ...p } : x))))}</div>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...items, blank])} className={`${btnOutline} ${small}`}>+ {addLabel}</button>
    </div>
  );
}

export function VendorProfileForm({ draft, onSave }: { draft: ProfileDraft; onSave: (patch: Local) => Promise<void> }) {
  const [tag, setTag] = useState('');
  const known = (c: string) => VENDOR_CATEGORY_GROUPS.some((g) => (g.items as readonly string[]).includes(c));
  const txt = (l: ProfileDraft, set: (p: Local) => void, k: keyof ProfileDraft, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input value={String(l[k] ?? '')} onChange={(e) => set({ [k]: e.target.value } as Local)} className={input} {...props} />
  );
  const link = (u: string) => (u ? <a href={/^https?:/i.test(u) ? u : `https://${u.replace(/^@/, 'instagram.com/')}`} target="_blank" rel="noreferrer" className="text-rose-600 hover:text-rose-800 underline underline-offset-2">{u}</a> : null);

  return (
    <div className="space-y-6">
      <Card title="Identité" keys={['name', 'tagline', 'category', 'location', 'email', 'phone', 'startingPrice', 'responseTime', 'experience', 'weddingsCompleted']} data={draft} onSave={onSave}
        view={(d) => (
          <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-5">
            <Info label="Nom de l’entreprise" value={d.name} />
            <Info label="Accroche" value={d.tagline} />
            <Info label="Catégorie" value={d.category} />
            <Info label="Localisation" value={d.location} />
            <Info label="E-mail de contact" value={d.email} />
            <Info label="Téléphone" value={d.phone} />
            <Info label="Prix de départ" value={d.startingPrice} />
            <Info label="Délai de réponse" value={d.responseTime} />
            <Info label="Expérience" value={d.experience} />
            <Info label="Mariages réalisés" value={d.weddingsCompleted} />
          </dl>
        )}
        edit={(l, set) => (
          <div className="grid sm:grid-cols-2 gap-x-8 gap-y-5">
            <Field label="Nom de l’entreprise">{txt(l, set, 'name')}</Field>
            <Field label="Accroche">{txt(l, set, 'tagline')}</Field>
            <Field label="Catégorie">
              <select value={l.category} onChange={(e) => set({ category: e.target.value })} className={input}>
                {!l.category && <option value="">Choisir</option>}
                {l.category && !known(l.category) && <option value={l.category}>{l.category} (ancien nom{LEGACY_CATEGORY_MAP[l.category] ? ', à mettre à jour' : ''})</option>}
                {VENDOR_CATEGORY_GROUPS.map((g) => (
                  <optgroup key={g.label} label={g.label}>{g.items.map((c) => <option key={c} value={c}>{c}</option>)}</optgroup>
                ))}
              </select>
            </Field>
            <Field label="Localisation (ville, région)">
              <CityAutocompleteInput value={l.location} onChange={(v) => set({ location: v })} placeholder="Ex : Paris, Île-de-France" showPostalCode={false} icon={false} inputClassName={input} />
            </Field>
            <Field label="E-mail de contact">{txt(l, set, 'email', { type: 'email' })}</Field>
            <Field label="Téléphone">{txt(l, set, 'phone', { type: 'tel' })}</Field>
            <Field label="Prix de départ">{txt(l, set, 'startingPrice', { placeholder: 'ex. 1 200 €' })}</Field>
            <Field label="Délai de réponse">{txt(l, set, 'responseTime', { placeholder: 'ex. 24h' })}</Field>
            <Field label="Expérience">{txt(l, set, 'experience', { placeholder: 'ex. 10 ans' })}</Field>
            <Field label="Mariages réalisés">
              <input type="number" min={0} value={l.weddingsCompleted} onChange={(e) => set({ weddingsCompleted: Number(e.target.value) || 0 })} className={input} />
            </Field>
          </div>
        )} />

      <Card title="Description" keys={['description']} data={draft} onSave={onSave}
        view={(d) => (d.description ? <p className="text-sm text-charcoal-700 leading-relaxed whitespace-pre-wrap">{d.description}</p> : <Empty>Aucune description.</Empty>)}
        edit={(l, set) => <textarea value={l.description} onChange={(e) => set({ description: e.target.value })} rows={8} className={area} />} />

      <Card title="Liens" keys={['website', 'instagram', 'linkedin']} data={draft} onSave={onSave}
        view={(d) => (
          <dl className="grid sm:grid-cols-3 gap-x-8 gap-y-5">
            <Info label="Site web" value={link(d.website)} />
            <Info label="Instagram" value={link(d.instagram)} />
            <Info label="LinkedIn" value={link(d.linkedin)} />
          </dl>
        )}
        edit={(l, set) => (
          <div className="grid sm:grid-cols-3 gap-x-8 gap-y-5">
            <Field label="Site web">{txt(l, set, 'website', { placeholder: 'https://' })}</Field>
            <Field label="Instagram">{txt(l, set, 'instagram', { placeholder: '@compte' })}</Field>
            <Field label="LinkedIn">{txt(l, set, 'linkedin', { placeholder: 'https://' })}</Field>
          </div>
        )} />

      <Card title="Étiquettes" keys={['tags']} data={draft} onSave={onSave}
        view={(d) => (d.tags.length ? <div className="flex flex-wrap gap-2">{d.tags.map((t) => <span key={t} className="bg-stone-100 text-charcoal-700 text-xs px-2.5 py-1">{t}</span>)}</div> : <Empty>Aucune étiquette.</Empty>)}
        edit={(l, set) => {
          const add = () => { const t = tag.trim(); if (t) { set({ tags: [...new Set([...l.tags, t])] }); setTag(''); } };
          return (
            <>
              <div className="flex flex-wrap gap-2 mb-4">
                {l.tags.map((t) => (
                  <span key={t} className="inline-flex items-center gap-2 bg-stone-100 text-charcoal-700 text-xs px-2.5 py-1">
                    {t}<button type="button" onClick={() => set({ tags: l.tags.filter((x) => x !== t) })} className="text-charcoal-400 hover:text-rose-700" aria-label={`Retirer ${t}`}>×</button>
                  </span>
                ))}
              </div>
              <div className="flex items-end gap-4">
                <input value={tag} onChange={(e) => setTag(e.target.value)} placeholder="Nouvelle étiquette" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} className={`${input} max-w-xs`} />
                <button type="button" disabled={!tag.trim()} onClick={add} className={`${btnOutline} ${small}`}>Ajouter</button>
              </div>
            </>
          );
        }} />

      <Card title="Photos" hint="La première photo sert de couverture." keys={['images']} data={draft} onSave={onSave}
        view={(d) => (d.images.length ? (
          <ul className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            {d.images.map((u, i) => (
              <li key={u + i} className="relative"><img src={u} alt="" className="w-full aspect-square object-cover bg-stone-100" />
                {i === 0 && <span className="absolute bottom-1 left-1 bg-charcoal-900/80 text-white text-[10px] px-1.5 py-0.5">Couverture</span>}</li>
            ))}
          </ul>
        ) : <Empty>Aucune photo.</Empty>)}
        edit={(l, set) => <MediaList kind="image" urls={l.images} onChange={(images) => set({ images })} folder="vendors/photos" />} />

      <Card title="Vidéos" keys={['videos']} data={draft} onSave={onSave}
        view={(d) => (d.videos.length ? <div className="grid sm:grid-cols-2 gap-5">{d.videos.map((u, i) => <VideoPlayer key={u + i} url={u} />)}</div> : <Empty>Aucune vidéo.</Empty>)}
        edit={(l, set) => <MediaList kind="video" urls={l.videos} onChange={(videos) => set({ videos })} folder="vendors/videos" />} />

      <Card title="Formules et tarifs" keys={['packages']} data={draft} onSave={onSave}
        view={(d) => (d.packages.length ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {d.packages.map((p, i) => (
              <div key={i} className={`border p-4 ${p.popular ? 'border-rose-400 bg-rose-50/30' : 'border-stone-200'}`}>
                {p.popular && <p className="text-[10px] font-semibold tracking-[0.18em] uppercase text-rose-600 mb-1">Mise en avant</p>}
                <p className="font-serif text-lg text-charcoal-900">{p.name}</p>
                <p className="text-sm text-charcoal-700 mb-2">{p.price}</p>
                <ul className="text-xs text-charcoal-600 space-y-1 list-disc pl-4">{p.items.map((it, j) => <li key={j}>{it}</li>)}</ul>
              </div>
            ))}
          </div>
        ) : <Empty>Aucune formule.</Empty>)}
        edit={(l, set) => (
          <Repeater<Package> items={l.packages} onChange={(packages) => set({ packages })} addLabel="Ajouter une formule" blank={{ name: '', price: '', items: [], popular: false }}
            render={(p, s) => (<>
              <Field label="Nom"><input value={p.name} onChange={(e) => s({ name: e.target.value })} className={input} /></Field>
              <Field label="Prix"><input value={p.price} onChange={(e) => s({ price: e.target.value })} className={input} /></Field>
              <Field label="Prestations (une par ligne)" wide><textarea value={p.items.join('\n')} onChange={(e) => s({ items: e.target.value.split('\n') })} rows={4} className={area} /></Field>
              <label className="flex items-center gap-2 text-sm text-charcoal-700"><input type="checkbox" checked={p.popular} onChange={(e) => s({ popular: e.target.checked })} className="rounded-sm border-stone-300 text-rose-600 focus:ring-0" />Formule mise en avant</label>
            </>)} />
        )} />

      <Card title="Questions fréquentes" keys={['faqs']} data={draft} onSave={onSave}
        view={(d) => (d.faqs.length ? <dl className="space-y-4">{d.faqs.map((f, i) => <div key={i}><dt className="text-sm font-medium text-charcoal-900">{f.q}</dt><dd className="text-sm text-charcoal-600 mt-0.5 whitespace-pre-wrap">{f.a}</dd></div>)}</dl> : <Empty>Aucune question.</Empty>)}
        edit={(l, set) => (
          <Repeater<Faq> items={l.faqs} onChange={(faqs) => set({ faqs })} addLabel="Ajouter une question" blank={{ q: '', a: '' }}
            render={(f, s) => (<>
              <Field label="Question" wide><input value={f.q} onChange={(e) => s({ q: e.target.value })} className={input} /></Field>
              <Field label="Réponse" wide><textarea value={f.a} onChange={(e) => s({ a: e.target.value })} rows={3} className={area} /></Field>
            </>)} />
        )} />

      <Card title="Équipe" keys={['team']} data={draft} onSave={onSave}
        view={(d) => (d.team.length ? (
          <ul className="grid sm:grid-cols-2 gap-4">
            {d.team.map((m, i) => (
              <li key={i} className="flex gap-4 border border-stone-200 p-4">
                <div className="w-14 h-14 bg-stone-100 flex-shrink-0 overflow-hidden">{m.photo && <img src={m.photo} alt="" className="w-full h-full object-cover" />}</div>
                <div className="min-w-0"><p className="text-sm font-medium text-charcoal-900">{m.name}</p><p className="text-xs text-rose-600">{m.role}</p>{m.bio && <p className="text-xs text-charcoal-600 mt-1">{m.bio}</p>}</div>
              </li>
            ))}
          </ul>
        ) : <Empty>Aucun membre.</Empty>)}
        edit={(l, set) => (
          <Repeater<TeamMember> items={l.team} onChange={(team) => set({ team })} addLabel="Ajouter un membre" blank={{ name: '', role: '', bio: '', photo: '' }}
            render={(m, s) => (<>
              <Field label="Nom"><input value={m.name} onChange={(e) => s({ name: e.target.value })} className={input} /></Field>
              <Field label="Rôle"><input value={m.role} onChange={(e) => s({ role: e.target.value })} className={input} /></Field>
              <Field label="Photo (adresse https://)" wide><input value={m.photo} onChange={(e) => s({ photo: e.target.value })} className={input} /></Field>
              <Field label="Présentation" wide><textarea value={m.bio} onChange={(e) => s({ bio: e.target.value })} rows={2} className={area} /></Field>
            </>)} />
        )} />

      <Card title="Reportages" keys={['reportages']} data={draft} onSave={onSave}
        view={(d) => (d.reportages.length ? (
          <div className="grid sm:grid-cols-2 gap-5">
            {d.reportages.map((r, i) => (
              <figure key={i}>
                {r.videoUrl ? <VideoPlayer url={r.videoUrl} /> : (r.images?.[0] || r.imageUrl) ? <img src={r.images?.[0] || r.imageUrl} alt="" className="w-full aspect-video object-cover bg-stone-100" /> : <div className="aspect-video bg-stone-100" />}
                <figcaption className="text-sm text-charcoal-800 mt-2">{r.title}{r.date && <span className="text-charcoal-400"> · {r.date}</span>}{(r.images?.length ?? 0) > 1 && <span className="text-charcoal-400"> · {r.images.length} photos</span>}</figcaption>
              </figure>
            ))}
          </div>
        ) : <Empty>Aucun reportage.</Empty>)}
        edit={(l, set) => (
          <Repeater<Reportage> items={l.reportages} onChange={(reportages) => set({ reportages })} addLabel="Ajouter un reportage" blank={{ title: '', coupleNames: '', location: '', date: '', images: [], imageUrl: '', videoUrl: '' }}
            render={(r, s) => (<>
              <Field label="Titre"><input value={r.title} onChange={(e) => s({ title: e.target.value })} className={input} /></Field>
              <Field label="Mariés"><input value={r.coupleNames} onChange={(e) => s({ coupleNames: e.target.value })} className={input} placeholder="Patricia & Ousman" /></Field>
              <Field label="Lieu"><input value={r.location} onChange={(e) => s({ location: e.target.value })} className={input} /></Field>
              <Field label="Date"><input value={r.date} onChange={(e) => s({ date: e.target.value })} className={input} /></Field>
              <Field label="Images (une adresse https:// par ligne)">
                <textarea value={(r.images || []).join('\n')} onChange={(e) => s({ images: e.target.value.split('\n').map((x) => x.trim()).filter(Boolean), imageUrl: e.target.value.split('\n').map((x) => x.trim()).filter(Boolean)[0] || '' })} className={input} rows={4} />
              </Field>
              <Field label="Vidéo (adresse https://)"><input value={r.videoUrl} onChange={(e) => s({ videoUrl: e.target.value })} className={input} /></Field>
            </>)} />
        )} />
    </div>
  );
}
