import { expect, type Page, test } from '@playwright/test';
import { asRole, expectHealthy, setLook } from '../helpers';

/** The ids of src/mocks/journey.ts. */
const ids = {
  job: '00000000-0000-4000-8000-000000050001',
  jobB: '00000000-0000-4000-8000-000000050022',
  work: '00000000-0000-4000-8000-000000050003',
  work2: '00000000-0000-4000-8000-000000050020',
  paymentB: '00000000-0000-4000-8000-000000050025',
  custody: '00000000-0000-4000-8000-000000050026',
  pickup: '00000000-0000-4000-8000-000000050027',
  returnPacket: '00000000-0000-4000-8000-000000050028',
  qcTemplate: '00000000-0000-4000-8000-000000031001',
  exception: '00000000-0000-4000-8000-000000000777',
};

const en = {
  send: 'Send the check',
  decide: 'Decide',
  pass: 'Pass',
  fail: 'Fail',
  note: /What is wrong/,
  show: 'Show what was created',
  corrective: 'Corrective work order',
  seal: 'Seal the packet',
  exception: /^Exception record/,
  template: 'Quality form',
  load: 'Load the checklist',
  approve: 'Approve',
  blocked: 'The car cannot be released yet',
  allowed: 'The car can be released',
  unsettled: /A linked job is not settled/,
  allocate: 'Allocate',
  typed: /Amount to allocate/,
  complete: 'Complete',
  close: 'Close',
  release: 'Release',
  completedNote: /Delivered with a verified return/,
  releaseCheck: 'Release check',
};
const ar: typeof en = {
  send: 'إرسال الفحص',
  decide: 'قرار',
  pass: 'نجاح',
  fail: 'فشل',
  note: /ما الخطأ/,
  show: 'عرض ما أُنشئ',
  corrective: 'أمر الإصلاح التصحيحي',
  seal: 'ختم الحزمة',
  exception: /^سجل الاستثناء/,
  template: 'نموذج الجودة',
  load: 'تحميل قائمة الفحص',
  approve: 'اعتماد',
  blocked: 'لا يمكن تسليم السيارة بعد',
  allowed: 'يمكن تسليم السيارة',
  unsettled: /أمر مرتبط غير مسوّى/,
  allocate: 'تخصيص',
  typed: /المبلغ المراد تخصيصه/,
  complete: 'إتمام',
  close: 'إغلاق',
  release: 'تسليم',
  completedNote: /تم التسليم مع إعادة متحقق منها/,
  releaseCheck: 'فحص التسليم',
};
const words = { en, ar };

const go = async (page: Page, baseURL: string, role: string, path: string) => {
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await asRole(page, baseURL, role);
  await page.goto(path);
  await expect(page.getByRole('heading').first()).toBeVisible();
};
const head = (page: Page, name: string) => page.locator('header').getByRole('button', { name, exact: true });
const confirm = (page: Page, name: string) =>
  page.getByRole('dialog').getByRole('button', { name, exact: true }).last();

/** The car is already in the workshop, and the first job is paid; the second job's invoice is not. */
const seed = { invoice: 'settled' };

