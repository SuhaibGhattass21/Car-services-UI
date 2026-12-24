import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Controller } from 'react-hook-form';
import { z } from 'zod';
import { renderApp } from '@/mocks/render';
import { ApiProblem } from '@/shared/api/problem';
import { cairoToUtc, utcToCairo } from '@/shared/lib/time';
import { toE164 } from '@/shared/lib/phone';
import {
  Checkbox,
  Combobox,
  DateInput,
  DateTimeInput,
  DecimalInput,
  MoneyInput,
  PhoneInput,
  Segmented,
  Select,
  Switch,
  TextArea,
  TextInput,
} from './controls';
import { Field } from './field';
import { applyProblem, useZodForm } from './form';

const cities = Array.from({ length: 500 }, (_, i) => ({
  value: `d${i}`,
  label: i === 7 ? 'Smouha' : `District ${i}`,
  hint: i === 7 ? 'Alexandria East' : undefined,
}));

function Everything() {
  const [v, set] = useState({
    text: '',
    note: '',
    qty: '',
    yes: false,
    on: false,
    pick: '',
    who: null as string | null,
    kind: 'cash',
    day: '',
    at: null as string | null,
    money: null as number | null,
    phone: null as string | null,
  });
  const up =
    <K extends keyof typeof v>(k: K) =>
    (x: (typeof v)[K]) =>
      set((s) => ({ ...s, [k]: x }));
  return (
    <form>
      <Field label="Name">
        <TextInput value={v.text} onChange={(e) => up('text')(e.target.value)} />
      </Field>
      <Field label="Note">
        <TextArea value={v.note} onChange={(e) => up('note')(e.target.value)} />
      </Field>
      <Field label="Quantity">
        <DecimalInput value={v.qty} onChange={up('qty')} />
      </Field>
      <Field label="Agree">
        <Checkbox label="I agree" checked={v.yes} onChange={up('yes')} />
      </Field>
      <Field label="Alerts">
        <Switch label="Send alerts" checked={v.on} onChange={up('on')} />
      </Field>
      <Field label="Type">
        <Select
          value={v.pick}
          onChange={up('pick')}
          options={[
            { value: 'a', label: 'Alpha' },
            { value: 'b', label: 'Beta' },
          ]}
        />
      </Field>
      <Field label="District">
        <Combobox value={v.who} onChange={up('who')} options={cities} />
      </Field>
      <Field label="Payment">
        <Segmented
          label="Payment"
          value={v.kind}
          onChange={up('kind')}
          options={[
            { value: 'cash', label: 'Cash' },
            { value: 'card', label: 'Card' },
          ]}
        />
      </Field>
      <Field label="Day">
        <DateInput value={v.day} onChange={up('day')} />
      </Field>
      <Field label="When">
        <DateTimeInput value={v.at} onChange={up('at')} />
      </Field>
      <Field label="Amount">
        <MoneyInput value={v.money} onChange={up('money')} />
      </Field>
      <Field label="Phone">
        <PhoneInput value={v.phone} onChange={up('phone')} />
      </Field>
      <output data-testid="state">{JSON.stringify(v)}</output>
    </form>
  );
}
const state = () => JSON.parse(screen.getByTestId('state').textContent!);

test('every control is reachable and operable by keyboard', async () => {
  const user = userEvent.setup();
  renderApp(<Everything />);
  await user.tab();
  expect(screen.getByLabelText(/^Name/)).toHaveFocus();
  await user.keyboard('Mona');
  await user.tab();
  await user.keyboard('Tow it');
  await user.tab();
  await user.keyboard('2.5');
  await user.tab();
  expect(screen.getByRole('checkbox', { name: /I agree/ })).toHaveFocus();
  await user.keyboard(' ');
  await user.tab();
  expect(screen.getByRole('switch', { name: /Send alerts/ })).toHaveFocus();
  await user.keyboard(' ');
  await user.tab();
  await user.selectOptions(screen.getByRole('combobox', { name: /Type/ }), 'b');
  await user.tab();
  expect(screen.getByRole('combobox', { name: /District/ })).toHaveFocus();
  await user.keyboard('smou{ArrowDown}{Enter}');
  await user.tab();
  expect(screen.getByRole('radio', { name: /Cash/ })).toHaveFocus();
  await user.keyboard('{ArrowRight} ');
  await user.tab();
  await user.type(screen.getByLabelText(/^Amount/), '1,250.5');
  await user.type(screen.getByLabelText(/^Phone/), '010 1234 5678');
  expect(state()).toMatchObject({
    text: 'Mona',
    note: 'Tow it',
    qty: '2.5',
    yes: true,
    on: true,
    pick: 'b',
    who: 'd7',
    kind: 'card',
    money: 125050,
    phone: '+201012345678',
  });
});

