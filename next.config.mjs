const PRIVATE = [
  '/admin/:path*',
  '/espace-client/:path*',
  '/espace-prestataire/:path*',
  '/dashboard/:path*',
  '/app/:path*',
  '/avis/:path*',
  '/livre-or/:path*',
  '/planning-jour-j/:path*',
  '/playlist/:path*',
  '/loaders',
  '/market/connexion',
  '/market/inscription',
  '/market/deposer-une-annonce',
  '/market/modifier-annonce/:path*',
  '/market/achat/:path*',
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
    return [{ source: '/vendors', destination: '/prestataires-mariage', permanent: true }];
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
