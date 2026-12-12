'use client';

import React, { useEffect, useState } from 'react';
import CityAutocompleteInput, { type LocationSuggestion } from '@/components/CityAutocompleteInput';
import { resolveAreaCities } from '@/lib/geo-areas';

/** Filtre de lieu (ville, département, région) basé sur l'API officielle déjà utilisée par la recherche publique. */
export function useLocationFilter() {
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<LocationSuggestion | null>(null);
  const [cities, setCities] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const areaMode = !!picked && picked.type !== 'city' && picked.name === text;

  useEffect(() => {
    if (!areaMode || !picked) { setCities(new Set()); return; }
    let cancelled = false;
    setLoading(true);
    resolveAreaCities(picked.type as 'department' | 'region', picked.code)
      .then((names) => !cancelled && setCities(new Set(names)))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [areaMode, picked]);

  return {
    text, picked, loading,
    area: { cities, active: areaMode },
    change: (v: string) => { setText(v); if (picked && v !== picked.name) setPicked(null); },
    select: (l: LocationSuggestion) => { setPicked(l); setText(l.name); },
    clear: () => { setText(''); setPicked(null); },
  };
}

export function LocationFilterInput({ filter, label = 'Ville, département ou région' }: { filter: ReturnType<typeof useLocationFilter>; label?: string }) {
  return (
    <div className="min-w-[260px] flex-1">
      <span className="block text-xs text-charcoal-500 mb-1">{label}</span>
      <div className="flex items-center gap-3">
        <CityAutocompleteInput
          value={filter.text}
          onChange={filter.change}
          onSelectLocation={filter.select}
          types="all"
          placeholder="Toute la France"
          icon={false}
          showPostalCode={false}
          className="flex-1"
          inputClassName="!border !border-stone-300 !rounded-none !bg-white focus:!ring-0 focus:!border-rose-600 !py-2 !text-sm"
        />
        {filter.text && <button type="button" onClick={filter.clear} className="text-xs text-rose-600 hover:text-rose-800 whitespace-nowrap">Effacer</button>}
      </div>
      {filter.picked && filter.picked.type !== 'city' && (
        <p className="text-xs text-charcoal-400 mt-1">{filter.loading ? 'Chargement des villes...' : `${filter.picked.type === 'region' ? 'Région' : 'Département'} : ${filter.area.cities.size} communes`}</p>
      )}
    </div>
  );
}