test('the combobox searches 500 options and tells similar ones apart', async () => {
  const user = userEvent.setup();
  renderApp(<Everything />);
  await user.click(screen.getByRole('combobox', { name: /District/ }));
  expect(within(screen.getByRole('listbox')).getAllByRole('option')).toHaveLength(50);
  await user.type(screen.getByRole('combobox', { name: /District/ }), 'smouha');
  expect(within(screen.getByRole('listbox')).getAllByRole('option')).toHaveLength(1);
  expect(screen.getByText('Alexandria East')).toBeVisible();
  await user.clear(screen.getByRole('combobox', { name: /District/ }));
  await user.type(screen.getByRole('combobox', { name: /District/ }), 'zzz');
  expect(screen.getByText(/Nothing matches/)).toBeVisible();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('listbox')).toBeNull();
});

test('money is typed in pounds, kept in minor units and refuses a third decimal', async () => {
  renderApp(<Everything />);
  const money = screen.getByLabelText(/^Amount/);
  await userEvent.type(money, '12.345');
  expect(money).toHaveValue('12.34');
  expect(state().money).toBe(1234);
  await userEvent.clear(money);
  await userEvent.type(money, '٣٫٥');
  expect(money).toHaveValue('3.5');
  expect(state().money).toBe(350);
});

test('a time typed on the night the clocks change is sent with the right offset', async () => {
  // Egypt moves from 00:00 to 01:00 on 2026-04-24, so 01:30 is already +03:00. Clocks go back at 24:00 on 2026-10-29.
  expect(cairoToUtc('2026-04-24T01:30')).toBe('2026-04-23T22:30:00.000Z');
  expect(cairoToUtc('2026-04-23T23:30')).toBe('2026-04-23T21:30:00.000Z');
  expect(cairoToUtc('2026-10-29T23:30')).toBe('2026-10-29T20:30:00.000Z');
  expect(cairoToUtc('2026-10-30T00:30')).toBe('2026-10-29T22:30:00.000Z');
  expect(cairoToUtc('2026-12-24T10:00')).toBe('2026-12-24T08:00:00.000Z');
  expect(cairoToUtc('')).toBeNull();
  expect(utcToCairo('2026-04-23T22:30:00.000Z')).toBe('2026-04-24T01:30');
  renderApp(<Everything />);
  await act(async () => {
    const when = screen.getByLabelText(/^When/);
    await userEvent.type(when, '2026-04-24T01:30');
  });
  expect(state().at).toBe('2026-04-23T22:30:00.000Z');
});

test('Egyptian numbers are accepted as written and sent as E.164', () => {
  for (const text of ['01012345678', '010 1234 5678', '+201012345678', '00201012345678', '٠١٠١٢٣٤٥٦٧٨'])
    expect(toE164(text)).toBe('+201012345678');
  expect(toE164('0101234567')).toBeNull();
  expect(toE164('0912345678')).toBeNull();
});

const schema = z.object({
  plate: z.string().min(1, 'required'),
  phone: z.string().nullable().refine(Boolean, 'phone'),
});

function Bad({ problem }: { problem?: ApiProblem }) {
  const form = useZodForm(schema, { plate: '', phone: null });
  return (
    <form onSubmit={form.handleSubmit(() => undefined)}>
      <Field label="Plate" error={form.formState.errors.plate} required>
        <TextInput {...form.register('plate')} />
      </Field>
      <Field label="Phone" error={form.formState.errors.phone} hint="Mobile" required>
        <Controller control={form.control} name="phone" render={({ field }) => <PhoneInput {...field} />} />
      </Field>
      <button type="button" onClick={() => applyProblem(form, problem!)}>
        apply
      </button>
      <button type="submit">save</button>
    </form>
  );
}

test('a 400 with field errors puts them on the fields and focuses the first bad one', async () => {
  renderApp(
    <Bad
      problem={
        new ApiProblem(400, {
          code: 'validation',
          message: 'RAW SERVER TEXT',
          errors: ['phone:phone', 'plate'],
        })
      }
    />,
  );
  await userEvent.click(screen.getByRole('button', { name: 'apply' }));
  expect(screen.getByLabelText(/Phone/)).toHaveFocus();
  expect(screen.getByLabelText(/Phone/)).toBeInvalid();
  expect(screen.getByLabelText(/Phone/)).toHaveAccessibleDescription(/mobile number/);
  expect(screen.getByLabelText(/Plate/)).toBeInvalid();
  expect(screen.queryByText(/RAW SERVER TEXT/)).toBeNull();
});

test('the zod message shows in the language of the page, wired to its field', async () => {
  renderApp(<Bad />, { locale: 'ar' });
  await userEvent.click(screen.getByRole('button', { name: 'save' }));
  expect(await screen.findByText('هذا الحقل مطلوب.')).toBeVisible();
  expect(screen.getByLabelText(/Plate/)).toHaveAccessibleDescription('هذا الحقل مطلوب.');
});
