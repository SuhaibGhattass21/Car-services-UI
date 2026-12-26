import { expect, type Page, test } from '@playwright/test';
import { asRole, expectHealthy, setLook } from '../helpers';

/** The ids of src/mocks/journey.ts. */
const ids = {
  job: '00000000-0000-4000-8000-000000050001',
  work: '00000000-0000-4000-8000-000000050003',
  payment: '00000000-0000-4000-8000-000000050004',
  invoice: '00000000-0000-4000-8000-000000050008',
  qcTemplate: '00000000-0000-4000-8000-000000031001',
};

const looks = [
  { locale: 'en', theme: 'light' },
  { locale: 'ar', theme: 'dark' },
] as const;

const en = {
  verifyRow: 'Review',
  verify: 'Verify payment',
  closeList: 'Closing list',
  template: 'Quality form',
  load: 'Load the checklist',
  send: 'Send the check',
  decide: 'Decide',
  pass: 'Pass',
  pickHeading: 'Choose what to invoice',
  create: 'Create the draft',
  issue: 'Issue',
  close: 'Close',
  release: 'Release',
  allocate: 'Allocate',
  typed: /Amount to allocate/,
  blockers: 'Quality',
  more: 'More actions',
};
const ar: typeof en = {
  verifyRow: 'مراجعة',
  verify: 'التحقق من الدفعة',
  closeList: 'قائمة الإغلاق',
  template: 'نموذج الجودة',
  load: 'تحميل قائمة الفحص',
  send: 'إرسال الفحص',
  decide: 'قرار',
  pass: 'نجاح',
  pickHeading: 'اختر ما تفوتره',
  create: 'إنشاء المسودة',
  issue: 'إصدار',
  close: 'إغلاق',
  release: 'تسليم',
  allocate: 'تخصيص',
  typed: /المبلغ المراد تخصيصه/,
  blockers: 'الجودة',
  more: 'إجراءات أخرى',
};
const words = { en, ar };

const go = async (page: Page, baseURL: string, role: string, path: string) => {
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await asRole(page, baseURL, role);
  await page.goto(path);
  await expect(page.getByRole('heading').first()).toBeVisible();
};
const head = (page: Page, name: string) => page.locator('header').getByRole('button', { name, exact: true });
const confirm = (page: Page, name: string | RegExp) =>
  page
    .getByRole('dialog')
    .getByRole('button', { name, exact: typeof name === 'string' })
    .last();

