import { type NextRequest, NextResponse } from 'next/server';

/**
 * Security headers on every page (task 13.3). A fresh nonce per request lets the page's own scripts run and nothing
 * injected (`strict-dynamic`). The API is the same origin, so `connect-src 'self'` is all the data needs; the map's
 * style and tiles come from the one origin named in `NEXT_PUBLIC_MAP_STYLE`, if there is one.
 * Inline `style` attributes (positions of bars and marks) need `style-src-attr`; no inline style element is allowed
 * without the nonce.
 */
const mapOrigin = () => {
  try {
    return process.env.NEXT_PUBLIC_MAP_STYLE ? new URL(process.env.NEXT_PUBLIC_MAP_STYLE).origin : '';
  } catch {
    return '';
  }
};

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const dev = process.env.NODE_ENV === 'development';
  const map = mapOrigin();
  const csp = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? ` 'unsafe-eval'` : ''}`,
    // A nonce switches 'unsafe-inline' off, and the development server writes its styles inline.
    dev ? `style-src 'self' 'unsafe-inline'` : `style-src 'self' 'nonce-${nonce}'`,
    `style-src-attr 'unsafe-inline'`,
    `img-src 'self' blob: data:${map ? ` ${map}` : ''}`,
    `font-src 'self' data:`,
    `connect-src 'self'${map ? ` ${map}` : ''}${dev ? ' ws:' : ''}`,
    `worker-src 'self' blob:`,
    `media-src 'self' blob:`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    ...(dev ? [] : ['upgrade-insecure-requests']),
  ].join('; ');

  const headers = new Headers(request.headers);
  headers.set('x-nonce', nonce);
  headers.set('Content-Security-Policy', csp);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set('Content-Security-Policy', csp);
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'no-referrer');
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  );
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  if (!dev) response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains');
  return response;
}

export const config = {
  matcher: [
    {
      source: '/((?!_next/static|_next/image|favicon.ico|mockServiceWorker.js|brand/|art/|demo/).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
