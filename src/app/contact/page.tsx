'use client';

import BubbleSpinner from '@/components/loaders/BubbleSpinner';
import { useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Mail, Phone, MapPin, Briefcase, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

const overCls = 'text-[#e11d48] text-[11.5px] font-bold tracking-[0.12em] uppercase';
const fieldCls =
  'w-full px-4 py-3 border border-[#e6ddd6] rounded-md text-[15px] text-[#1c1815] bg-white placeholder:text-[#b5a89e] focus:outline-none focus:border-[#e11d48] transition-colors';
const labelCls = 'block text-[11px] font-bold tracking-[0.07em] uppercase text-[#7d6e64] mb-2';

export default function ContactPage() {
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', subject: 'Question générale', message: '' });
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
      setForm({ firstName: '', lastName: '', email: '', subject: 'Question générale', message: '' });
    } catch {
      toast.error("Impossible d'envoyer le message. Réessayez ou écrivez à contact@leoui.net");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fcfbf9]">
      <Header />

      {/* En-tête éditorial */}
      <section className="pt-16 pb-12 text-center px-6 border-b border-[#e6ddd6]">
        <p className={overCls}>— Nous écrire</p>
        <h1 className="font-serif leading-[1.15] mt-2 mb-3" style={{ fontSize: 'clamp(38px, 4.6vw, 56px)' }}>
          Contact
        </h1>
        <p className="text-[#7d6e64] max-w-xl mx-auto">
          Une question, une suggestion ou un partenariat ? Notre équipe vous répond sous 24h.
        </p>
      </section>

      <section className="py-14 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-8 lg:gap-12 items-start">

          {/* Coordonnées + boîte pro */}
          <div className="space-y-6">
            <div>
              <p className={overCls}>Coordonnées</p>
              <h2 className="font-serif text-[28px] leading-[1.15] mt-1 pb-2 border-b border-[#1c1815]">
                Nous joindre
              </h2>
            </div>

            <div>
              {[
                { icon: Mail, label: 'Email', value: 'contact@leoui.net', href: 'mailto:contact@leoui.net' },
                { icon: Phone, label: 'Téléphone', value: '+33 6 87 21 71 18', href: 'tel:+33687217118' },
                { icon: MapPin, label: 'Adresse', value: '15 rue de la Paix, 75001 Paris', href: null },
              ].map(({ icon: Icon, label, value, href }) => (
                <div key={label} className="flex items-center gap-4 py-[14px] border-b border-[#e6ddd6]">
                  <span className="w-[42px] h-[42px] rounded-full bg-[#fff1f3] text-[#e11d48] flex items-center justify-center flex-none">
                    <Icon className="w-[18px] h-[18px]" strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold tracking-[0.07em] uppercase text-[#7d6e64]">{label}</p>
                    {href ? (
                      <a href={href} className="text-[15px] text-[#1c1815] font-medium hover:text-[#e11d48] transition-colors break-all">
                        {value}
                      </a>
                    ) : (
                      <p className="text-[15px] text-[#1c1815] font-medium">{value}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Espace pro */}
            <div className="bg-white border border-[#e6ddd6] border-t-2 border-t-[#e11d48] rounded-[10px] p-6">
              <p className={overCls}>Espace pro</p>
              <h3 className="font-serif text-[24px] leading-[1.15] mt-1.5">Vous êtes prestataire&nbsp;?</h3>
              <p className="text-[14px] text-[#7d6e64] mt-2 leading-relaxed">
                Référencement, abonnement ou question sur votre fiche : notre équipe dédiée vous répond sur{' '}
                <a href="mailto:contact@leoui.net" className="text-[#e11d48] font-medium hover:underline break-all">
                  contact@leoui.net
                </a>{' '}
                ou au{' '}
                <a href="tel:+33687217118" className="text-[#e11d48] font-medium hover:underline whitespace-nowrap">
                  +33 6 87 21 71 18
                </a>.
              </p>
              <Link
                href="/devenir-prestataire"
                className="inline-flex items-center gap-2 mt-4 px-[22px] py-[12px] rounded-md bg-[#e11d48] hover:bg-[#be123c] text-white text-[12.5px] font-bold tracking-[0.08em] uppercase transition-colors"
              >
                <Briefcase className="w-4 h-4" /> Rejoindre LeOui.net
              </Link>
            </div>
          </div>

          {/* Formulaire */}
          <div className="bg-white border border-[#e6ddd6] border-t-2 border-t-[#1c1815] rounded-[10px] p-6 sm:p-8">
            <p className={overCls}>Formulaire</p>
            <h2 className="font-serif text-[28px] leading-[1.15] mt-1 mb-6">Envoyer un message</h2>
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className={labelCls}>
                    Prénom <span className="text-[#e11d48]">*</span>
                  </label>
                  <input type="text" required value={form.firstName} onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))} placeholder="Sophie" className={fieldCls} />
                </div>
                <div>
                  <label className={labelCls}>Nom</label>
                  <input type="text" value={form.lastName} onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))} placeholder="Dupont" className={fieldCls} />
                </div>
              </div>
              <div>
                <label className={labelCls}>
                  Email <span className="text-[#e11d48]">*</span>
                </label>
                <input type="email" required value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="sophie@email.fr" className={fieldCls} />
              </div>
              <div>
                <label className={labelCls}>Sujet</label>
                <select value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} className={fieldCls}>
                  <option>Question générale</option>
                  <option>Problème technique</option>
                  <option>Partenariat prestataire</option>
                  <option>Presse & médias</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>
                  Message <span className="text-[#e11d48]">*</span>
                </label>
                <textarea rows={5} required value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} placeholder="Votre message…" className={`${fieldCls} resize-none`} />
              </div>
              <button
                type="submit"
                disabled={sending}
                className="relative overflow-hidden w-full inline-flex items-center justify-center gap-2 py-[14px] rounded-md bg-[#e11d48] hover:bg-[#be123c] disabled:opacity-60 text-white text-[12.5px] font-bold tracking-[0.08em] uppercase transition-colors"
              >
                {sending && <BubbleSpinner />}
                {sending ? 'Envoi en cours…' : (
                  <>Envoyer le message <ArrowRight className="w-4 h-4" /></>
                )}
              </button>
            </form>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
