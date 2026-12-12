'use client';

import React, { useRef, useState } from 'react';
import { toast } from 'sonner';
import ChampagneSpinner from '@/components/loaders/ChampagneSpinner';
import { uploadFile } from '@/lib/storage';
import VideoPlayer from './VideoPlayer';
import { btnOutline, small } from './buttons';

const input = 'w-full border-0 border-b border-stone-300 focus:border-rose-600 focus:ring-0 outline-none text-sm py-2 px-0 bg-transparent';

export default function MediaList({ urls, onChange, folder, kind }: { urls: string[]; onChange: (u: string[]) => void; folder: string; kind: 'image' | 'video' }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState('');

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      const added = await Promise.all(Array.from(files).map((f) => uploadFile(f, folder)));
      onChange([...urls, ...added]);
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Envoi impossible'); }
    finally { setBusy(false); if (ref.current) ref.current.value = ''; }
  };

  return (
    <div>
      {urls.length > 0 && (
        <ul className={kind === 'image' ? 'grid grid-cols-3 sm:grid-cols-5 gap-3 mb-4' : 'grid sm:grid-cols-2 gap-4 mb-4'}>
          {urls.map((u, i) => (
            <li key={u + i} className="relative group">
              {kind === 'image'
                ? <img src={u} alt="" className="w-full aspect-square object-cover bg-stone-100" />
                : <VideoPlayer url={u} />}
              <button type="button" onClick={() => onChange(urls.filter((_, j) => j !== i))}
                className={kind === 'image'
                  ? 'absolute top-1 right-1 bg-white/90 text-[11px] px-1.5 py-0.5 text-rose-700 opacity-0 group-hover:opacity-100 transition-opacity'
                  : 'text-xs text-rose-700 hover:text-rose-900 mt-1.5'}>Retirer cette vidéo</button>
              {kind === 'image' && i === 0 && <span className="absolute bottom-1 left-1 bg-charcoal-900/80 text-white text-[10px] px-1.5 py-0.5">Couverture</span>}
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-end gap-x-5 gap-y-2">
        <input ref={ref} type="file" multiple={kind === 'image'} accept={kind === 'image' ? 'image/*' : 'video/*'} className="hidden" onChange={(e) => upload(e.target.files)} />
        <button type="button" onClick={() => ref.current?.click()} disabled={busy} className={`${btnOutline} ${small}`}>
          {busy && <ChampagneSpinner className="w-3 h-3" />} Importer {kind === 'image' ? 'des photos' : 'une vidéo'}
        </button>
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="ou coller une adresse https://" className={`${input} flex-1 min-w-[200px]`} />
        <button type="button" disabled={!url.trim()} onClick={() => { onChange([...urls, url.trim()]); setUrl(''); }} className={`${btnOutline} ${small}`}>Ajouter</button>
      </div>
    </div>
  );
}
