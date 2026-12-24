import { expect, test } from '@playwright/test';
import { asRole, setLook } from './helpers';
import { pages } from './pages';

/**
 * Touch and pointer targets (WCAG 2.5.8): every control is at least 24px, and the primary button of a page at least
 * 40px. Zoom (1.4.4 and 1.4.10): at 200% (a 720px-wide window) nothing scrolls sideways. One look each: the rules
 * do not change with language or theme, and `pages.spec.ts` already walks every look.
 */
const controls =
  'button, [role="button"], [role="radio"], [role="checkbox"], [role="switch"], [role="tab"], input:not([type="hidden"]), select, textarea, summary';

for (const { path, as } of pages) {
  test(`${path} has large enough targets and fits at 200% zoom`, async ({ page, baseURL }) => {
    await setLook(page, baseURL!, { locale: 'en', theme: 'light' });
    await asRole(page, baseURL!, ...as);
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    const small = await page.evaluate((sel) => {
      const bad: string[] = [];
      for (const el of document.querySelectorAll<HTMLElement>(sel)) {
        const r = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        if (r.width === 0 || r.height === 0 || style.visibility === 'hidden' || style.display === 'none')
          continue;
        // a clipped screen-reader-only control (the file input behind a drop zone) is not a target
        if (r.width <= 1 || r.height <= 1) continue;
        // a native control wrapped by its own larger label is operated through the label
        const wrap = el.closest('label');
        const box = wrap ? wrap.getBoundingClientRect() : r;
        if (box.width < 24 || box.height < 24)
          bad.push(
            `${el.tagName} ${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30)} ${Math.round(box.width)}x${Math.round(box.height)}`,
          );
      }
      return bad;
    }, controls);
    expect(small).toEqual([]);

    const primary = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('button.bg-action')]
        .filter((b) => b.getBoundingClientRect().height > 0 && b.getBoundingClientRect().height < 40)
        .map((b) => `${b.textContent?.trim()} ${Math.round(b.getBoundingClientRect().height)}`),
    );
    expect(primary).toEqual([]);

    await page.setViewportSize({ width: 720, height: 450 });
    await page.waitForTimeout(150);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
