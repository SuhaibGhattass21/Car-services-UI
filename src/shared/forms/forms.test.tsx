import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '@/mocks/render';
import { Answers } from './answers';
import { DynamicForm } from './dynamic-form';
import type { TemplateQuestion } from './questions';

const q = (
  over: Partial<TemplateQuestion> & Pick<TemplateQuestion, 'id' | 'position' | 'kind' | 'label_en'>,
): TemplateQuestion => ({
  version: 1,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  template: 't1',
  code: over.id,
  label_ar: `س-${over.label_en}`,
  required: false,
  critical: false,
  ...over,
});

const pick = (group: string, option: string) =>
  userEvent.click(
    within(screen.getByRole('radiogroup', { name: group })).getByRole('radio', { name: option }),
  );

const questions = [
  q({ id: 'smoke', position: 1, kind: 'boolean', label_en: 'Is there smoke?', required: true }),
  q({
    id: 'where',
    position: 2,
    kind: 'choice',
    label_en: 'Where from?',
    options: [
      { code: 'hood', label_en: 'Under the hood', label_ar: 'من الكبوت' },
      { code: 'exhaust', label_en: 'Exhaust', label_ar: 'العادم' },
    ],
    condition: { question: 'smoke', op: 'eq', value: true },
  }),
  q({ id: 'km', position: 3, kind: 'number', label_en: 'Kilometres' }),
  q({ id: 'brakes', position: 4, kind: 'boolean', label_en: 'Brakes hold?', critical: true }),
  q({
    id: 'odd',
    position: 5,
    kind: 'text',
    label_en: 'Anything else?',
    condition: { question: 'km', op: 'regex', value: '.*' },
  }),
];

test('a hidden question is not shown and never sent', async () => {
  const send = vi.fn();
  renderApp(<DynamicForm questions={questions} submit="Save form" onSubmit={send} />);
  expect(screen.queryByText('Where from?')).toBeNull();
  await pick('Is there smoke?', 'Yes');
  expect(screen.getByText('Where from?')).toBeVisible();
  await userEvent.click(screen.getByRole('radio', { name: 'Exhaust' }));
  await pick('Is there smoke?', 'No'); // hides "Where from?" again
  expect(screen.queryByText('Where from?')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Save form' }));
  const sent = send.mock.calls[0]![0];
  expect(sent.map((s: { question: string }) => s.question)).toEqual(['smoke']);
});

test('answers leave in the typed shapes, unknown and not applicable without a value', async () => {
  const send = vi.fn();
  renderApp(<DynamicForm questions={questions} submit="Save form" onSubmit={send} />);
  await pick('Is there smoke?', 'Yes');
  await userEvent.click(screen.getByRole('radio', { name: 'Under the hood' }));
  await userEvent.type(screen.getByLabelText(/Kilometres/), '120500');
  const unknowns = screen.getAllByRole('button', { name: 'Unknown' });
  await userEvent.click(unknowns[3]!); // "Brakes hold?" -> Unknown
  await userEvent.click(screen.getByRole('button', { name: 'Save form' }));
  expect(send).toHaveBeenCalledWith([
    { question: 'smoke', status: 'answered', value: { value: true } },
    { question: 'where', status: 'answered', value: { code: 'hood' } },
    { question: 'km', status: 'answered', value: { value: 120500 } },
    { question: 'brakes', status: 'unknown' },
  ]);
});

test('a condition with an unknown operator shows the question', () => {
  renderApp(<DynamicForm questions={questions} submit="Save form" onSubmit={vi.fn()} />);
  expect(screen.getByLabelText(/Anything else\?/)).toBeVisible();
});

test('a required question blocks sending until it has an answer, and critical ones are marked', async () => {
  const send = vi.fn();
  renderApp(<DynamicForm questions={questions} submit="Save form" onSubmit={send} />);
  expect(screen.getByText('Critical')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Save form' }));
  expect(send).not.toHaveBeenCalled();
  expect(screen.getByText('This field is required.')).toBeVisible();
  await userEvent.click(screen.getAllByRole('button', { name: 'Not applicable' })[0]!);
  await userEvent.click(screen.getByRole('button', { name: 'Save form' }));
  expect(send).toHaveBeenCalledOnce();
});

test('the Arabic form shows the Arabic labels', () => {
  renderApp(<DynamicForm questions={questions} submit="حفظ" onSubmit={vi.fn()} />, { locale: 'ar' });
  expect(screen.getByText('س-Is there smoke?')).toBeVisible();
});

test('answers read back with the labels of the revision they were made with', () => {
  renderApp(
    <Answers
      questions={questions}
      answers={[
        { question: 'smoke', status: 'answered', value: { value: true } },
        { question: 'where', status: 'answered', value: { code: 'hood' } },
        { question: 'km', status: 'unknown' },
      ]}
    />,
  );
  expect(screen.getByText('Is there smoke?')).toBeVisible();
  expect(screen.getByText('Under the hood')).toBeVisible();
  expect(screen.getByText('Unknown')).toBeVisible();
  expect(screen.getAllByText('No answer').length).toBeGreaterThan(0);
});
