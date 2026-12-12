import React from 'react';

/** Lecteur vidéo : intègre YouTube / Vimeo, sinon lit directement le fichier. */
export function embedUrl(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/i);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return null;
}

export default function VideoPlayer({ url, className = '' }: { url: string; className?: string }) {
  const embed = embedUrl(url);
  return (
    <div className={`relative w-full aspect-video bg-charcoal-900 ${className}`}>
      {embed ? (
        <iframe src={embed} title="Vidéo" className="absolute inset-0 w-full h-full" allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" />
      ) : (
        <video src={url} controls preload="metadata" playsInline className="absolute inset-0 w-full h-full object-contain" />
      )}
    </div>
  );
}
