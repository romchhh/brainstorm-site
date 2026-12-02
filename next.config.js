/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  reactStrictMode: true,
  trailingSlash: true,
  images: { unoptimized: true },
  serverExternalPackages: ['better-sqlite3', 'sharp'],
  transpilePackages: [],
  eslint: {
    // Run `npm run lint` in CI; skips duplicate work during `next build`.
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  experimental: {
    optimizePackageImports: ['react', 'react-dom', 'next/image', 'next/link'],
    // Large multipart uploads (admin/eco media) — same idea as HomeHub
    serverActions: {
      bodySizeLimit: '50mb',
    },
  },
  // leaflet.markercluster@1.x expects a free global `L` (not an ESM import)
  webpack: (config, { webpack }) => {
    config.plugins.push(
      new webpack.ProvidePlugin({
        L: 'leaflet',
      }),
    );
    return config;
  },
  compiler: {
    removeConsole:
      process.env.NODE_ENV === 'production'
        ? {
            exclude: ['error', 'warn'],
          }
        : false,
  },
  async rewrites() {
    // Google OAuth redirect URI registered as /api/v1/auth/google/callback
    // Auth.js expects /api/auth/callback/google — map them together.
    return [
      {
        source: '/api/v1/auth/google/callback',
        destination: '/api/auth/callback/google',
      },
      {
        source: '/api/v1/auth/google/callback/',
        destination: '/api/auth/callback/google/',
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
      {
        source: '/llms.txt',
        headers: [{ key: 'Content-Type', value: 'text/plain; charset=utf-8' }],
      },
      {
        source: '/llms-full.txt',
        headers: [{ key: 'Content-Type', value: 'text/plain; charset=utf-8' }],
      },
      {
        source: '/:path*.jpg',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }],
      },
      {
        source: '/:path*.webp',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }],
      },
      {
        source: '/api/media/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
  },
};

module.exports = nextConfig;
