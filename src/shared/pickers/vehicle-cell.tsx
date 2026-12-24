'use client';

import { useQuery } from '@tanstack/react-query';
import { Plate, Ref } from '@/shared/ui/data';
import { vehiclesQuery } from './api';

/** Plates come from the vehicle list, which only some roles may read. Without it the vehicle shows as a reference. */
export function usePlates() {
  const vehicles = useQuery(vehiclesQuery());
  return new Map((vehicles.data?.items ?? []).map((v) => [v.id, v.plate]));
}

export function VehicleCell({ id, plates }: { id: string; plates: Map<string, string> }) {
  const plate = plates.get(id);
  return plate ? <Plate>{plate}</Plate> : <Ref>{id.slice(0, 8)}</Ref>;
}
