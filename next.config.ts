import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin({
  requestConfig: './src/shared/i18n/request.ts',
  // The build reads the message syntax ahead of time, so no page loads the 12KB reader. Every message is a string:
  // no lists and no `t.raw`.
  experimental: {
    messages: { path: './src/messages', format: 'json', locales: ['ar', 'en'], precompile: true },
  },
});

// With no backend set, `pnpm dev` shows the sample company, so nobody starts on an error because a file was not copied.
// A build never does that by itself: a demo build says NEXT_PUBLIC_API_MOCK=1.
const developing = process.env.NODE_ENV === 'development' && !process.env.API_ORIGIN;
const demo = process.env.NEXT_PUBLIC_API_MOCK ?? (developing ? '1' : '');

const config: NextConfig = {
  env: { NEXT_PUBLIC_API_MOCK: demo },
  // A second build in its own folder lets the security test look at a real production bundle (task 13.3).
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  typedRoutes: true,
  experimental: {
    // Every page is made on demand (the language and theme are cookies), so a page just visited is kept for 30 seconds:
    // going back to it is instant. The data on it comes from the API and has its own refresh. The language switch
    // calls `router.refresh()`, which clears this cache.
    staleTimes: { dynamic: 30, static: 180 },
  },
  poweredByHeader: false,
  // Same-origin proxy: the staff cookie and CSRF token never cross origins.
  async rewrites() {
    const origin = process.env.API_ORIGIN;
    return origin ? [{ source: '/api/v1/:path*', destination: `${origin}/api/v1/:path*` }] : [];
  },
};

export default withNextIntl(config);
