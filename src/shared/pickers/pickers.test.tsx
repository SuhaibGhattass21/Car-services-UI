import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { useState } from 'react';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import {
  CustomerPicker,
  LookupPicker,
  MakeModelPicker,
  PartnerPicker,
  StaffPicker,
  VehiclePicker,
} from './pickers';

function MakeModel() {
  const [v, set] = useState<{ make: string | null; model: string | null }>({ make: null, model: null });
  return (
    <>
      <MakeModelPicker value={v} onChange={set} />
      <output data-testid="v">{JSON.stringify(v)}</output>
    </>
  );
}
const value = () => JSON.parse(screen.getByTestId('v').textContent!);

test('choosing a make resets the model and offers only that make’s models', async () => {
  renderApp(<MakeModel />);
  await userEvent.selectOptions(await screen.findByLabelText('Make'), 'Kia');
  const model = await screen.findByLabelText('Model');
  expect(
    within(model)
      .getAllByRole('option')
      .map((o) => o.textContent),
  ).toEqual(['Choose…', 'Sportage', 'Cerato']);
  await userEvent.selectOptions(model, 'Cerato');
  expect(value().model).not.toBeNull();
  await userEvent.selectOptions(screen.getByLabelText('Make'), 'Toyota');
  expect(value().model).toBeNull();
  expect(
    within(await screen.findByLabelText('Model'))
      .getAllByRole('option')
      .map((o) => o.textContent),
  ).toEqual(['Choose…', 'Corolla']);
});

test('lookups read in Arabic when the page is Arabic', async () => {
  renderApp(<LookupPicker family="make" value={null} onChange={() => {}} />, { locale: 'ar' });
  expect(await screen.findByRole('option', { name: 'كيا' })).toBeInTheDocument();
});

test('an id with no readable name is shown as a reference, not hidden', async () => {
  renderApp(<LookupPicker family="make" value="00000000-0000-4000-8000-00000000ffff" onChange={() => {}} />);
  expect(await screen.findByText('00000000-0000-4000-8000-00000000ffff')).toBeVisible();
});

test('two staff with the same name are told apart by the second line', async () => {
  renderApp(<StaffPicker value={null} onChange={() => {}} />);
  await userEvent.click(await screen.findByRole('combobox'));
  const options = screen.getAllByRole('option');
  expect(options).toHaveLength(3);
  expect(options[0]).toHaveTextContent('Technician · E-1000');
  expect(options[1]).toHaveTextContent('Dispatcher · E-1001');
});

test('a 403 on staff switches to the id field with its explanation', async () => {
  server.use(
    http.get('*/api/v1/staff', () => HttpResponse.json({ code: 'forbidden', message: 'x' }, { status: 403 })),
  );
  const pick = vi.fn();
  renderApp(<StaffPicker value={null} onChange={pick} />);
  const field = await screen.findByRole('textbox', { name: 'Enter the staff member id' });
  expect(screen.getByText(/Your role cannot browse staff/)).toBeVisible();
  await userEvent.type(field, '00000000-0000-4000-8000-000000000999');
  expect(pick).toHaveBeenLastCalledWith('00000000-0000-4000-8000-000000000999');
  await userEvent.type(field, 'x');
  expect(pick).toHaveBeenLastCalledWith(null);
});

test('customers, vehicles and partners show a line that tells them apart', async () => {
  renderApp(
    <>
      <CustomerPicker value={null} onChange={() => {}} placeholder="customer" />
      <VehiclePicker value={null} onChange={() => {}} placeholder="vehicle" />
      <PartnerPicker value={null} onChange={() => {}} placeholder="partner" />
    </>,
  );
  await userEvent.click(await screen.findByPlaceholderText('customer'));
  expect(screen.getAllByRole('option')[0]).toHaveTextContent(/App · Registered/);
  await userEvent.click(screen.getByPlaceholderText('vehicle'));
  expect(await screen.findByText('Kia Sportage 2021')).toBeVisible();
  await userEvent.click(screen.getByPlaceholderText('partner'));
  expect(await screen.findByText('Busy until 16:00')).toBeVisible();
});
