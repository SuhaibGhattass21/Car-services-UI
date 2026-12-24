import { expect, test } from '@playwright/test';
import { asRole, expectHealthy, setLook } from './helpers';

/** A phone: the one button is there, nothing scrolls sideways, and in Arabic as well. */
for (const locale of ['en', 'ar'] as const) {
  test(`my time fits a phone and shows the check-in button (${locale})`, async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 375, height: 740 });
    await setLook(page, baseURL!, { locale, theme: 'light' });
    await asRole(page, baseURL!, 'CS');
    await page.goto('/me');
    const button = page.getByRole('button', {
      name: locale === 'en' ? 'Check in' : 'تسجيل الحضور',
      exact: true,
    });
    await expect(button).toBeVisible();
    await expectHealthy(page);
    await button.click();
    await expect(page.getByRole('status').filter({ hasText: /.+/ }).first()).toBeVisible();
  });
}
