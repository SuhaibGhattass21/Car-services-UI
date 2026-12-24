export const mayAdd = (roles: string[]) => roles.includes('HR');
export const maySuspend = (roles: string[], s: { active: boolean }) =>
  (roles.includes('HR') || roles.includes('SA')) && s.active;

export const employments = ['employee', 'contractor'] as const;

/** The list narrowed by employment type. Department is the server's own filter. */
export const byEmployment = <S extends { employment: string }>(items: S[], kind: string) =>
  kind ? items.filter((s) => s.employment === kind) : items;

/** The period someone is on the books: from the start date to the end date, or open ended. */
export const periodOf = (s: { start_date: string; end_date?: string | null }) => ({
  from: s.start_date,
  to: s.end_date ?? null,
});

/** Names a field that would carry pay. There is none in the contract; the form and page never offer one. */
export const forbiddenFields = ['salary', 'wage', 'pay', 'compensation'] as const;
