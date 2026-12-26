import { expect, type Page, test } from '@playwright/test';
import { expectHealthy, looks, setLook } from './helpers';

/** The demo accounts of the sign-in page: login, and whether the person runs the department. */
const accounts = [
  ['super.admin', 'owner'],
  ['executive', 'viewer'],
  ...['cs', 'ops', 'tech', 'proc', 'qc', 'finance', 'hr'].flatMap((d) => [
    [`${d}.admin`, 'head'],
    [`${d}.staff`, 'employee'],
  ]),
] as [string, 'owner' | 'viewer' | 'head' | 'employee'][];

const english = { locale: 'en', theme: 'light' };

/** One press on the sign-in page, as a visitor does it. */
async function enter(page: Page, name: RegExp) {
  // After a sign-out the page is already there, and what was done stays: a reload starts the sample company again.
  if (!page.url().includes('/sign-in')) await page.goto('/sign-in');
  await page.getByRole('button', { name }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}
async function leave(page: Page) {
  await page.getByRole('button', { name: /Your account|Account/ }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/sign-in/);
}
const names: Record<string, RegExp> = {
  'super.admin': /Adham Mansour/,
  executive: /Laila Fawzy/,
  'cs.admin': /Nourhan Adel/,
  'cs.staff': /Youssef Samir/,
  'ops.admin': /Tarek Hegazy/,
  'ops.staff': /Mina Farid/,
  'tech.admin': /Dina Kamal/,
  'tech.staff': /Ramy Lotfy/,
  'proc.admin': /Hany Boshra/,
  'proc.staff': /Salma Refaat/,
  'qc.admin': /Mona Shaker/,
  'qc.staff': /Omar Fathy/,
  'finance.admin': /Ghada Sobhy/,
  'finance.staff': /Peter Maher/,
  'hr.admin': /Rania Selim/,
  'hr.staff': /Khaled Nasr/,
};

test('the portal opens on the sign-in page', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/sign-in/);
  await expect(page.getByRole('button', { name: /Adham Mansour|أدهم منصور/ })).toBeVisible();
});

for (const look of looks)
  test(`the sign-in page with its accounts is healthy, ${look.name}`, async ({ page, baseURL }) => {
    await setLook(page, baseURL!, look);
    await page.goto('/sign-in');
    await expect(page.locator('section[aria-labelledby=ready] button')).toHaveCount(16);
    await expectHealthy(page);
  });

for (const [login, level] of accounts)
  test(`${login}: every page of the menu opens, and every locked page says who can open it`, async ({
    page,
    baseURL,
  }) => {
    test.setTimeout(150_000);
    await setLook(page, baseURL!, english);
    const broken: string[] = [];
    page.on('pageerror', (e) => broken.push(e.message));
    page.on('response', (r) => {
      if (r.url().includes('/api/v1/') && r.status() >= 400 && r.status() !== 401)
        broken.push(`${r.status()} ${new URL(r.url()).pathname}`);
    });
    await enter(page, names[login]!);
    // A closed group of the menu shows its links after one press.
    const menu = page.getByRole('navigation', { name: 'Main menu' });
    const closed = menu.locator('button[aria-expanded=false]');
    while (await closed.count()) await closed.first().click();
    const links = await menu.getByRole('link').evaluateAll((all) =>
      all.map((a) => ({
        href: a.getAttribute('href')!,
        locked: /Locked/.test(a.getAttribute('aria-label') ?? ''),
      })),
    );
    expect(links.length).toBeGreaterThan(level === 'owner' ? 30 : 4);
    if (level !== 'employee') expect(links.filter((l) => l.locked)).toEqual([]);
    if (level === 'employee') expect(links.filter((l) => l.locked).length).toBeGreaterThan(0);
    for (const { href, locked } of links) {
      await page.goto(href);
      await expect(page.getByRole('heading', { level: 1 }), href).toBeVisible();
      await expect(page.getByText('This page is locked for you'), href).toHaveCount(locked ? 1 : 0);
      if (!locked) await expect(page.getByRole('alert').filter({ hasText: /not allowed|went wrong/i }), href).toHaveCount(0); // prettier-ignore
    }
    expect(broken).toEqual([]);
  });

test('an employee asks for a page, the head turns it on, the employee opens it, and off again closes it', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(120_000);
  await setLook(page, baseURL!, english);
  await enter(page, names['cs.staff']!);
  await page.goto('/jobs');
  await page.getByLabel(/Why do you need it/).fill('Callers ask about their job');
  await page.getByRole('button', { name: 'Ask for access' }).click();
  await expect(page.getByText('Your request is waiting for an answer')).toBeVisible();

  await leave(page);
  await enter(page, names['cs.admin']!);
  await page.goto('/team/access');
  await page
    .getByRole('listitem')
    .filter({ hasText: 'Callers ask about their job' })
    .getByRole('button', { name: 'Turn it on' })
    .click();
  await expect(page.getByText('Callers ask about their job')).toHaveCount(0);

  await leave(page);
  await enter(page, names['cs.staff']!);
  await page.goto('/jobs');
  await expect(page.getByText('This page is locked for you')).toHaveCount(0);
  await expect(page.getByRole('table')).toBeVisible();

  await leave(page);
  await enter(page, names['super.admin']!);
  await page.goto('/team/access');
  await page.getByRole('button', { name: /Youssef Samir/ }).click();
  await page.getByRole('switch', { name: 'Jobs' }).click();
  await expect(page.getByRole('switch', { name: 'Jobs' })).not.toBeChecked();

  await leave(page);
  await enter(page, names['cs.staff']!);
  await page.goto('/jobs');
  await expect(page.getByText('This page is locked for you')).toBeVisible();
});

test('an employee takes a task, hands in the work, and the head of the department approves it', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(90_000);
  await setLook(page, baseURL!, english);
  await enter(page, names['ops.staff']!);
  const menu = page.getByRole('navigation', { name: 'Main menu' });
  await menu.getByRole('link', { name: /My work/ }).click();
  await page.getByRole('region', { name: 'Mine' }).getByRole('link', { name: 'Send a team' }).click();
  await page.getByRole('link', { name: 'Open the record' }).click();
  const bar = page.getByRole('complementary', { name: 'You are working on this' });
  await expect(bar.getByText('Send a team')).toBeVisible();
  await expectHealthy(page);
  await bar.getByRole('button', { name: 'Hand in the work' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Hand in the work' }).click();
  await expect(bar).toHaveCount(0);

  await leave(page);
  await enter(page, names['ops.admin']!);
  await menu.getByRole('link', { name: /Team queue/ }).click();
  const waiting = page.getByRole('region', { name: 'Waiting for your review' });
  await waiting.getByRole('button', { name: 'Actions for Send a team' }).click();
  await page.getByRole('menuitem', { name: 'Approve' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Approve' }).click();
  await expect(waiting.getByText('Send a team')).toHaveCount(0);
});
