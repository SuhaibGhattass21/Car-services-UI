import { expect, type Locator, type Page, test } from '@playwright/test';
import { asRole, expectHealthy, setLook } from './helpers';

/** The ids of src/mocks/journey.ts. */
const ids = {
  job: '00000000-0000-4000-8000-000000050001',
  work: '00000000-0000-4000-8000-000000050003',
  payment: '00000000-0000-4000-8000-000000050004',
  invoice: '00000000-0000-4000-8000-000000050008',
  qcTemplate: '00000000-0000-4000-8000-000000031001',
};

/** Reach a control with the keyboard alone: focus it, then press the key a person would press. */
const press = async (page: Page, target: Locator, key = 'Enter') => {
  await expect(target).toBeVisible();
  await target.focus();
  await expect(target).toBeFocused();
  await page.keyboard.press(key);
};
const type = async (page: Page, target: Locator, text: string) => {
  await target.focus();
  await page.keyboard.type(text);
};
const go = async (page: Page, baseURL: string, role: string, path: string) => {
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await asRole(page, baseURL, role);
  await page.goto(path);
  await expect(page.getByRole('heading').first()).toBeVisible();
};
const head = (page: Page, name: string) => page.locator('header').getByRole('button', { name, exact: true });
const confirm = (page: Page, name: string) =>
  page.getByRole('dialog').getByRole('button', { name, exact: true }).last();

/** An open dialog keeps focus inside it, has a name, and is clean for axe; Escape closes it and gives focus back. */
const checkDialog = async (page: Page, opener: Locator) => {
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleName(/.+/);
  await expectHealthy(page);
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
};

for (const look of [
  {
    locale: 'en',
    theme: 'light',
    words: {
      release: 'Release',
      close: 'Close',
      verifyRow: 'Review',
      verify: 'Verify payment',
      template: /^Quality form/,
      load: 'Load the checklist',
      send: 'Send the check',
      decide: 'Decide',
      pass: 'Pass',
      create: 'Create the draft',
      issue: 'Issue',
      allocate: 'Allocate',
      typed: /Amount to allocate/,
    },
  },
  {
    locale: 'ar',
    theme: 'dark',
    words: {
      release: 'تسليم',
      close: 'إغلاق',
      verifyRow: 'مراجعة',
      verify: 'التحقق من الدفعة',
      template: /^نموذج الجودة/,
      load: 'تحميل قائمة الفحص',
      send: 'إرسال الفحص',
      decide: 'قرار',
      pass: 'نجاح',
      create: 'إنشاء المسودة',
      issue: 'إصدار',
      allocate: 'تخصيص',
      typed: /المبلغ المراد تخصيصه/,
    },
  },
] as const) {
  test(`the roadside journey runs without a pointer, and every dialog it opens is clean (${look.locale}-${look.theme})`, async ({
    page,
    baseURL,
  }) => {
    test.setTimeout(300_000);
    const w = look.words;
    await setLook(page, baseURL!, look);
    await page.context().addCookies([{ name: 'mock-journey', value: '1', url: baseURL! }]);

    await go(page, baseURL!, 'Ops', `/jobs/${ids.job}`);
    await checkDialogFrom(page, head(page, w.release));
    await press(page, head(page, w.release));
    await press(page, confirm(page, w.release));
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await press(page, head(page, w.close));
    await press(page, confirm(page, w.close));
    await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();
    await expectHealthy(page);
    await page.keyboard.press('Escape');

    await go(page, baseURL!, 'Finance', '/finance/payments');
    await press(page, page.getByRole('button', { name: w.verifyRow }).first());
    await press(page, page.getByRole('button', { name: w.verify, exact: true }).first());
    await expect(page.getByRole('dialog').first()).toBeVisible();
    await expectHealthy(page);
    await press(page, confirm(page, w.verify));

    await go(page, baseURL!, 'QC', `/quality/${ids.work}`);
    await type(page, page.getByRole('combobox', { name: w.template }), ids.qcTemplate);
    await press(page, page.getByRole('button', { name: w.load }));
    const groups = page.getByRole('radiogroup');
    await expect(groups).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      await groups.nth(i).focus();
      await page.keyboard.press('p');
    }
    await press(page, page.getByRole('button', { name: w.send, exact: true }));
    await expectHealthy(page);
    await press(page, confirm(page, w.send));

    await go(page, baseURL!, 'QCManager,QC', `/quality/${ids.work}`);
    await press(page, page.getByRole('button', { name: w.decide, exact: true }));
    await expectHealthy(page);
    await press(page, confirm(page, w.pass));

    await go(page, baseURL!, 'Finance', `/jobs/${ids.job}/money`);
    await page.getByRole('checkbox').first().focus();
    await page.keyboard.press('Space');
    await press(page, page.getByRole('button', { name: w.create, exact: true }));
    await expectHealthy(page);
    await press(page, confirm(page, w.create));
    await go(page, baseURL!, 'Finance', `/finance/invoices/${ids.invoice}`);
    await press(page, head(page, w.issue));
    await expectHealthy(page);
    await press(page, confirm(page, w.issue));
    await go(page, baseURL!, 'Finance', `/finance/payments/${ids.payment}`);
    await type(page, page.getByLabel(w.typed).first(), '1500');
    await press(page, page.getByRole('button', { name: w.allocate, exact: true }).first());
    await expectHealthy(page);
    await press(page, confirm(page, w.allocate));

    await go(page, baseURL!, 'Ops', `/jobs/${ids.job}`);
    await press(page, head(page, w.close));
    await expectHealthy(page);
    await press(page, confirm(page, w.close));
    await expect(head(page, w.close)).toHaveCount(0);
  });
}

async function checkDialogFrom(page: Page, opener: Locator) {
  await press(page, opener);
  await checkDialog(page, opener);
}
