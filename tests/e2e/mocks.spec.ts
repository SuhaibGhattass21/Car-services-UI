import { expect, test } from '@playwright/test';
import { asRole } from './helpers';

test('the mock API answers in the browser and honours the chosen role', async ({ page, baseURL }) => {
  await asRole(page, baseURL!, 'Finance', 'FinanceManager');
  await page.goto('/identity');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const me = await page.evaluate(async () => (await fetch('/api/v1/auth/me')).json());
  expect(me.roles).toEqual(['Finance', 'FinanceManager']);
});
