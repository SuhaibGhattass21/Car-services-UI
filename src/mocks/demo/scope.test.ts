import { demo } from '.';
import { server } from '../server';
import { people, whoIs } from './people';
import { signInAs, signOut } from './sign-in';

beforeEach(() => server.use(...demo));
afterEach(signOut);
const list = async (path: string) =>
  ((await (await fetch(`http://localhost:3000/api/v1${path}`)).json()) as { items: Record<string, string>[] })
    .items;

const heads = people.filter((p) => p.level === 'head');

test.each(heads.map((p) => [p.login!, p] as const))(
  '%s sees the leave of the own people only, except Human Resources',
  async (login, p) => {
    signInAs(login);
    const seen = new Set((await list('/leave-requests')).map((r) => whoIs(r.staff)!.department));
    if (p.department === 'hr') expect(seen.size).toBeGreaterThan(3);
    else expect([...seen]).toEqual([p.department]);
  },
);

test('a head sees the shifts and the attendance of the department, never of another', async () => {
  signInAs('finance.admin');
  const shifts = await list('/shifts');
  expect(new Set(shifts.map((s) => whoIs(s.staff)!.department))).toEqual(new Set(['finance']));
  const mine = new Set(shifts.map((s) => s.id));
  const days = await list('/attendance');
  expect(days.length).toBeGreaterThan(0);
  expect(days.every((d) => mine.has(d.shift))).toBe(true);
});

test('every record that a command, a task or an answer points at exists', async () => {
  signInAs('super.admin');
  const answers = await list('/answers');
  const forms = new Set((await list('/submissions')).map((s) => s.id));
  expect(answers.length).toBeGreaterThan(10);
  expect(answers.every((a) => forms.has(a.submission!))).toBe(true);
  for (const d of [...(await list('/diagnoses')), ...(await list('/qc-reports'))])
    expect(forms).toContain(d.form);
  const targets = [...(await list('/approvals')), ...(await list('/tasks')), ...(await list('/exception-records'))].map((r) => r.target!); // prettier-ignore
  const known = await list(`/directory?ids=${targets.join(',')}`);
  expect(targets.filter((x) => !known.some((k) => k.id === x))).toEqual([]);
});

test('a new form keeps its answers', async () => {
  signInAs('tech.admin');
  const [template] = (await list('/templates')).filter((t) => t.kind === 'diagnosis');
  const [question] = await list(`/templates/${template!.id}/fields`);
  const saved = await fetch('http://localhost:3000/api/v1/forms', {
    method: 'POST',
    body: JSON.stringify({
      template: template!.id,
      answers: [{ question: question!.id, status: 'answered', value: { value: 'Whistle' } }],
      captured: '2026-12-25T09:00:00Z',
    }),
  });
  const { id } = (await saved.json()) as { id: string };
  expect(await list(`/answers?submission=${id}`)).toMatchObject([{ value: { value: 'Whistle' } }]);
});

test('the money of the sample company adds up', async () => {
  signInAs('super.admin');
  const money = async (path: string) => (await list(path)) as unknown as Record<string, number & string>[];
  const quoteLines = await money('/quote-lines');
  expect(quoteLines.length).toBeGreaterThan(10);
  for (const l of quoteLines) expect(l.total, l.id).toBe(l.selling! * l.qty! - l.discount!);
  for (const q of await money('/quotations')) {
    const lines = quoteLines.filter((l) => l.quote === q.id);
    if (lines.length) expect(q.total, q.ref).toBe(lines.reduce((n, l) => n + l.total!, 0) - q.discount!);
  }
  for (const { id } of await money('/invoices')) {
    const answer = await fetch(`http://localhost:3000/api/v1/invoices/${id}/summary`);
    const i = (await answer.json()) as Record<string, number> & { lines: { total: number }[] };
    expect(i.total, id).toBe(i.lines.reduce((n, l) => n + l.total, 0) - i.discount!);
    expect(i.paid! + i.outstanding!, id).toBe(i.total);
  }
});
