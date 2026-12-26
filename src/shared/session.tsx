'use client';

import { createContext, type ReactNode, useContext } from 'react';
import { hasRole, type Role, type Session } from '@/domain/roles';
import { Denied } from './ui/page-state';

const Context = createContext<Session | null>(null);

export const SessionProvider = ({ session, children }: { session: Session; children: ReactNode }) => (
  <Context.Provider value={session}>{children}</Context.Provider>
);

/** The signed-in session. Only exists below the portal's guard. */
export function useSession() {
  const session = useContext(Context);
  if (!session) throw new Error('useSession outside the portal guard');
  return session;
}

/** Hides what the person's roles cannot use. Hiding is a courtesy; the server still decides (R-01). */
export function Allow({ roles, children }: { roles: Role[]; children: ReactNode }) {
  return hasRole(useSession(), ...roles) ? children : null;
}

/** True on the exact page that a department head or the Super Admin turned on for this person. Set by the shell. */
export const PageGranted = createContext(false);

/** A page for some roles only: anyone else sees the same screen as a record they may not read. */
export function RequireRoles({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const granted = useContext(PageGranted);
  return hasRole(useSession(), ...roles) || granted ? children : <Denied />;
}
