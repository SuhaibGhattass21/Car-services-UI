'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { CustomerPicker, MakeModelPicker, StaffPicker, VehiclePicker } from '@/shared/pickers/pickers';
import { Field } from '@/shared/ui/field';

/** The pickers against the mock API. */
export function PickersDemo() {
  const t = useTranslations('identity.pickersDemo');
  const [vehicle, setVehicle] = useState<{ make: string | null; model: string | null }>({
    make: null,
    model: null,
  });
  const [staff, setStaff] = useState<string | null>(null);
  const [customer, setCustomer] = useState<string | null>(null);
  const [plate, setPlate] = useState<string | null>(null);
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Field label={t('staff')}>
        <StaffPicker value={staff} onChange={setStaff} />
      </Field>
      <Field label={t('customer')}>
        <CustomerPicker value={customer} onChange={setCustomer} />
      </Field>
      <Field label={t('vehicle')}>
        <VehiclePicker value={plate} onChange={setPlate} />
      </Field>
      <div className="md:col-span-2">
        <MakeModelPicker value={vehicle} onChange={setVehicle} />
      </div>
    </div>
  );
}
