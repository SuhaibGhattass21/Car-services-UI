import { expect, type Page, test } from '@playwright/test';
import { roles } from '../../src/domain/roles';
import { asRole, setLook } from './helpers';
import { pages } from './pages';

const work = '00000000-0000-4000-8000-000000023003';
const feedback = `/work-orders/${work}/feedback`;
const readers = ['Ops', 'OpsManager', 'SA'];
const writers = ['Workshop', 'Technical'];
const secretPhone = '+201009998877';
const costBasis = '1,500.00';

// Every portal page except the signed-out ones, the gallery and the settings screens (none of which show work orders).
const paths = [
  ...new Set([
    ...pages
      .map((p) => p.path.split('#')[0]!)
      .filter((p) => !/^\/(sign-in|recover|activate|reset|identity|settings|account)/.test(p)),
    feedback,
  ]),
];

/** A workshop user writes feedback carrying a marker, in this browser context. */
async function writeMarker(page: Page, baseURL: string) {
  const marker = `MARKER-${Date.now()}`;
  await setLook(page, baseURL, { locale: 'en', theme: 'light' });
  await asRole(page, baseURL, 'Workshop');
  await page.goto(feedback);
  await page
    .getByLabel(/Findings/)
    .first()
    .fill(`The bay lift is faulty ${marker}`);
  await page.getByRole('button', { name: /Send feedback/ }).click();
  await expect(
    page
      .getByRole('status')
      .filter({ hasText: /Feedback sent/ })
      .first(),
  ).toBeVisible();
  return marker;
}

/**
 * R-12: workshop feedback is read by Operations Manager, Operations and Super Admin only. R-11 and R-23: no cost basis
 * for anyone but Finance, and no phone number anywhere without its own request. Each role that may not read the
 * feedback walks every page: the marker is not on a page and not in any API answer.
 */
for (const role of roles.filter((r) => !readers.includes(r) && !writers.includes(r)))
  test(`${role} never sees workshop feedback, a phone number or, unless Finance, a cost basis`, async ({
    page,
    baseURL,
  }) => {
    test.setTimeout(420_000);
    const marker = await writeMarker(page, baseURL!);
    const answers: { url: string; body: string }[] = [];
    page.on('response', async (r) => {
      if (r.url().includes('/api/v1/')) answers.push({ url: r.url(), body: await r.text().catch(() => '') });
    });
    await asRole(page, baseURL!, role);
    for (const path of paths) {
      await page.goto(path);
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(200);
      const text = await page.locator('body').innerText();
      expect(text, `${role} on ${path}`).not.toContain(marker);
      expect(text, `${role} on ${path}: phone`).not.toContain(secretPhone);
      if (/quotes/.test(path) && !role.startsWith('Finance'))
        expect(text, `${role} on ${path}: cost`).not.toContain(costBasis);
    }
    expect(
      answers.filter((a) => a.body.includes(marker)).map((a) => a.url),
      `${role}: API answers`,
    ).toEqual([]);
    expect(
      answers.filter((a) => a.body.includes(secretPhone)).map((a) => a.url),
      `${role}: phone in answers`,
    ).toEqual([]);
  });

test('the roles that may read workshop feedback see it on its restricted page', async ({ page, baseURL }) => {
  test.setTimeout(120_000);
  const marker = await writeMarker(page, baseURL!);
  for (const role of readers) {
    await asRole(page, baseURL!, role);
    await page.goto(feedback);
    await expect(page.getByRole('region', { name: /Restricted/ })).toContainText(marker);
  }
});

test('no page puts a phone number or a coordinate in its address or in browser storage', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(120_000);
  await setLook(page, baseURL!, { locale: 'en', theme: 'light' });
  await asRole(page, baseURL!, 'CS');
  await page.goto('/customers/00000000-0000-4000-8000-000000035001');
  await page.getByRole('button', { name: 'Show phone number' }).click();
  await expect(page.getByText(secretPhone)).toBeVisible();
  expect(page.url()).not.toMatch(/\+?20\d{9,10}|lat=|lon=/);
  const kept = await page.evaluate(
    () =>
      JSON.stringify([...Object.entries(localStorage), ...Object.entries(sessionStorage)]) + document.cookie,
  );
  expect(kept).not.toContain(secretPhone);
  expect(kept).not.toMatch(/"lat"|"lon"/);
});