for (const look of looks) {
  test(`roadside job from verified deposit to closed, then the refusals (${look.locale}-${look.theme})`, async ({
    page,
    baseURL,
  }) => {
    test.setTimeout(240_000);
    const w = words[look.locale];
    await setLook(page, baseURL!, look);
    await page.context().addCookies([{ name: 'mock-journey', value: '1', url: baseURL! }]);

    // Refusal 1: closing now is refused, and every blocker is listed at once (quality and money).
    await go(page, baseURL!, 'Ops', `/jobs/${ids.job}`);
    await expect(page.getByRole('heading', { name: w.closeList as string })).toBeVisible();
    await head(page, w.release).click();
    await confirm(page, w.release as string).click();
    await expect(head(page, w.close)).toBeVisible();
    await head(page, w.close).click();
    await confirm(page, w.close as string).click();
    const alert = page.getByRole('dialog').getByRole('alert');
    await expect(alert.getByRole('listitem')).toHaveCount(2);
    await page.keyboard.press('Escape');

    // Deposit verified by Finance.
    await go(page, baseURL!, 'Finance', '/finance/payments');
    await page
      .getByRole('button', { name: w.verifyRow as string })
      .first()
      .click();
    await page
      .getByRole('button', { name: w.verify as string, exact: true })
      .first()
      .click();
    await confirm(page, w.verify as string).click();
    await expect(page.getByRole('status').filter({ hasText: /.+/ }).first()).toBeVisible();

    // Quality: the checklist answered by keyboard, sent by QC, decided by the QCManager.
    await go(page, baseURL!, 'QC', `/quality/${ids.work}`);
    await page.getByRole('combobox', { name: w.template }).fill(ids.qcTemplate);
    await page.getByRole('button', { name: w.load }).click();
    const groups = page.getByRole('radiogroup');
    await expect(groups).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      await groups.nth(i).focus();
      await page.keyboard.press('p');
    }
    await page.getByRole('button', { name: w.send as string, exact: true }).click();
    await confirm(page, w.send as string).click();
    await go(page, baseURL!, 'QCManager,QC', `/quality/${ids.work}`);
    await page.getByRole('button', { name: w.decide as string, exact: true }).click();
    await confirm(page, w.pass as string).click();
    await expect(page.getByRole('status').filter({ hasText: /.+/ }).first()).toBeVisible();

    // Invoice: drafted from the accepted charge, issued, then paid by allocation.
    await go(page, baseURL!, 'Finance', `/jobs/${ids.job}/money`);
    await page.getByRole('checkbox').first().check();
    await page.getByRole('button', { name: w.create as string, exact: true }).click();
    await confirm(page, w.create as string).click();
    await go(page, baseURL!, 'Finance', `/finance/invoices/${ids.invoice}`);
    await head(page, w.issue).click();
    await confirm(page, w.issue as string).click();
    await go(page, baseURL!, 'Finance', `/finance/payments/${ids.payment}`);
    await page.getByLabel(w.typed).first().fill('1500');
    await page
      .getByRole('button', { name: w.allocate as string, exact: true })
      .first()
      .click();
    await confirm(page, w.allocate as string).click();
    await expectHealthy(page);

    // Closed by Operations.
    await go(page, baseURL!, 'Ops', `/jobs/${ids.job}`);
    await head(page, w.close).click();
    await confirm(page, w.close as string).click();
    await expect(head(page, w.close)).toHaveCount(0);
    await expectHealthy(page);
  });
}

test('refusals: money cannot be allocated before the deposit is verified, and a failed check leads to a corrective order and blocks closing', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(120_000);
  const w = words.en;
  await setLook(page, baseURL!, { locale: 'en', theme: 'light' });
  await page.context().addCookies([{ name: 'mock-journey', value: '1', url: baseURL! }]);

  await go(page, baseURL!, 'Finance', `/finance/payments/${ids.payment}`);
  await expect(page.getByText('Only a verified payment can be allocated.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Allocate', exact: true })).toHaveCount(0);

  await go(page, baseURL!, 'QC', `/quality/${ids.work}`);
  await page.getByRole('combobox', { name: w.template }).fill(ids.qcTemplate);
  await page.getByRole('button', { name: w.load }).click();
  const groups = page.getByRole('radiogroup');
  await expect(groups).toHaveCount(3);
  await groups.nth(0).focus();
  await page.keyboard.press('f');
  await groups.nth(1).focus();
  await page.keyboard.press('p');
  await groups.nth(2).focus();
  await page.keyboard.press('p');
  await expect(page.getByRole('button', { name: w.send, exact: true })).toBeDisabled();
  await page.getByLabel(/What is wrong/).fill('Pedal sinks under load');
  await page.getByRole('button', { name: w.send, exact: true }).click();
  await confirm(page, w.send).click();

  await go(page, baseURL!, 'QCManager,QC', `/quality/${ids.work}`);
  await page.getByRole('button', { name: w.decide, exact: true }).click();
  await page.getByRole('dialog').getByRole('combobox').selectOption('fail');
  await confirm(page, 'Fail').click();
  await go(page, baseURL!, 'QCManager,QC', `/quality/${ids.work}`);
  await page.getByRole('button', { name: 'Show what was created' }).click();
  await expect(page.getByText('Corrective work order', { exact: false })).toBeVisible();
  await expect(page.getByText('Task for Operations', { exact: false })).toBeVisible();

  await go(page, baseURL!, 'Ops', `/jobs/${ids.job}`);
  await head(page, w.release).click();
  await confirm(page, w.release).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(head(page, w.close)).toBeVisible();
  await head(page, w.close).click();
  await confirm(page, w.close).click();
  await expect(page.getByRole('dialog').getByRole('alert').getByRole('listitem')).toHaveCount(2);
});
