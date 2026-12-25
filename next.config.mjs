import { assertApiBase } from './scripts/api-base-check.mjs';

// A live (Vercel production) build with no server address, or a local one, would publish
// a shop that looks empty. Stop the build with the reason instead. Development and
// preview builds are not checked.
assertApiBase(process.env);

/** @type {import('next').NextConfig} */
const nextConfig = {
  // `output: 'export'` REMOVED (STORE_CONTRACT §2.1): Vercel runs the Next.js server
  // so the /store/** routes can be request-time SSR (PDP) + ISR (listing). Marketing
  // routes (/, /journal/**) stay statically rendered — no perf/Lighthouse regression.
  reactStrictMode: true,
  trailingSlash: true, // keep the existing URL shape (/store/, /store/<slug>/)
  // Storefront reuses the house <img>/Media.tsx pattern, so the Vercel image
  // optimizer is intentionally NOT engaged (no remotePatterns open-proxy). Backend
  // media is already AVIF/WebP at origin. Keeps the Cloudflare fallback trivial.
  images: { unoptimized: true },
  // Library page bodies are read from disk at request time (ISR).
  outputFileTracingIncludes: { '/**': ['./content/library/**'] },
  async headers() {
    return [
      {
        source: '/media/library/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }],
      },
    ];
  },
  async redirects() {
    return [
      // One hostname in the index: www is a duplicate of the apex.
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.organikaly.com' }],
        destination: 'https://organikaly.com/:path*',
        permanent: true,
      },
      ...['guides', 'benefits', 'compare', 'research', 'answers'].map((s) => ({
        source: `/${s}/`,
        destination: '/topics/',
        permanent: false,
      })),
    ];
  },
};

export default nextConfig;
