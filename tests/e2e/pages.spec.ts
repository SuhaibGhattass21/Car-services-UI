import { expect, test } from '@playwright/test';
import { asRole, expectHealthy, looks, setLook } from './helpers';

/** Every route of the portal, once, with a role that may open it. A new page adds one line here. */
const pages: { path: string; as: string[] }[] = [
  { path: '/identity', as: ['SA'] },
  { path: '/work', as: ['SA'] },
  { path: '/work/00000000-0000-4000-8000-000000005001', as: ['SA'] },
  { path: '/account', as: ['SA'] },
  { path: '/team', as: ['SA'] },
  { path: '/approvals', as: ['SA'] },
  { path: '/settings/lists', as: ['SA'] },
  { path: '/settings/forms', as: ['SA'] },
  { path: '/settings/policies', as: ['SA'] },
  { path: '/settings/services', as: ['SA'] },
  { path: '/settings/access', as: ['SA'] },
  { path: '/settings/districts', as: ['SA'] },
  { path: '/requests/emergency', as: ['CS'] },
  { path: '/requests', as: ['Ops'] },
  { path: '/jobs', as: ['Ops'] },
  { path: '/work-orders', as: ['Ops'] },
  { path: '/jobs/00000000-0000-4000-8000-000000020001/updates', as: ['Ops'] },
  { path: '/quotes', as: ['Finance'] },
  { path: '/quotes/publish', as: ['Ops'] },
  { path: '/quotes/00000000-0000-4000-8000-000000027001', as: ['Finance'] },
  { path: '/jobs/00000000-0000-4000-8000-000000020001/quotes', as: ['Finance'] },
  { path: '/work-orders/00000000-0000-4000-8000-000000023002/diagnosis', as: ['Technical'] },
  { path: '/work-orders/00000000-0000-4000-8000-000000023001', as: ['Ops'] },
  { path: '/jobs/00000000-0000-4000-8000-000000020001/work', as: ['Ops'] },
  { path: '/dispatch/teams', as: ['Ops'] },
  { path: '/dispatch', as: ['Ops'] },
  { path: '/jobs/00000000-0000-4000-8000-000000020001/tow', as: ['Ops'] },
  { path: '/map', as: ['Ops'] },
  { path: '/dispatch/fleet', as: ['Fleet'] },
  { path: '/dispatch/fleet/00000000-0000-4000-8000-000000009801', as: ['Fleet'] },
  { path: '/jobs/00000000-0000-4000-8000-000000020002', as: ['Ops'] },
  { path: '/requests/new', as: ['CS'] },
  { path: '/requests/appointments', as: ['Ops'] },
  { path: '/finance/payments', as: ['Finance'] },
  { path: '/requests/00000000-0000-4000-8000-000000010002/fees', as: ['Ops'] },
  { path: '/requests/00000000-0000-4000-8000-000000010004', as: ['Ops'] },
  { path: '/settings/access/people', as: ['SA'] },
  { path: '/settings/services/00000000-0000-4000-8000-000000008301', as: ['SA'] },
  { path: '/settings/policies/00000000-0000-4000-8000-000000008202', as: ['SA'] },
  { path: '/settings/forms/00000000-0000-4000-8000-000000008001', as: ['SA'] },
  { path: '/approvals/exceptions', as: ['SA'] },
  { path: '/sign-in', as: ['none'] },
  { path: '/recover', as: ['none'] },
  { path: '/activate#invitation=demo', as: ['none'] },
  { path: '/reset#recovery=demo', as: ['none'] },
];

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

test('signed out goes to sign-in and remembers where it was going', async ({ page, baseURL }) => {
  await asRole(page, baseURL!, 'none');
  await page.goto('/');
  await expect(page).toHaveURL(/\/sign-in\?next=%2F$/);
});

test('after signing in the person lands where they were going', async ({ page, baseURL }) => {
  await asRole(page, baseURL!, 'none');
  await page.goto('/');
  await expect(page).toHaveURL(/\/sign-in\?next=%2F$/);
  await page.getByLabel(/Login|اسم الدخول/).fill('ops');
  await page.getByLabel(/Password|كلمة المرور/).fill('pw');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('the shell fits at 1024px and the menu shows only the roles departments', async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await setLook(page, baseURL!, { locale: 'en', theme: 'light' });
  await asRole(page, baseURL!, 'Cashier');
  await page.goto('/');
  const menu = page.getByRole('navigation', { name: /Main menu|القائمة الرئيسية/ });
  await expect(menu.getByRole('link')).toHaveCount(3);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expectHealthy(page);
  await page.getByRole('button', { name: /Collapse the menu/ }).click();
  await expect(menu.getByRole('link').first()).toHaveAttribute('aria-label', /.+/);
});
