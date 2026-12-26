import { everything } from '@/domain/roles';
import { sessionFor } from './access';
import { localize } from './kit';
import { people } from './people';

/** For component tests: sign in to the sample company, in English, and get the session its server would send. */
export function signInAs(login: string) {
  const person = people.find((p) => p.login === login)!;
  document.cookie = 'locale=en';
  sessionStorage.setItem('autoserve-demo-user', person.id);
  return everything(localize(sessionFor(person)));
}
export function signOut() {
  document.cookie = 'locale=; max-age=0';
  sessionStorage.clear();
  localStorage.clear();
}
