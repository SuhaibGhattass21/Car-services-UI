import { zodResolver } from '@hookform/resolvers/zod';
import {
  type DefaultValues,
  type FieldValues,
  type Path,
  useForm,
  type UseFormReturn,
} from 'react-hook-form';
import type { z } from 'zod';
import type { ApiProblem } from '@/shared/api/problem';

/** A form validated by its zod schema. Messages in the schema are keys of `form.errors`: `z.string().min(1, 'required')`. */
export function useZodForm<I extends FieldValues, O extends FieldValues>(
  schema: z.ZodType<O, I>,
  defaultValues: DefaultValues<I>,
) {
  return useForm<I, unknown, O>({ resolver: zodResolver(schema), defaultValues, mode: 'onTouched' });
}

/** A 400 names the bad fields as "field" or "field:code". They land on those fields and the first one takes focus. */
export function applyProblem<T extends FieldValues>(
  form: UseFormReturn<T, unknown, FieldValues>,
  problem: ApiProblem,
) {
  problem.fields.forEach((entry, i) => {
    const [name = '', code] = entry.split(':');
    form.setError(name as Path<T>, { type: 'server', message: code || 'invalid' }, { shouldFocus: i === 0 });
  });
}
