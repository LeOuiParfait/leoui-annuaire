'use client';

import BubbleSpinner from '@/components/loaders/BubbleSpinner';
import { useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

const SUBJECTS = ['Question générale', 'Problème technique', 'Partenariat', 'Presse'];

const fieldCls =
  'w-full px-4 py-3.5 rounded-lg bg-[#f6f1ed] border border-transparent text-[15px] text-[#1c1815] placeholder:text-[#a39287] focus:outline-none focus:bg-white focus:border-rose-600 focus:ring-4 focus:ring-rose-600/10 transition';
const labelCls = 'block text-sm font-medium text-[#1c1815] mb-1.5';

export default function ContactPage() {
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', subject: SUBJECTS[0], message: '' });
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.email || !form.message || !form.firstName) {
      toast.error('Veuillez remplir tous les champs obligatoires');
      return;
    }
    setSending(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `${form.firstName} ${form.lastName}`.trim(),
          email: form.email,
          subject: form.subject,
          message: form.message,
        }),
      });
      if (!res.ok) throw new Error();
      toast.success('Message envoyé ! Nous vous répondons sous 24h.');
      setForm({ firstName: '', lastName: '', email: '', subject: SUBJECTS[0], message: '' });
    } catch {
      toast.error("Impossible d'envoyer le message. Réessayez ou écrivez à contact@leoui.net");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fcfbf9]">
      <Header />

      <section className="grid lg:grid-cols-2">
        {/* Photo + coordonnées */}
        <div className="relative min-h-[420px] lg:min-h-[680px] flex items-end">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/mariage%20(4).jpg"
            alt="Un couple de mariés riant sous une pluie de pétales"
            className="absolute inset-0 w-full h-full object-cover"
            style={{ objectPosition: '50% 30%' }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1c1815]/90 via-[#1c1815]/40 to-[#1c1815]/10" />
          <div className="relative z-10 w-full p-8 sm:p-12 lg:p-14 text-white">
            <h1 className="font-serif leading-[1.1]" style={{ fontSize: 'clamp(38px, 4.4vw, 58px)' }}>
              Parlons de<br />votre mariage
            </h1>
            <p className="mt-4 max-w-md text-white/80 leading-relaxed">
              Une question, un souci ou une idée de partenariat ? Écrivez-nous, une vraie personne vous répond sous 24h.
            </p>
            <div className="mt-8 space-y-1.5 text-[17px]">
              <a href="mailto:contact@leoui.net" className="block hover:text-rose-300 transition-colors">
                contact@leoui.net
              </a>
              <a href="tel:+33687217118" className="block hover:text-rose-300 transition-colors">
                +33 6 87 21 71 18
              </a>
            </div>
          </div>
        </div>

        {/* Formulaire */}
        <div className="px-6 sm:px-12 lg:px-16 py-12 lg:py-16 flex items-center">
          <form className="w-full max-w-lg mx-auto space-y-5" onSubmit={handleSubmit}>
            <div>
              <h2 className="font-serif text-[32px] leading-tight">Envoyez-nous un message</h2>
              <p className="text-[#7d6e64] mt-1.5 text-[15px]">Les champs marqués d&apos;un * sont obligatoires.</p>
            </div>

            <div>
              <span className={labelCls}>Sujet</span>
              <div className="flex flex-wrap gap-2">
                {SUBJECTS.map(s => {
                  const active = form.subject === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setForm(f => ({ ...f, subject: s }))}
                      aria-pressed={active}
                      className={`px-4 py-2 rounded-full text-sm border transition-colors ${
                        active
                          ? 'bg-[#1c1815] border-[#1c1815] text-white'
                          : 'bg-white border-[#e6ddd6] text-[#6b5d55] hover:border-[#1c1815]'
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="firstName" className={labelCls}>Prénom *</label>
                <input id="firstName" type="text" required value={form.firstName} onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))} placeholder="Sophie" className={fieldCls} />
              </div>
              <div>
                <label htmlFor="lastName" className={labelCls}>Nom</label>
                <input id="lastName" type="text" value={form.lastName} onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))} placeholder="Dupont" className={fieldCls} />
              </div>
            </div>

            <div>
              <label htmlFor="email" className={labelCls}>Adresse e-mail *</label>
              <input id="email" type="email" required value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="sophie@email.fr" className={fieldCls} />
            </div>

            <div>
              <label htmlFor="message" className={labelCls}>Votre message *</label>
              <textarea id="message" rows={5} required value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} placeholder="Dites-nous tout…" className={`${fieldCls} resize-none`} />
            </div>

            <button
              type="submit"
              disabled={sending}
              className="relative overflow-hidden w-full inline-flex items-center justify-center gap-2 py-4 bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-sm font-medium tracking-[0.07em] uppercase transition-colors"
            >
              {sending && <BubbleSpinner />}
              {sending ? 'Envoi en cours…' : (
                <>Envoyer le message <ArrowRight className="w-4 h-4" /></>
              )}
            </button>
          </form>
        </div>
      </section>

      {/* Bandeau pro */}
      <section className="bg-[#1c1815] text-white">
        <div className="max-w-5xl mx-auto px-6 py-12 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <h2 className="font-serif text-[28px] leading-tight">Vous êtes prestataire de mariage ?</h2>
            <p className="text-white/70 mt-1.5 max-w-xl">
              Référencement, abonnement, fiche à mettre à jour : on s&apos;occupe de vous, au même endroit.
            </p>
          </div>
          <Link
            href="/devenir-prestataire"
            className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-white text-[#1c1815] hover:bg-rose-600 hover:text-white text-sm font-medium tracking-[0.07em] uppercase transition-colors flex-none"
          >
            Rejoindre LeOui.net <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
