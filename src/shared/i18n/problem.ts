import { useTranslations } from 'next-intl';
import { ApiProblem } from '@/shared/api/problem';

type T = ReturnType<typeof useTranslations<'problems'>>;

/** The words for a failure: its own `code` if a message exists for it, else its HTTP status. Never `problem.message`. */
export function problemText(t: T, problem: unknown) {
  const raw = t as unknown as { (key: string): string; has(key: string): boolean };
  const status = problem instanceof ApiProblem ? problem.status : 0;
  const keys = [
    ...(problem instanceof ApiProblem ? [`code.${problem.code}`] : []),
    `status.${status}`,
    status >= 500 ? 'status.500' : 'status.other',
  ];
  return raw(keys.find((k) => raw.has(k))!);
}

export const useProblemText = () => {
  const t = useTranslations('problems');
  return (problem: unknown) => problemText(t, problem);
};
