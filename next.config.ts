import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/shared/i18n/request.ts');

const config: NextConfig = {
  typedRoutes: true,
  poweredByHeader: false,
  // Same-origin proxy: the staff cookie and CSRF token never cross origins.
  async rewrites() {
    const origin = process.env.API_ORIGIN;
    return origin ? [{ source: '/api/v1/:path*', destination: `${origin}/api/v1/:path*` }] : [];
  },
};

export default withNextIntl(config);
