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
          '/market/connexion',
          '/market/inscription',
          '/market/deposer-une-annonce',
          '/market/modifier-annonce/',
          '/market/achat/',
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
