import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export const looks = (['ar', 'en'] as const).flatMap((locale) =>
  (['light', 'dark'] as const).map((theme) => ({ locale, theme, name: `${locale}-${theme}` })),
);

export async function setLook(
  page: Page,
  baseURL: string,
  { locale, theme }: { locale: string; theme: string },
) {
  await page.context().addCookies([
    { name: 'locale', value: locale, url: baseURL },
    { name: 'theme', value: theme, url: baseURL },
  ]);
}

/** Run on every screen, in every look: no WCAG A/AA violation and no sideways scroll. */
export async function expectHealthy(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

/** Sign in as one or more portal roles. 'none' is signed out. */
export const asRole = (page: Page, baseURL: string, ...roles: string[]) =>
  page
    .context()
    .addCookies([{ name: 'mock-roles', value: encodeURIComponent(roles.join(',')), url: baseURL }]);
