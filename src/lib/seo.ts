import type { Metadata } from 'next';

const envUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || '';

export const SITE_URL = (envUrl && !/localhost|127\.0\.0\.1/.test(envUrl) ? envUrl : 'https://www.leoui.net')
  .replace(/\/$/, '')
  .replace(/^(https?:\/\/)leoui\.net/, '$1www.leoui.net');
export const SITE_NAME = 'LeOui.net';
export const DEFAULT_OG_IMAGE = '/mariage%20(1).jpg';
export const OG_IMAGE_SIZE = { width: 1280, height: 853 };
export const SITE_PHONE = '+33687217118';
export const DEFAULT_DESCRIPTION =
  "Organisez votre mariage en France : prestataires vérifiés (photographes, traiteurs, lieux, DJ, fleuristes), planning du jour J et budget réunis au même endroit.";

export const absoluteUrl = (path = '/') => `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;

export const truncate = (s: string, n = 155) => {
  const t = (s || '').replace(/\s+/g, ' ').trim();
  return t.length <= n ? t : `${t.slice(0, n - 1).trimEnd()}…`;
};

interface PageMetaInput {
  title: string;
  description: string;
  path: string;
  type?: 'website' | 'article';
  noindex?: boolean;
  keywords?: string[];
}

export function pageMeta({ title, description, path, type = 'website', noindex, keywords }: PageMetaInput): Metadata {
  const img = DEFAULT_OG_IMAGE;
  return {
    title,
    description,
    keywords,
    alternates: { canonical: path },
    robots: noindex ? { index: false, follow: false } : undefined,
    openGraph: {
      title,
      description,
      url: path,
      siteName: SITE_NAME,
      locale: 'fr_FR',
      type,
      images: [{ url: img, alt: title, ...OG_IMAGE_SIZE }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [img] },
  };
}

export function jsonLd(data: Record<string, unknown> | Record<string, unknown>[]) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
