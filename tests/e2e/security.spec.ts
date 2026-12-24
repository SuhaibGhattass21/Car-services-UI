import { execSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { asRole, setLook } from './helpers';

/** Run against the production build the web server starts: headers are what a real deployment sends. */
test('every page carries the security headers, with a fresh nonce each time', async ({ page, baseURL }) => {
  await asRole(page, baseURL!, 'SA');
  const nonces = new Set<string>();
  for (const path of ['/sign-in', '/work', '/identity']) {
    const res = await page.request.get(`${baseURL}${path}`);
    const h = res.headers();
    const csp = h['content-security-policy']!;
    expect(csp, path).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("connect-src 'self'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/);
    expect(h['x-frame-options']).toBe('DENY');
    expect(h['x-content-type-options']).toBe('nosniff');
    expect(h['referrer-policy']).toBe('no-referrer');
    expect(h['permissions-policy']).toContain('geolocation=()');
    expect(h['permissions-policy']).toContain('camera=()');
    expect(h['x-powered-by']).toBeUndefined();
    const nonce = /'nonce-([^']+)'/.exec(csp)![1]!;
    nonces.add(nonce);
    expect(await res.text(), 'the page carries that nonce on its scripts').toContain(`nonce="${nonce}"`);
  }
  expect(nonces.size).toBe(3);
});

test('no page breaks the policy: no violation on the pages that use maps, charts, dialogs and the worker', async ({
  page,
  baseURL,
}) => {
  await setLook(page, baseURL!, { locale: 'en', theme: 'light' });
  await asRole(page, baseURL!, 'SA');
  await page.addInitScript(() => {
    (window as unknown as { __csp: string[] }).__csp = [];
    document.addEventListener('securitypolicyviolation', (e) =>
      (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`),
    );
  });
  for (const path of [
    '/identity',
    '/work',
    '/map',
    '/settings/districts',
    '/reports/funnel',
    '/jobs',
    '/finance/payments',
    '/quality',
    '/workshop',
  ]) {
    await page.goto(path);
    await page.waitForLoadState('load');
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp), path).toEqual([]);
  }
});

test('the console never prints a phone number or a coordinate', async ({ page, baseURL }) => {
  const lines: string[] = [];
  page.on('console', (m) => lines.push(m.text()));
  await asRole(page, baseURL!, 'CS');
  for (const path of ['/customers', '/customers/00000000-0000-4000-8000-000000035001', '/requests', '/map']) {
    await page.goto(path);
    await page.waitForTimeout(500);
  }
  expect(
    lines.filter((l) => /\+?20\d{9,10}|\b0?1[0125]\d{8}\b|"lat"|"lon"|\b3[01]\.\d{3,}\b/.test(l)),
  ).toEqual([]);
});

/** A real production bundle: the mock flag off, built into its own folder, searched for anything that mocks the API. */
test('the production bundle contains no mock code', async () => {
  test.setTimeout(600_000);
  execSync('pnpm exec next build', {
    stdio: 'pipe',
    env: { ...process.env, NEXT_DIST_DIR: '.next-prod', NEXT_PUBLIC_API_MOCK: '' },
    timeout: 540_000,
  });
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((f) =>
      statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)],
    );
  // The proxy's manifest names its own excluded paths, one of which is the worker file: that is not mock code.
  const files = walk('.next-prod/static').filter(
    (f) => f.endsWith('.js') && !f.endsWith('_clientMiddlewareManifest.js'),
  );
  expect(files.length).toBeGreaterThan(10);
  const hits = files.filter((f) => {
    const text = readFileSync(f, 'utf8');
    return (
      text.includes('setupWorker') ||
      text.includes('*/api/v1/') ||
      text.includes('mockServiceWorker') ||
      text.includes('@/mocks')
    );
  });
  expect(hits).toEqual([]);
});
