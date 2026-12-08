import Link from 'next/link';
import { Plus, Phone, ArrowUpRight } from 'lucide-react';
import type { FaqItem } from '@/lib/seo-faq';
import { jsonLd, SITE_PHONE } from '@/lib/seo';

interface LinkGroup {
  title: string;
  links: { label: string; href: string }[];
}

interface Props {
  faqTitle?: string;
  faq?: FaqItem[];
  groups?: LinkGroup[];
}

export default function SeoExtras({ faqTitle = 'Vos questions, nos réponses', faq = [], groups = [] }: Props) {
  const visibleGroups = groups.filter((g) => g.links.length > 0);
  if (!faq.length && !visibleGroups.length) return null;

  return (
    <>
      {faq.length > 0 && (
        <section className="py-20 px-4 sm:px-6 bg-white" aria-labelledby="faq-title">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: jsonLd({
                '@context': 'https://schema.org',
                '@type': 'FAQPage',
                mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
              }),
            }}
          />
          <div className="max-w-6xl mx-auto grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10 lg:gap-16 items-start">
            <div>
              <p className="flex items-center gap-2 text-sm font-medium text-charcoal-700 mb-5">
                <span className="w-2 h-2 rounded-full bg-rose-600" />
                FAQ
              </p>
              <h2
                id="faq-title"
                className="font-serif text-charcoal-900 mb-8"
                style={{ fontSize: 'clamp(2rem, 3.6vw, 2.9rem)', fontWeight: 500, lineHeight: 1.12 }}
              >
                {faqTitle}
              </h2>

              <div className="rounded-3xl bg-white border border-charcoal-100 shadow-[0_12px_40px_-16px_rgba(42,42,46,0.18)] p-7 max-w-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/support-agent.jpg"
                  alt="Conseiller LeOui.net"
                  width={64}
                  height={64}
                  className="w-16 h-16 rounded-full object-cover mb-5 ring-2 ring-rose-100"
                />
                <p className="font-serif text-2xl text-charcoal-900 mb-2">Une question ?</p>
                <p className="text-charcoal-600 text-sm leading-relaxed mb-6">
                  Notre équipe vous répond sous 24 h, par message ou par téléphone, sans engagement.
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Link
                    href="/contact"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 bg-rose-600 hover:bg-rose-700 transition-colors rounded-full px-6 py-3 text-sm font-semibold text-white"
                  >
                    Nous écrire <ArrowUpRight className="w-4 h-4" />
                  </Link>
                  <a
                    href={`tel:${SITE_PHONE}`}
                    className="flex-1 inline-flex items-center justify-center gap-2 border border-charcoal-200 hover:border-charcoal-400 transition-colors rounded-full px-6 py-3 text-sm text-charcoal-800"
                  >
                    <Phone className="w-4 h-4" /> Appeler
                  </a>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {faq.map((f, i) => (
                <details
                  key={f.q}
                  open={i === 0}
                  className="group rounded-2xl bg-white border border-charcoal-100 shadow-[0_4px_20px_-10px_rgba(42,42,46,0.16)] open:shadow-[0_10px_32px_-14px_rgba(42,42,46,0.22)] transition-shadow"
                >
                  <summary className="flex items-center justify-between gap-4 cursor-pointer list-none px-6 py-5 [&::-webkit-details-marker]:hidden">
                    <h3 className="text-[1.02rem] text-charcoal-900 leading-snug font-normal">{f.q}</h3>
                    <Plus className="w-5 h-5 flex-shrink-0 text-charcoal-700 transition-transform duration-300 group-open:rotate-45" />
                  </summary>
                  <p className="px-6 pb-6 -mt-1 text-charcoal-600 leading-relaxed text-sm">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {visibleGroups.length > 0 && (
        <section className="py-16 px-4 sm:px-6 bg-white">
          <div className="max-w-6xl mx-auto space-y-10">
            {visibleGroups.map((g) => (
              <div key={g.title}>
                <h2 className="font-serif text-2xl text-charcoal-900 mb-5">{g.title}</h2>
                <ul className="flex flex-wrap gap-2.5">
                  {g.links.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className="inline-block rounded-full border border-charcoal-200 bg-white px-4 py-2 text-sm text-charcoal-700 hover:border-rose-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
