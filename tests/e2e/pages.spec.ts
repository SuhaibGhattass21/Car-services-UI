import { expect, test } from '@playwright/test';
import { asRole, expectHealthy, looks, setLook } from './helpers';

/** Every route of the portal, once, with a role that may open it. A new page adds one line here. */
const pages: { path: string; as: string[] }[] = [{ path: '/identity', as: ['SA'] }];

for (const { path, as } of pages)
  for (const look of looks)
    test(`${path} ${look.name}`, async ({ page, baseURL }) => {
      await setLook(page, baseURL!, look);
      await asRole(page, baseURL!, ...as);
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('dir', look.locale === 'ar' ? 'rtl' : 'ltr');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectHealthy(page);
      const file = path.slice(1).replaceAll('/', '-') || 'home';
      await page.screenshot({ path: `test-results/look/${file}-${look.name}.png`, fullPage: true });
    });

test('the theme is light until the person chooses, and the logo follows it', async ({ page, baseURL }) => {
  const wordmark = page.getByRole('img', { name: 'AutoServe' }).first().locator('path').last();
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/identity');
  await expect(wordmark).toHaveCSS('fill', 'rgb(7, 43, 73)');
  await setLook(page, baseURL!, { locale: 'en', theme: 'system' });
  await page.reload();
  await expect(wordmark).toHaveCSS('fill', 'rgb(234, 242, 248)');
});
