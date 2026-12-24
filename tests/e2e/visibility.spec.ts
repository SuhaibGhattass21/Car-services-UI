import { expect, test } from '@playwright/test';
import { asRole, setLook } from './helpers';
import { pages } from './pages';

const work = '00000000-0000-4000-8000-000000023003';
const feedback = `/work-orders/${work}/feedback`;

/**
 * R-12: workshop feedback is read by Operations Manager, Operations and Super Admin only. Write a marker as a
 * workshop user, then look for it on every page, and in every API answer, of the roles that must never see it.
 */
test('workshop feedback appears on the restricted page and nowhere else', async ({ page, baseURL }) => {
  test.setTimeout(300_000);
  const marker = `MARKER-${Date.now()}`;
  const answers: { url: string; body: string }[] = [];
  page.on('response', async (r) => {
    if (!r.url().includes('/api/v1/')) return;
    answers.push({ url: r.url(), body: await r.text().catch(() => '') });
  });

  await setLook(page, baseURL!, { locale: 'en', theme: 'light' });
  await asRole(page, baseURL!, 'Workshop');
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

  // Every portal page except the signed-out ones, the gallery and the settings screens (none of which show work orders).
  const paths = [
    ...new Set([
      ...pages
        .map((p) => p.path.split('#')[0]!)
        .filter((p) => !/^\/(sign-in|recover|activate|reset|identity|settings|account)/.test(p)),
      feedback,
    ]),
  ];
  for (const role of ['CS', 'Finance', 'QC']) {
    await asRole(page, baseURL!, role);
    answers.length = 0;
    for (const path of paths) {
      await page.goto(path);
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(350);
      expect(await page.locator('body').innerText(), `${role} on ${path}`).not.toContain(marker);
    }
    expect(
      answers.filter((a) => a.body.includes(marker)).map((a) => a.url),
      `${role}: API answers`,
    ).toEqual([]);
  }

  for (const role of ['Ops', 'OpsManager', 'SA']) {
    await asRole(page, baseURL!, role);
    await page.goto(feedback);
    await expect(page.getByRole('region', { name: /Restricted/ })).toContainText(marker);
  }
});
