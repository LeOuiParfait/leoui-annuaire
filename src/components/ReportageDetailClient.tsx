'use client';

import { useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { vendorHref, vendorCategorySlug } from '@/lib/vendor-slug';
import { LISTING_BASE } from '@/lib/vendor-slugs';
import { ChevronLeft, ChevronRight, X, Image as ImageIcon } from 'lucide-react';
import { formatReportageDate } from '@/lib/reportages';
import type { ReportageData } from '@/lib/reportages';

type VendorLite = {
  id?: string;
  uid?: string;
  name?: string;
  category?: string;
  location?: string;
  image?: string;
};

export default function ReportageDetailClient({ vendor, reportage, heading }: { vendor: VendorLite; reportage: ReportageData; heading: string }) {
  const [lightbox, setLightbox] = useState<number | null>(null);
  const vendorLink = vendorHref(vendor);
  const photos = reportage.images.length ? reportage.images : (reportage.imageUrl ? [reportage.imageUrl] : []);

  return (
    <>
      <Header />
      <main className="min-h-screen bg-stone-50 pb-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6">

          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-[13px] text-charcoal-400 mb-5 flex-wrap" aria-label="Fil d'Ariane">
            <Link href="/" className="hover:text-rose-600 transition-colors">Mariage</Link>
            <span>/</span>
            {vendor.category && vendorCategorySlug(vendor) && (
              <>
                <Link href={`${LISTING_BASE}/${vendorCategorySlug(vendor)}`} className="hover:text-rose-600 transition-colors">{vendor.category}</Link>
                <span>/</span>
              </>
            )}
            <Link href={vendorLink} className="hover:text-rose-600 transition-colors">{vendor.name}</Link>
            <span>/</span>
            <span className="text-charcoal-800 font-medium">{reportage.title}</span>
          </nav>

          <h1 className="font-display text-[1.7rem] sm:text-[2rem] leading-tight text-charcoal-900 mb-5">{heading}</h1>

          {/* Vendor card */}
          <div className="flex items-center gap-4 bg-white rounded-2xl border border-charcoal-100 shadow-soft p-4 mb-6">
            {vendor.image ? (
              <img src={vendor.image} alt={vendor.name || ''} className="w-14 h-14 rounded-xl object-cover flex-shrink-0" />
            ) : null}
            <div className="flex-1 min-w-0">
              <Link href={vendorLink} className="font-semibold text-charcoal-900 hover:text-rose-600 transition-colors">{vendor.name}</Link>
              {vendor.location && <p className="text-sm text-charcoal-400 mt-0.5">{vendor.location}</p>}
            </div>
            <Link
              href={vendorLink}
              className="shrink-0 px-4 py-2.5 border border-charcoal-200 hover:border-rose-400 hover:text-rose-600 text-charcoal-700 text-sm font-medium rounded-xl transition-colors"
            >
              Plus d'informations
            </Link>
          </div>

          {/* Hero + couple card */}
          {photos.length > 0 && (
            <div className="relative mb-6">
              <div className="w-full aspect-[16/9] max-h-[520px] overflow-hidden rounded-2xl cursor-pointer" onClick={() => setLightbox(0)}>
                <img src={photos[0]} alt={heading} className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-700" />
              </div>
              <div className="relative sm:absolute sm:left-1/2 sm:-translate-x-1/2 sm:-bottom-8 mt-4 sm:mt-0 sm:w-[420px] bg-white rounded-2xl border border-charcoal-100 shadow-soft px-6 py-5 text-center">
                <p className="font-serif text-xl text-charcoal-900">{reportage.coupleNames || reportage.title}</p>
                <p className="text-sm text-charcoal-500 mt-1.5">Reportage publié par {vendor.name}</p>
                {reportage.location && <p className="text-sm text-charcoal-500">{reportage.location}</p>}
                {reportage.date && <p className="text-sm text-charcoal-500">{formatReportageDate(reportage.date)}</p>}
              </div>
            </div>
          )}

          {/* Gallery */}
          {photos.length > 1 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:mt-14">
              {photos.slice(1).map((photo, i) => (
                <div key={i} className="aspect-[4/3] overflow-hidden rounded-xl cursor-pointer group" onClick={() => setLightbox(i + 1)}>
                  <img src={photo} alt={`${heading} — photo ${i + 2}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />

      {/* Lightbox */}
      {lightbox !== null && photos.length > 0 && (
        <div className="fixed inset-0 z-[100] bg-black/95 flex flex-col" onClick={() => setLightbox(null)}>
          <div className="flex items-center justify-between p-4 text-white">
            <span className="text-sm font-medium flex items-center gap-2"><ImageIcon className="w-4 h-4" /> {lightbox + 1} / {photos.length}</span>
            <button onClick={() => setLightbox(null)} className="w-10 h-10 flex items-center justify-center hover:bg-white/10 transition-colors" aria-label="Fermer">
              <X className="w-6 h-6" />
            </button>
          </div>
          <div className="flex-1 min-h-0 relative flex items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
            <img src={photos[lightbox]} alt={`Photo ${lightbox + 1}`} className="w-auto h-auto max-w-full max-h-[80vh] object-contain select-none" />
            {photos.length > 1 && (
              <>
                <button onClick={(e) => { e.stopPropagation(); setLightbox(i => i !== null && i > 0 ? i - 1 : photos.length - 1); }}
                  className="absolute left-0 top-0 h-full w-1/2 opacity-0 hover:opacity-100 focus:outline-none" aria-label="Photo précédente">
                  <ChevronLeft className="w-10 h-10 text-white/70 absolute left-4 top-1/2 -translate-y-1/2" />
                </button>
                <button onClick={(e) => { e.stopPropagation(); setLightbox(i => i !== null && i < photos.length - 1 ? i + 1 : 0); }}
                  className="absolute right-0 top-0 h-full w-1/2 opacity-0 hover:opacity-100 focus:outline-none" aria-label="Photo suivante">
                  <ChevronRight className="w-10 h-10 text-white/70 absolute right-4 top-1/2 -translate-y-1/2" />
                </button>
              </>
            )}
          </div>
          <div className="flex items-center justify-center gap-4 p-4">
            <button onClick={(e) => { e.stopPropagation(); setLightbox(i => i !== null && i > 0 ? i - 1 : photos.length - 1); }}
              className="w-12 h-12 flex items-center justify-center text-white hover:bg-white/10 transition-colors disabled:opacity-30" disabled={photos.length <= 1}>
              <ChevronLeft className="w-8 h-8" />
            </button>
            <button onClick={(e) => { e.stopPropagation(); setLightbox(i => i !== null && i < photos.length - 1 ? i + 1 : 0); }}
              className="w-12 h-12 flex items-center justify-center text-white hover:bg-white/10 transition-colors disabled:opacity-30" disabled={photos.length <= 1}>
              <ChevronRight className="w-8 h-8" />
            </button>
          </div>
          <div className="p-4 pt-0 overflow-x-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex gap-2 justify-center">
              {photos.map((photo, idx) => (
                <button key={idx} onClick={() => setLightbox(idx)}
                  className={`w-16 h-16 flex-shrink-0 overflow-hidden border-2 transition-all ${idx === lightbox ? 'border-rose-500' : 'border-transparent opacity-60 hover:opacity-100'}`}>
                  <img src={photo} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
