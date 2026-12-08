import type { Metadata, Viewport } from 'next';
import { DM_Sans, Cormorant_Garamond } from 'next/font/google';
import './globals.css';
import Providers from '@/components/Providers';
import { SITE_URL, SITE_NAME, DEFAULT_DESCRIPTION, DEFAULT_OG_IMAGE, OG_IMAGE_SIZE, SITE_PHONE, absoluteUrl, jsonLd } from '@/lib/seo';

export const dynamic = 'force-dynamic';

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['300', '400', '500', '600'],
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#e11d48',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'LeOui.net, organisez votre mariage avec élégance',
    template: '%s | LeOui.net',
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    'mariage',
    'organisation mariage',
    'prestataires mariage',
    'photographe mariage',
    'traiteur mariage',
    'lieu de réception mariage',
    'DJ mariage',
    'fleuriste mariage',
    'wedding planner',
    'planning jour J',
    'budget mariage',
    'France',
  ],
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  alternates: { canonical: '/' },
  formatDetection: { telephone: false, email: false, address: false },
  icons: { icon: '/favicon.svg' },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
  },
  openGraph: {
    title: 'LeOui.net, organisez votre mariage avec élégance',
    description: DEFAULT_DESCRIPTION,
    url: '/',
    siteName: SITE_NAME,
    locale: 'fr_FR',
    type: 'website',
    images: [{ url: DEFAULT_OG_IMAGE, alt: 'LeOui.net, la plateforme du mariage', ...OG_IMAGE_SIZE }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LeOui.net, organisez votre mariage avec élégance',
    description: DEFAULT_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
};

const siteJsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: absoluteUrl('/favicon.svg'),
    description: DEFAULT_DESCRIPTION,
    areaServed: 'FR',
    telephone: SITE_PHONE,
    contactPoint: { '@type': 'ContactPoint', telephone: SITE_PHONE, contactType: 'customer service', areaServed: 'FR', availableLanguage: 'fr' },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: 'fr-FR',
    publisher: { '@id': `${SITE_URL}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/prestataires-mariage?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={`${dmSans.variable} ${cormorant.variable}`}>
      <body className="font-sans antialiased bg-white text-charcoal-900">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(siteJsonLd) }} />
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
