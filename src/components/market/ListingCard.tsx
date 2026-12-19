'use client';

import Link from 'next/link';
import { Truck, Handshake } from 'lucide-react';
import { MarketListing } from '@/lib/market/types';
import { CONDITION_LABELS, MARKET_CATEGORIES } from '@/lib/market/categories';

const CONDITION_CLS: Record<string, string> = {
  neuf: 'bg-green-50 text-green-700 border-green-200',
  comme_neuf: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  bon_etat: 'bg-amber-50 text-amber-700 border-amber-200',
  usage: 'bg-charcoal-50 text-charcoal-600 border-charcoal-200',
};

export default function ListingCard({ listing }: { listing: MarketListing }) {
  const img = listing.images?.[0];
  const categoryLabel = MARKET_CATEGORIES.find((c) => c.slug === listing.category)?.label;
  return (
    <Link
      href={`/occasions-mariage/produit/${listing.slug}`}
      className="group bg-white rounded-2xl border border-charcoal-100 overflow-hidden hover:shadow-lg transition-all duration-200 flex flex-col"
    >
      <div className="relative aspect-[4/3] bg-charcoal-50 overflow-hidden">
        {img ? (
          <img
            src={img}
            alt={listing.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-charcoal-300 text-sm">
            Pas de photo
          </div>
        )}
        <span
          className={`absolute top-2 left-2 px-2 py-0.5 text-[0.68rem] font-semibold rounded-full border ${
            CONDITION_CLS[listing.condition] || CONDITION_CLS.usage
          }`}
        >
          {CONDITION_LABELS[listing.condition] || listing.condition}
        </span>
        {listing.mode === 'rent' && (
          <span className="absolute top-2 right-2 px-2 py-0.5 text-[0.68rem] font-semibold rounded-full bg-[#3a2620] text-white">À louer</span>
        )}
      </div>

      <div className="p-4 flex flex-col gap-1.5 flex-1">
        {categoryLabel && (
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-rose-600">{categoryLabel}</p>
        )}
        <h3 className="font-serif text-lg text-charcoal-900 group-hover:text-rose-600 transition-colors line-clamp-2 leading-snug">
          {listing.title}
        </h3>
        <p className="text-sm text-charcoal-500 truncate">{listing.location?.city || 'France'}</p>
        <p className="text-lg font-semibold text-charcoal-900 whitespace-nowrap mt-auto pt-1.5">
          {listing.mode === 'rent' ? (
            <>
              <span className="text-xs font-semibold uppercase tracking-wider text-charcoal-500 mr-1.5">Dès</span>
              {(listing.rental?.price_per_day ?? listing.price).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €
              <span className="text-xs font-normal text-charcoal-500"> / jour</span>
            </>
          ) : (
            <>
              {listing.price.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €
              {listing.mode === 'both' && listing.rental && (
                <span className="block text-xs font-medium text-rose-600 mt-0.5">ou à louer dès {listing.rental.price_per_day.toLocaleString('fr-FR')} € / jour</span>
              )}
            </>
          )}
        </p>
        <div className="mt-2.5 pt-2.5 border-t border-charcoal-100 flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-charcoal-400 flex-shrink-0">
            {listing.delivery?.shipping && <Truck className="w-4 h-4" aria-label="Livraison possible" />}
            {listing.delivery?.pickup && <Handshake className="w-4 h-4" aria-label="Remise en main propre" />}
          </span>
          <span className="text-xs font-semibold uppercase tracking-wide text-charcoal-400 group-hover:text-rose-600 transition-colors whitespace-nowrap">
            Voir l&apos;annonce →
          </span>
        </div>
      </div>
    </Link>
  );
}
