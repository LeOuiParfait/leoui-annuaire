'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import ChampagneSpinner from '@/components/loaders/ChampagneSpinner';
import { CATEGORY_LABELS } from '@/features/support/domain/support-rules';
import { TICKET_CATEGORIES, type PublicTicket, type SupportMessage, type TicketStatus } from '@/features/support/domain/types';
import { adminSupportApi } from '@/features/support/ui/supportClient';

const ROLE_LABELS = { client: 'Couple', vendor: 'Prestataire', visitor: 'Visiteur' } as const;
const TEAM_LABELS: Record<string, string> = { support: 'Support', commercial: 'Commercial' };

const TABS: { id: TicketStatus | 'all'; label: string; help: string }[] = [
  { id: 'open', label: 'À traiter', help: 'Le demandeur attend une réponse de votre part' },
  { id: 'pending', label: 'Réponse envoyée', help: 'Vous avez répondu, on attend le demandeur' },
  { id: 'resolved', label: 'Résolues', help: 'Demandes terminées' },
  { id: 'all', label: 'Toutes', help: 'Toutes les demandes' },
];

const QUICK_REPLIES = [
  { label: 'Accusé de réception', text: 'Bonjour,\n\nMerci pour votre message, nous l’avons bien reçu. Nous revenons vers vous très vite avec une réponse complète.\n\nL’équipe LeOui.net' },
  { label: 'Demande de précisions', text: 'Bonjour,\n\nPour vous aider au mieux, pourriez-vous nous préciser votre demande (page concernée, ce que vous attendiez, ce qui s’est passé) ?\n\nMerci d’avance,\nL’équipe LeOui.net' },
  { label: 'Clôture', text: 'Bonjour,\n\nNous espérons que cette réponse vous a aidé. Sans retour de votre part, nous clôturons cette demande. N’hésitez pas à nous réécrire à tout moment.\n\nL’équipe LeOui.net' },
];

const field = 'w-full border border-stone-300 focus:border-rose-600 focus:ring-0 outline-none text-sm px-3 py-2 bg-white';
const label = 'block text-xs text-charcoal-500 mb-1';

const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'à l’instant';
  if (m < 60) return `il y a ${m} min`;
  if (m < 1440) return `il y a ${Math.round(m / 60)} h`;
  if (m < 2880) return 'hier';
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
};
const full = (iso: string) => new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