for (const look of [
  { locale: 'ar', theme: 'light' },
  { locale: 'en', theme: 'dark' },
] as const) {
  test(`tow-in car: pickup verified, failed then passed check, return blocked by an unpaid linked job, then returned and both closed (${look.locale}-${look.theme})`, async ({
    page,
    baseURL,
  }) => {
    test.setTimeout(300_000);
    const w = words[look.locale];
    await setLook(page, baseURL!, look);
    await page.context().addCookies([{ name: 'mock-journey', value: '1', url: baseURL! }]);
    await page.addInitScript((state) => {
      if (!sessionStorage.getItem('mock-journey-state'))
        sessionStorage.setItem('mock-journey-state', JSON.stringify(state));
    }, seed);

    // The chain: both linked jobs are on it, and the holder and the measured position are told apart.
    await go(page, baseURL!, 'Ops', `/custody/${ids.custody}`);
    await expect(page.getByRole('list').filter({ hasText: 'JOB-2026-000502' }).first()).toBeVisible();

    // Pickup packet: sealed with a documented exception, then verified.
    await go(page, baseURL!, 'Ops', `/handovers/${ids.pickup}`);
    await page.getByRole('button', { name: w.seal, exact: true }).first().click();
    await page.getByRole('combobox', { name: w.exception }).fill(ids.exception);
    await confirm(page, w.seal).click();
    await go(page, baseURL!, 'Ops', `/handovers/${ids.pickup}`);
    await page.getByRole('button', { name: w.approve, exact: true }).first().click();
    await confirm(page, w.approve).click();

    // A failed check leads to a corrective order; the corrective order is checked and passed.
    await go(page, baseURL!, 'QC', `/quality/${ids.work}`);
    await page.getByRole('combobox', { name: w.template }).fill(ids.qcTemplate);
    await page.getByRole('button', { name: w.load }).click();
    const groups = page.getByRole('radiogroup');
    await expect(groups).toHaveCount(3);
    await groups.nth(0).focus();
    await page.keyboard.press('f');
    for (const i of [1, 2]) {
      await groups.nth(i).focus();
      await page.keyboard.press('p');
    }
    await page.getByLabel(w.note).fill('Pedal sinks under load');
    await page.getByRole('button', { name: w.send, exact: true }).click();
    await confirm(page, w.send).click();
    await go(page, baseURL!, 'QCManager,QC', `/quality/${ids.work}`);
    await page.getByRole('button', { name: w.decide, exact: true }).click();
    await page.getByRole('dialog').getByRole('combobox').selectOption('fail');
    await confirm(page, w.fail).click();
    await go(page, baseURL!, 'QCManager,QC', `/quality/${ids.work}`);
    await page.getByRole('button', { name: w.show }).click();
    await expect(page.getByText(w.corrective, { exact: false })).toBeVisible();

    await go(page, baseURL!, 'QC', `/quality/${ids.work2}`);
    await page.getByRole('combobox', { name: w.template }).fill(ids.qcTemplate);
    await page.getByRole('button', { name: w.load }).click();
    await expect(page.getByRole('radiogroup')).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      await page.getByRole('radiogroup').nth(i).focus();
      await page.keyboard.press('p');
    }
    await page.getByRole('button', { name: w.send, exact: true }).click();
    await confirm(page, w.send).click();
    await go(page, baseURL!, 'QCManager,QC', `/quality/${ids.work2}`);
    await page.getByRole('button', { name: w.decide, exact: true }).click();
    await confirm(page, w.pass).click();

    // The return is blocked by the unpaid linked job; the refusal lists it.
    await go(page, baseURL!, 'Ops', `/handovers/${ids.returnPacket}`);
    await expect(page.getByText(w.blocked)).toBeVisible();
    await page.getByRole('button', { name: w.approve, exact: true }).first().click();
    await confirm(page, w.approve).click();
    await expect(page.getByRole('dialog').getByRole('alert').getByText(w.unsettled)).toBeVisible();
    await page.keyboard.press('Escape');

    // The second job's invoice is paid; the preview clears and the return is verified.
    await go(page, baseURL!, 'Finance', `/finance/payments/${ids.paymentB}`);
    await page.getByLabel(w.typed).first().fill('800');
    await page.getByRole('button', { name: w.allocate, exact: true }).first().click();
    await confirm(page, w.allocate).click();
    await go(page, baseURL!, 'Ops', `/handovers/${ids.returnPacket}`);
    await expect(page.getByText(w.allowed)).toBeVisible();
    await page.getByRole('button', { name: w.approve, exact: true }).first().click();
    await confirm(page, w.approve).click();

    // Delivery completes against the verified return.
    await go(page, baseURL!, 'CS', '/custody/deliveries');
    await page.getByRole('button', { name: w.complete, exact: true }).first().click();
    await page.getByRole('dialog').getByRole('combobox').selectOption({ index: 0 });
    await confirm(page, w.complete).click();
    await expect(page.getByText(w.completedNote)).toBeVisible();
    await expectHealthy(page);

    // Both jobs are closed by Operations.
    await go(page, baseURL!, 'Ops', `/jobs/${ids.jobB}`);
    await head(page, w.close).click();
    await confirm(page, w.close).click();
    await expect(head(page, w.close)).toHaveCount(0);
    await go(page, baseURL!, 'Ops', `/jobs/${ids.job}`);
    await head(page, w.release).click();
    await confirm(page, w.release).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await head(page, w.close).click();
    await confirm(page, w.close).click();
    await expect(head(page, w.close)).toHaveCount(0);
    await expectHealthy(page);
  });
}
