'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import ListingCard from './ListingCard';
import ListingRow from './ListingRow';
import { MarketListing } from '@/lib/market/types';
import { Plus } from 'lucide-react';

function SellCtaCard() {
  return (
    <Link
      href="/occasions-mariage/deposer-une-annonce"
      className="group rounded-2xl bg-[#5B1A2E] hover:bg-[#4a1526] text-white p-8 flex flex-col justify-between min-h-[320px] transition-colors"
    >
      <p className="text-[0.65rem] font-semibold tracking-[0.22em] uppercase text-rose-300">Vous avez terminé&nbsp;?</p>
      <div>
        <h3 className="font-serif text-3xl font-light leading-tight mb-3">
          Votre annonce s&apos;affiche ici
        </h3>
        <p className="text-white/75 text-sm mb-6">Publiez en quelques minutes, payé dès la réception.</p>
        <span className="inline-flex w-full items-center justify-center gap-2 bg-white text-rose-600 group-hover:bg-rose-50 font-semibold px-4 py-3 rounded-full text-sm whitespace-nowrap transition-colors">
          Déposer une annonce →
        </span>
      </div>
    </Link>
  );
}

// Dernières annonces - vraies données, élément central du catalogue (type leboncoin).
export default function LatestListings({ limit = 8 }: { limit?: number }) {
  const [listings, setListings] = useState<MarketListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/market/listings?limit=${limit}&sort=recent`)
      .then((r) => r.json())
      .then((json) => setListings(json?.ok ? json.listings : []))
      .catch(() => setListings([]))
      .finally(() => setLoading(false));
  }, [limit]);

  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl bg-charcoal-100/60 aspect-[3/4] animate-pulse" />
        ))}
      </div>
    );
  }

  if (!listings.length) {
    return (
      <div className="rounded-2xl border border-dashed border-charcoal-200 bg-white py-14 text-center">
        <p className="text-charcoal-500 font-medium">Les premières annonces arrivent</p>
        <p className="text-sm text-charcoal-400 mt-1">Soyez parmi les premiers vendeurs de LeOui Market</p>
        <Link
          href="/occasions-mariage/deposer-une-annonce"
          className="inline-flex items-center gap-1.5 mt-5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold px-5 py-2.5 rounded-full transition-colors"
        >
          <Plus className="w-4 h-4" /> Déposer une annonce
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3 sm:hidden">
        {listings.map((l) => (
          <ListingRow key={l.id} listing={l} />
        ))}
        <SellCtaCard />
      </div>
      <div className="hidden sm:grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
        {listings.slice(0, 7).map((l) => (
          <ListingCard key={l.id} listing={l} />
        ))}
        <SellCtaCard />
      </div>
    </>
  );
}
