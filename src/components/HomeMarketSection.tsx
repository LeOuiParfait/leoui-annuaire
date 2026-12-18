import Link from 'next/link';
import { ArrowRight, Repeat, ShieldCheck, Sparkles } from 'lucide-react';

const CARDS = [
  {
    href: '/occasions-mariage/annonces',
    icon: Sparkles,
    title: 'Arche, vases, robe, guirlandes',
    text: 'Les plus beaux objets de mariage, déjà prêts pour votre grand jour.',
    cta: 'Parcourir les annonces',
    img: 'https://images.pexels.com/photos/28081822/pexels-photo-28081822.jpeg?auto=compress&cs=tinysrgb&w=800',
    alt: 'Robe de mariée portée en extérieur',
    pos: '50% 20%',
    offset: '',
  },
  {
    href: '/occasions-mariage/deposer-une-annonce',
    icon: Repeat,
    title: 'Achetez ou revendez',
    text: 'Dénichez la pièce qui manque à votre déco, ou offrez une seconde vie à la vôtre.',
    cta: 'Vendre un article',
    img: 'https://images.pexels.com/photos/40126565/pexels-photo-40126565.jpeg?auto=compress&cs=tinysrgb&w=800',
    alt: 'Table de mariage avec chandeliers et fleurs',
    pos: '50% 55%',
    offset: '',
  },
  {
    href: '/occasions-mariage#fonctionnement',
    icon: ShieldCheck,
    title: 'Entre particuliers, en toute confiance',
    text: "Paiement sécurisé, fonds libérés uniquement quand l'article est entre vos mains.",
    cta: 'Comment ça marche',
    img: 'https://images.pexels.com/photos/38155064/pexels-photo-38155064.jpeg?auto=compress&cs=tinysrgb&w=800',
    alt: 'Marié portant sa mariée dans ses bras',
    pos: '50% 25%',
    offset: '',
  },
];

export default function HomeMarketSection() {
  return (
    <section className="bg-[#3a2620] overflow-hidden py-20 sm:py-24">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <p className="text-sm font-medium text-rose-300 tracking-[0.1em] uppercase mb-4 flex items-center gap-2">
          <span className="w-8 h-px bg-rose-400" />LeOui Market
        </p>
        <h2
          className="font-serif font-light text-white tracking-tight leading-[1] mb-10 max-w-3xl"
          style={{ fontSize: 'clamp(2.2rem, 5vw, 4.2rem)' }}
        >
          Un mariage qui passe,<br />
          <em className="italic font-light">un autre qui commence</em>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5">
          {CARDS.map(({ href, icon: Icon, title, text, cta, img, alt, pos, offset }) => (
            <Link
              key={title}
              href={href}
              className={`group ${offset} h-full bg-white rounded-[28px] p-5 sm:p-6 flex flex-col hover:shadow-2xl hover:-translate-y-1 transition-all duration-300`}
            >
              <div className="relative rounded-t-[999px] rounded-b-2xl overflow-hidden aspect-[3/4]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img} alt={alt} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" style={{ objectPosition: pos }} />
                <span className="absolute bottom-3 left-3 w-10 h-10 rounded-full bg-white text-rose-600 flex items-center justify-center">
                  <Icon className="w-4 h-4" strokeWidth={1.6} />
                </span>
              </div>
              <h3 className="font-serif text-2xl text-charcoal-900 leading-tight mt-5 mb-2">{title}</h3>
              <p className="text-sm text-charcoal-500 leading-relaxed mb-4">{text}</p>
              <span className="mt-auto text-xs font-semibold uppercase tracking-wide text-rose-600">{cta} →</span>
            </Link>
          ))}
        </div>

        <div className="mt-12 md:mt-16 flex justify-center">
          <Link
            href="/occasions-mariage"
            className="inline-flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold px-8 py-4 rounded-full text-sm transition-colors"
          >
            Parcourir le Market <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