export default function AdminSupportPage() {
  const [tickets, setTickets] = useState<PublicTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TicketStatus | 'all'>('open');
  const [category, setCategory] = useState('');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setTickets((await adminSupportApi.list()).sort((a, b) => b.updated_at.localeCompare(a.updated_at))); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Chargement impossible'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load]);

  const counts = useMemo(() => ({
    open: tickets.filter((t) => t.status === 'open').length,
    pending: tickets.filter((t) => t.status === 'pending').length,
    resolved: tickets.filter((t) => t.status === 'resolved').length,
    all: tickets.length,
  }), [tickets]);

  const rows = useMemo(() => tickets.filter((t) => {
    const s = q.trim().toLowerCase();
    return (tab === 'all' || t.status === tab)
      && (!category || t.category === category)
      && (!s || t.subject.toLowerCase().includes(s) || t.requester_name.toLowerCase().includes(s) || t.requester_email.toLowerCase().includes(s));
  }), [tickets, tab, category, q]);

  return (
    <div>
      <div className="mb-5">
        <h1 className="font-serif text-charcoal-900 text-3xl" style={{ fontWeight: 400 }}>Support</h1>
        <p className="text-sm text-charcoal-500 mt-1">Les messages envoyés par les couples, les prestataires et les visiteurs. Répondez ici : le demandeur reçoit votre réponse par e-mail.</p>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-stone-200 mb-5" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} title={t.help} onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm -mb-px border-b-2 transition-colors ${tab === t.id ? 'border-rose-600 text-charcoal-900 font-medium' : 'border-transparent text-charcoal-500 hover:text-charcoal-800'}`}>
            {t.label}
            <span className={`ml-2 text-xs px-1.5 py-0.5 ${t.id === 'open' && counts.open > 0 ? 'bg-rose-600 text-white' : 'bg-stone-100 text-charcoal-500'}`}>{counts[t.id]}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[400px_1fr] gap-6 items-start">
        <section className={`bg-white border border-stone-200 ${selected ? 'hidden xl:block' : ''}`} aria-label="Liste des demandes">
          <div className="flex gap-3 p-3 border-b border-stone-200">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher (sujet, nom, e-mail)" aria-label="Rechercher" className={`${field} flex-1`} />
            <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Type de demande" className={`${field} w-auto`}>
              <option value="">Tous les types</option>
              {TICKET_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
            </select>
          </div>

          {loading ? (
            <div className="p-12 flex justify-center"><ChampagneSpinner className="w-5 h-5 text-rose-400" /></div>
          ) : rows.length === 0 ? (
            <p className="p-12 text-center text-sm text-charcoal-400">
              {tab === 'open' ? 'Rien à traiter pour le moment.' : 'Aucune demande dans cette liste.'}
            </p>
          ) : (
            <ul className="divide-y divide-stone-100 max-h-[72vh] overflow-y-auto">
              {rows.map((t) => {
                const unread = t.unread_staff > 0;
                return (
                  <li key={t.id}>
                    <button onClick={() => setSelected(t.id)} className={`w-full text-left px-4 py-3.5 transition-colors border-l-2 ${selected === t.id ? 'bg-rose-50/60 border-rose-600' : 'border-transparent hover:bg-stone-50'}`}>
                      <div className="flex items-baseline justify-between gap-3">
                        <p className={`text-sm truncate ${unread ? 'font-semibold text-charcoal-900' : 'text-charcoal-800'}`}>{t.requester_name || 'Visiteur'}</p>
                        <span className="text-xs text-charcoal-400 whitespace-nowrap">{ago(t.updated_at)}</span>
                      </div>
                      <p className={`text-sm truncate mt-0.5 ${unread ? 'font-medium text-charcoal-900' : 'text-charcoal-700'}`}>{t.subject}</p>
                      <p className="text-xs text-charcoal-400 truncate mt-0.5">{t.last_message_preview}</p>
                      <div className="flex items-center gap-2 mt-2 text-[11px]">
                        <span className="bg-stone-100 text-charcoal-600 px-2 py-0.5">{ROLE_LABELS[t.requester_role]}</span>
                        <span className="bg-stone-100 text-charcoal-600 px-2 py-0.5">{CATEGORY_LABELS[t.category]}</span>
                        {unread && <span className="ml-auto bg-rose-600 text-white px-2 py-0.5">{t.unread_staff} nouveau{t.unread_staff > 1 ? 'x' : ''}</span>}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className={`bg-white border border-stone-200 min-h-[420px] ${selected ? '' : 'hidden xl:block'}`} aria-label="Conversation">
          {selected ? (
            <Thread key={selected} id={selected} onBack={() => setSelected(null)} onChange={load} />
          ) : (
            <div className="h-[420px] flex items-center justify-center text-center p-10">
              <p className="text-charcoal-400 max-w-xs">Choisissez une demande dans la liste pour lire la conversation et y répondre.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Thread({ id, onBack, onChange }: { id: string; onBack: () => void; onChange: () => void }) {
  const [ticket, setTicket] = useState<PublicTicket | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const r = await adminSupportApi.thread(id);
      setTicket(r.ticket);
      setMessages(r.messages);
    } catch { /* silencieux */ }
  }, [id]);

  useEffect(() => {
    load().then(onChange);
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages.length]);

  const patch = async (p: Parameters<typeof adminSupportApi.patch>[1], ok = 'Demande mise à jour') => {
    try { await adminSupportApi.patch(id, p); toast.success(ok); await load(); onChange(); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Mise à jour impossible'); }
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try { await adminSupportApi.reply(id, text); setText(''); await load(); onChange(); toast.success('Réponse envoyée par e-mail'); }
    catch (err) { toast.error(err instanceof Error ? err.message : 'Envoi impossible'); }
    finally { setBusy(false); }
  };

  if (!ticket) return <div className="p-12 flex justify-center"><ChampagneSpinner className="w-5 h-5 text-rose-400" /></div>;
  const resolved = ticket.status === 'resolved';

  return (
    <div className="flex flex-col h-[78vh] min-h-[480px]">
      <header className="px-5 py-4 border-b border-stone-200 flex-shrink-0">
        <button onClick={onBack} className="xl:hidden text-xs text-charcoal-500 hover:text-rose-600 mb-2">Retour à la liste</button>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <h2 className="font-serif text-charcoal-900 text-2xl leading-tight" style={{ fontWeight: 400 }}>{ticket.subject}</h2>
            <p className="text-sm text-charcoal-600 mt-1.5">
              {ticket.requester_name || 'Visiteur'} <span className="text-charcoal-400">({ROLE_LABELS[ticket.requester_role]})</span>
              {ticket.requester_email && <> · <a href={`mailto:${ticket.requester_email}`} className="text-rose-600 hover:text-rose-800">{ticket.requester_email}</a></>}
            </p>
            <p className="text-xs text-charcoal-400 mt-1">
              Demande ouverte le {full(ticket.created_at)}
              {ticket.requester_role === 'vendor' && ticket.requester_id && (
                <> · <Link href={`/gestion-627394ec/prestataires/${ticket.requester_id}`} className="text-rose-600 hover:text-rose-800">Voir la fiche du prestataire</Link></>
              )}
            </p>
          </div>
          <button onClick={() => patch({ status: resolved ? 'open' : 'resolved' }, resolved ? 'Demande rouverte' : 'Demande marquée comme résolue')}
            className={`h-9 px-4 text-[13px] font-medium border transition-colors whitespace-nowrap ${resolved ? 'border-stone-300 text-charcoal-700 hover:bg-stone-50' : 'border-emerald-600 text-emerald-700 hover:bg-emerald-50'}`}>
            {resolved ? 'Rouvrir la demande' : 'Marquer comme résolue'}
          </button>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-3 mt-4">
          <label className="block"><span className={label}>Type de demande</span>
            <select value={ticket.category} onChange={(e) => patch({ category: e.target.value })} className={`${field} w-auto`}>
              {TICKET_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
            </select>
          </label>
          <label className="block"><span className={label}>Équipe en charge</span>
            <select value={ticket.assigned_team ?? ''} onChange={(e) => patch({ assigned_team: e.target.value || null })} className={`${field} w-auto`}>
              <option value="">Non assignée</option>
              {Object.entries(TEAM_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </label>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4 bg-stone-50">
        {messages.map((m) => {
          const staff = m.author === 'staff';
          return (
            <div key={m.id} className={`flex ${staff ? 'justify-end' : 'justify-start'}`}>
              <div className="max-w-[85%]">
                <p className={`text-xs text-charcoal-500 mb-1 ${staff ? 'text-right' : ''}`}>{staff ? `${m.author_name} (équipe)` : m.author_name} · {full(m.created_at)}</p>
                <div className={`px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words ${staff ? 'bg-charcoal-900 text-white' : 'bg-white border border-stone-200 text-charcoal-800'}`}>{m.body}</div>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <form onSubmit={send} className="p-4 border-t border-stone-200 flex-shrink-0 space-y-3 bg-white">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <span className="text-xs text-charcoal-500">Votre réponse sera envoyée par e-mail à {ticket.requester_email || 'ce visiteur'}.</span>
          <select value="" onChange={(e) => { const r = QUICK_REPLIES[Number(e.target.value)]; if (r) setText((t) => (t ? `${t}\n\n${r.text}` : r.text)); }}
            aria-label="Insérer une réponse type" className={`${field} w-auto text-xs py-1.5`}>
            <option value="">Insérer une réponse type</option>
            {QUICK_REPLIES.map((r, i) => <option key={r.label} value={i}>{r.label}</option>)}
          </select>
        </div>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder="Écrivez votre réponse" aria-label="Votre réponse" className={`${field} resize-y`} />
        <div className="flex justify-end">
          <button disabled={busy || !text.trim()} className="h-10 px-6 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-[13px] font-medium rounded-sm flex items-center gap-2 transition-colors">
            {busy && <ChampagneSpinner className="w-4 h-4" />} Envoyer la réponse
          </button>
        </div>
      </form>
    </div>
  );
}
