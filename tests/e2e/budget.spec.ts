import { expect, test, type Page } from '@playwright/test';
import { gzipSync } from 'node:zlib';
import { asRole, setLook } from './helpers';
import { pages } from './pages';

/**
 * The speed budgets (task 13.2, OP-06). The card asks for 220KB of compressed first-load script per route. The portal
 * is above that today: react-dom and the Next runtime alone are about 115KB, and a signed-in page adds forms, the
 * query layer, translations and menus. So the test holds each class of route to the ceiling it has now, and prints the
 * distance to the card's target; lowering a ceiling is how progress is kept. See docs/handoff/owner-decisions.md D6.
 */
const TARGET_KB = 220;
const ceilingKb = (path: string) =>
  /^\/(map|settings\/districts)/.test(path)
    ? 560
    : /^\/reports/.test(path)
      ? 380
      : /^\/(work|approvals|settings\/(forms|lists))/.test(path)
        ? 310
        : 265;

/** The mock service worker and its handlers are not part of the product: leave them out of the weight. */
const isMock = (text: string) =>
  text.includes('*/api/v1/') || text.includes('setupWorker') || text.includes('mockServiceWorker');

const scriptWeight = async (page: Page, baseURL: string, path: string) => {
  const sizes = new Map<string, number>();
  page.on('response', async (r) => {
    if (r.request().resourceType() !== 'script' || !r.url().startsWith(baseURL)) return;
    const body = await r.body().catch(() => Buffer.alloc(0));
    if (!isMock(body.toString('utf8'))) sizes.set(new URL(r.url()).pathname, gzipSync(body).length);
  });
  await page.goto(path);
  await page.waitForLoadState('load');
  await page.waitForTimeout(800);
  const inHtml = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLScriptElement>('script[src]')].map((s) => new URL(s.src).pathname),
  );
  return inHtml.reduce((n, p) => n + (sizes.get(p) ?? 0), 0) / 1024;
};

for (const { path, as } of pages.filter(
  (p) => !p.path.includes('#') && !/^\/(sign-in|recover|activate|reset)/.test(p.path),
))
  test(`first-load script of ${path} stays within its ceiling`, async ({ page, baseURL }) => {
    await setLook(page, baseURL!, { locale: 'en', theme: 'light' });
    await asRole(page, baseURL!, ...as);
    const kb = await scriptWeight(page, baseURL!, path);
    test.info().annotations.push({
      type: 'distance to the 220KB target',
      description: `${Math.round(kb - TARGET_KB)}KB`,
    });
    expect(
      Math.round(kb),
      `${path}: ${Math.round(kb)}KB gzip against a ceiling of ${ceilingKb(path)}KB (target ${TARGET_KB}KB)`,
    ).toBeLessThanOrEqual(ceilingKb(path));
  });

test('a queue of 200 rows scrolls without long tasks', async ({ page, baseURL }) => {
  await setLook(page, baseURL!, { locale: 'en', theme: 'light' });
  await asRole(page, baseURL!, 'Ops');
  await page.context().addCookies([{ name: 'mock-rows', value: '200', url: baseURL! }]);
  await page.addInitScript(() => {
    (window as unknown as { __long: number[] }).__long = [];
    new PerformanceObserver((list) =>
      list.getEntries().forEach((e) => (window as unknown as { __long: number[] }).__long.push(e.duration)),
    ).observe({ type: 'longtask', buffered: true });
  });
  await page.goto('/jobs');
  await expect(page.getByRole('row')).toHaveCount(201, { timeout: 20_000 });
  await page.evaluate(() => (window as unknown as { __long: number[] }).__long.splice(0));
  for (let y = 0; y <= 12_000; y += 600) {
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(30);
  }
  const long = await page.evaluate(() => (window as unknown as { __long: number[] }).__long);
  expect(
    long.filter((d) => d >= 200),
    `long tasks while scrolling: ${long.map(Math.round).join(', ')}`,
  ).toEqual([]);
});

/** `refetchInterval` is 15 seconds for a queue. A visible query asks at most once per interval; a hidden tab asks never. */
test('a visible queue asks at most once per interval and a hidden tab not at all', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(120_000);
  await setLook(page, baseURL!, { locale: 'en', theme: 'light' });
  await asRole(page, baseURL!, 'Finance');
  let asked = 0;
  page.on('request', (r) => {
    if (r.method() === 'GET' && new URL(r.url()).pathname.endsWith('/api/v1/payments')) asked += 1;
  });
  await page.goto('/finance/payments');
  await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
  await page.waitForTimeout(500);
  const first = asked;
  expect(first).toBeGreaterThan(0);
  await page.waitForTimeout(16_000);
  expect(asked - first, 'requests in one 15 second interval').toBeLessThanOrEqual(1);

  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const before = asked;
  await page.waitForTimeout(32_000);
  expect(asked - before, 'requests while the tab is hidden').toBe(0);
});
