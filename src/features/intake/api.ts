import { api, unwrap } from '@/shared/api/client';
import { useCommand } from '@/shared/api/use-command';
import type { Answer, RiskKey } from './rules';

export interface Emergency {
  phone: string;
  name: string;
  vehicle: { make: string; model: string; model_year: number; plate: string };
  issue: string;
  address?: string;
  lat?: number;
  lon?: number;
  service_ids: string[];
  triage: Record<RiskKey, Answer> & { preference: 'onsite' | 'tow' | 'unknown' | 'na'; notes?: string };
}

/** The call is recorded; fees are never confirmed on the caller's behalf (the server enforces it too). */
export const useRecordEmergency = () =>
  useCommand(
    (body: Emergency, headers) =>
      unwrap(api.POST('/call-center/emergencies', { params: { header: headers }, body: body as never })),
    { refresh: [['requests']] },
  );

export const useVerifyContact = (request: string) =>
  useCommand(
    (body: { method: 'manual'; evidence: string }, headers) =>
      unwrap(
        api.POST('/requests/{id}/verify-contact', {
          params: { path: { id: request }, header: headers },
          body,
        }),
      ),
    { refresh: [['requests']] },
  );
