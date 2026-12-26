import type { RequestHandler } from 'msw';
import { demoAccess } from './access';
import { demoApi } from './api';

/** The demo company answers before the plain mocks, and only in a browser where no test has chosen a role. */
export const demo: RequestHandler[] = [...demoAccess, ...demoApi];
