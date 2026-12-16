p='src/app/devenir-prestataire/page.tsx'
s=open(p,encoding='utf-8').read()
def cut(s,a,b,new,incl_b=False):
    i=s.index(a); j=s.index(b,i)+(len(b) if incl_b else 0)
    return s[:i]+new+s[j:]

s=s.replace("import { useEffect, useState } from 'react';","import { useEffect, useRef, useState } from 'react';")
s=s.replace("import CityAutocompleteInput from '@/components/CityAutocompleteInput';\n","")
s=s.replace("ArrowRight, Star, MessageCircle, Loader2, X, Eye, EyeOff,","ArrowRight, Check, MessageCircle, X, Eye, EyeOff,")
s=cut(s,"const STATS = [","const FAQS = [","""const OFFER_POINTS = [
  'Inscription gratuite',
  'Sans engagement, résiliable à tout moment',
  'Contrats, planning et messagerie inclus',
];

const OFFER_STRIP = [
  { title: 'Gratuit', text: 'Création du compte et du profil' },
  { title: 'Sans engagement', text: 'Résiliable à tout moment' },
  { title: 'Demandes qualifiées', text: 'Date, lieu, budget et besoins' },
  { title: 'Un seul espace', text: 'Messagerie, contrats et planning' },
];

""")
s=s.replace("const [form, setForm] = useState({ firstName: '', lastName: '', businessName: '', category: '', city: '', email: '', phone: '', password: '', terms: false });",
"const [form, setForm] = useState({ firstName: '', category: '', email: '', password: '', terms: false });\n  const formRef = useRef<HTMLDivElement>(null);\n  const [showSticky, setShowSticky] = useState(false);")
s=s.replace("""  const setField =""","""  useEffect(() => {
    const el = formRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowSticky(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const setField =""",1)
s=s.replace("""          name: `${form.firstName} ${form.lastName}`.trim(),
          businessName: form.businessName,
          category: form.category,
          city: form.city,
          phone: form.phone,""","""          name: form.firstName.trim(),
          category: form.category,""")

FIELD="w-full px-4 py-3.5 rounded-lg bg-[#f6f1ed] border border-transparent text-[15px] text-[#1c1815] placeholder:text-[#a39287] focus:outline-none focus:bg-white focus:border-rose-600 focus:ring-4 focus:ring-rose-600/10 transition"
LAB="block text-sm font-medium text-charcoal-900 mb-1.5"

hero='''{/* HERO + formulaire d'inscription */}
      <section className="relative overflow-hidden bg-charcoal-900">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://images.pexels.com/photos/31953104/pexels-photo-31953104.jpeg?auto=compress&cs=tinysrgb&w=1920"
            alt=""
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#5B1A2E]/95 via-[#5B1A2E]/80 to-black/50" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20 grid lg:grid-cols-[1.1fr_0.9fr] gap-10 lg:gap-16 items-center">
          <div>
            <h1 className="font-serif text-white mb-5" style={{ fontSize: 'clamp(2.2rem, 4.4vw, 3.8rem)', fontWeight: 400, lineHeight: 1.1 }}>
              Développez votre activité de{' '}
              <span className="relative inline-block">
                mariage
                <TitleDecoration />
              </span>
              <span className="block italic text-champagne-300 mt-1">avec LeOui.net</span>
            </h1>
            <p className="text-white/85 text-base sm:text-lg mb-7 max-w-xl leading-relaxed font-light">
              Recevez des demandes de couples qui ont déjà fixé leur date et leur budget, et gérez toute votre activité depuis un seul espace.
            </p>
            <ul className="space-y-3 mb-8">
              {OFFER_POINTS.map(t => (
                <li key={t} className="flex items-center gap-3 text-white text-[15px]">
                  <span className="w-6 h-6 rounded-full bg-rose-600 flex items-center justify-center flex-none">
                    <Check className="w-3.5 h-3.5" strokeWidth={3} />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
            {platformStats && platformStats.vendorsCount >= 10 && (
              <p className="text-white/70 text-sm">
                Déjà <strong className="text-white">{platformStats.vendorsCount} prestataires</strong> référencés sur LeOui.net
              </p>
            )}
          </div>

          <div ref={formRef} id="register" className="bg-white p-7 sm:p-9 shadow-[0_20px_60px_rgba(0,0,0,0.35)] scroll-mt-24">
            <h2 className="font-serif text-[28px] leading-tight text-charcoal-900">Créez votre profil gratuit</h2>
            <p className="text-charcoal-500 text-[15px] mt-1.5 mb-6">Moins d&apos;une minute. Vous complétez le reste ensuite.</p>

            {error && (
              <div className="mb-5 px-4 py-3 bg-red-50 border-l-2 border-red-500 text-sm text-red-700 flex items-start gap-2">
                <X className="w-5 h-5 flex-shrink-0 mt-0.5" />
                {error}
              </div>
            )}

            <form className="space-y-4" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="v-first" className="LAB">Prénom *</label>
                <input id="v-first" type="text" required autoComplete="given-name" value={form.firstName} onChange={e => setField('firstName', e.target.value)} className="FIELD" placeholder="Jean" />
              </div>
              <div>
                <label htmlFor="v-cat" className="LAB">Votre métier *</label>
                <select id="v-cat" required value={form.category} onChange={e => setField('category', e.target.value)} className="FIELD">
                  <option value="">Sélectionnez votre spécialité</option>
                  {VENDOR_CATEGORY_GROUPS.map(group => (
                    <optgroup key={group.label} label={group.label}>
                      {group.items.map(item => (
                        <option key={item} value={item}>{item}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="v-email" className="LAB">E-mail professionnel *</label>
                <input id="v-email" type="email" required autoComplete="email" value={form.email} onChange={e => setField('email', e.target.value)} className="FIELD" placeholder="contact@entreprise.fr" />
              </div>
              <div>
                <label htmlFor="v-pass" className="LAB">Mot de passe *</label>
                <div className="relative">
                  <input
                    id="v-pass"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={e => setField('password', e.target.value)}
                    className="FIELD pr-11"
                    placeholder="8 caractères minimum"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(v => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-charcoal-400 hover:text-charcoal-700 transition-colors"
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-start gap-3 pt-1">
                <input
                  type="checkbox"
                  id="terms"
                  checked={form.terms}
                  onChange={e => setField('terms', e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded-sm accent-rose-600"
                />
                
