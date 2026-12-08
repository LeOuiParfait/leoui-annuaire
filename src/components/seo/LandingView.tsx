import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import type { LandingVendor } from '@/lib/seo-landing';

interface Props {
  h1: string;
  intro: string;
  vendors: LandingVendor[];
  breadcrumb: { name: string; href?: string }[];
  linksTitle?: string;
  links?: { label: string; href: string }[];
  emptyText: string;
}

export default function LandingView({ h1, intro, vendors, breadcrumb, linksTitle, links = [], emptyText }: Props) {
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <main>
        <section className="bg-stone-900 text-white py-16 px-4">
          <div className="max-w-6xl mx-auto">
            <nav aria-label="Fil d'Ariane" className="text-xs text-white/60 mb-6 flex flex-wrap gap-2">
              {breadcrumb.map((b, i) => (
                <span key={b.name} className="flex items-center gap-2">
                  {b.href ? <Link href={b.href} className="hover:text-white">{b.name}</Link> : <span className="text-white/90">{b.name}</span>}
                  {i < breadcrumb.length - 1 && <span aria-hidden>/</span>}
                </span>
              ))}
            </nav>
            <h1 className="font-serif text-4xl lg:text-5xl leading-tight mb-4">{h1}</h1>
            <p className="text-white/75 max-w-3xl leading-relaxed">{intro}</p>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 py-14">
          {vendors.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-charcoal-600 mb-6">{emptyText}</p>
              <Link href="/vendors" className="btn-primary px-8 py-3">Voir tous les prestataires</Link>
            </div>
          ) : (
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {vendors.map((v) => (
                <li key={v.id}>
                  <Link href={`/vendors/${v.id}`} className="group block border border-stone-200 hover:border-rose-300 transition-colors bg-white">
                    <div className="aspect-[4/3] bg-stone-100 overflow-hidden">
                      {v.imageUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={v.imageUrl} alt={`${v.name}, ${v.category}${v.city ? ` à ${v.city}` : ''}`} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      )}
                    </div>
                    <div className="p-5">
                      <h2 className="font-serif text-xl text-charcoal-900 mb-1">{v.name}</h2>
                      <p className="text-sm text-charcoal-500 mb-2">{v.category}{v.location ? `, ${v.location}` : ''}</p>
                      {v.reviewCount > 0 && <p className="text-sm text-charcoal-700">{v.rating.toFixed(1)} / 5 ({v.reviewCount} avis)</p>}
                      {v.startingPrice && <p className="text-sm text-rose-600 mt-1">À partir de {v.startingPrice}</p>}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {links.length > 0 && (
            <div className="mt-16 border-t border-stone-200 pt-10">
              <h2 className="font-serif text-2xl text-charcoal-900 mb-5">{linksTitle}</h2>
              <ul className="flex flex-wrap gap-3">
                {links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="inline-block px-4 py-2 border border-stone-200 text-sm text-charcoal-700 hover:border-rose-400 hover:text-rose-600 transition-colors">{l.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
