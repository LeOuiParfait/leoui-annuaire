const PRIVATE = [
  '/gestion-627394ec/:path*',
  '/espace-client/:path*',
  '/espace-couple/:path*',
  '/espace-prestataire/:path*',
  '/dashboard/:path*',
  '/app/:path*',
  '/avis/:path*',
  '/livre-or/:path*',
  '/planning-jour-j/:path*',
  '/playlist/:path*',
  '/loaders',
  '/reset-password',
  '/occasions-mariage/connexion',
  '/occasions-mariage/inscription',
  '/occasions-mariage/deposer-une-annonce',
  '/occasions-mariage/modifier-annonce/:path*',
  '/occasions-mariage/achat/:path*',
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NEXT_DIST_DIR || '.next',
  poweredByHeader: false,
  compress: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.pexels.com',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  async redirects() {
    return [
      { source: '/vendors', destination: '/prestataires-mariage', permanent: true },
      { source: '/vendors/join', destination: '/devenir-prestataire', permanent: true },
      { source: '/espace-client/:path*', destination: '/espace-couple/:path*', permanent: true },
      { source: '/espace-client', destination: '/espace-couple', permanent: true },
      { source: '/market/:path*', destination: '/occasions-mariage/:path*', permanent: true },
      { source: '/forgot-password', destination: '/reset-password', permanent: true },
    ];
  },
  async headers() {
    return [
      ...PRIVATE.map((source) => ({
        source,
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      })),
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};

export default nextConfig;
