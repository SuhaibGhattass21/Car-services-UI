'use client';

import { useQuery } from '@tanstack/react-query';
import { CarCell } from '@/shared/names/named';
import { vehiclesQuery } from './api';

/** Plates come from the vehicle list, which only some roles may read. Without it the vehicle shows as a reference. */
export function usePlates() {
  const vehicles = useQuery(vehiclesQuery());
  return new Map((vehicles.data?.items ?? []).map((v) => [v.id, v.plate]));
}

export function VehicleCell({ id, plates }: { id: string; plates: Map<string, string> }) {
  return <CarCell id={id} plate={plates.get(id)} />;
}
