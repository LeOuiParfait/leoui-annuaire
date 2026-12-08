import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/admin',
          '/espace-client',
          '/espace-prestataire',
          '/dashboard',
          '/app/',
          '/occasions-mariage/connexion',
          '/occasions-mariage/inscription',
          '/occasions-mariage/deposer-une-annonce',
          '/occasions-mariage/modifier-annonce/',
          '/occasions-mariage/achat/',
          '/reset-password',
          '/forgot-password',
          '/avis/',
          '/livre-or/',
          '/planning-jour-j/',
          '/playlist/',
          '/loaders',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
