# Architecture

## Layers

```
app       routes, layout, navigation. Puts features together. No fetching, no rules.
features  one folder per department job. api.ts · rules.ts · ui/
shared    building blocks that know nothing about a department
domain    plain TypeScript: states, roles, stage of a job. No React, no library.
```

Code may import only from the layers below its own. ESLint enforces it.

This is clean architecture with the parts a browser client needs. The server owns the business rules, so there are no repositories, use-case classes or dependency injection here. `api.ts` is the data edge, `rules.ts` holds the pure decisions, `ui/` shows them.

## Folders

```
contracts/openapi.json        source of the types (draft, see G-01)
docs/                         AGENTS.md says what to open when
public/brand/                 logo, mark and app icons as SVG
public/art/                   3D pictures of the interface, rendered once
public/demo/                  photographs of the sample company, with CREDITS.md
scripts/                      task.mjs and plan.mjs behind `pnpm task`
src/
  app/
    (auth)/                   sign-in, activate, recover, reset
    (portal)/                 everything behind the session, one folder per route
    identity/                 component gallery, instead of Storybook
    nav.ts                    route, label, icon, roles. One list for menu, guard and tests
  features/<name>/
    api.ts                    query options, commands, record types
    rules.ts                  pure decisions (only if there are any)
    ui/*.tsx                  screens and their parts, tests beside them
  shared/
    api/                      client, problem, useCommand, polling, types
    brand/                    logo, job track, live dot, loader
    ui/                       buttons, fields, queue, dialogs, page states
    pickers/ forms/ evidence/ map/ names/     shared pieces that do call the API
    i18n/ lib/                locale config, money, time, cn
  domain/                     states, roles, stage, targets, questions
  messages/{ar,en}/<name>.json
  mocks/<name>.ts             mock API per feature, small and neutral, for tests
  mocks/demo/                 the sample company behind `pnpm dev`: 16 accounts, 40 people, a day of jobs
  styles/                     tokens.css (all raw colours) · brand.css (brand elements) · globals.css
tests/e2e/                    pages.spec.ts, flows, journeys/
```

`(auth)`, `(portal)`, `nav.ts`, `features/` and some `shared/` folders appear with the task that needs them.

## Features

| Feature | Routes | Contract file |
|---|---|---|
| `access` | sign-in, account, settings/access, team/access, locked page | 01, 02 delegations, `proposed.md` P-01 to P-04 |
| `home` | the first screen, one per level and department | `proposed.md` P-05 |
| `notices` | the bell | `proposed.md` P-06 |
| `tasks` | work, team, approvals | 06 |
| `catalog` | settings: lists, forms, policies, services | 04 |
| `intake` | requests, appointments | 05 |
| `jobs` | jobs, updates | 05, 15 milestones |
| `dispatch` | dispatch, fleet, districts | 07 |
| `tracking` | map | 08 tracking |
| `technical` | work-orders, workshop | 09 |
| `quotes` | quotes | 10 |
| `procurement` | procurement | 11, 09 providers |
| `quality` | quality | 12 qc |
| `custody` | custody, handovers, deliveries | 08, 12 deliveries |
| `billing` | finance: invoices, payments, adjustments, cash | 13 |
| `costs` | finance: expenses, settlements | 14 |
| `customers` | customers, vehicles | 03 |
| `support` | support | 12 cases, claims, warranties |
| `people` | people, me | 02 |
| `reports` | reports, audit | 15 |

## Who sees what

- `domain/access.ts` holds the levels (Super Admin, department head, employee, Executive) and the departments with their roles. `domain/roles.ts` gives the Super Admin every role.
- `app/nav.ts` is the one list of pages: id, address, icon, the roles that reach it. `pageAccess()` answers `open`, `locked` or `hidden` for a session. The menu, the page search, the guard and the tests all ask it.
- A `page:<id>` permission from the server opens a page beyond the role, `page:<id>:off` shows it locked. The server makes the decision; see `docs/contract/proposed.md`.

## The sample company

- `NEXT_PUBLIC_API_MOCK=1` answers the API in the browser. `pnpm dev` sets it by itself while no `API_ORIGIN` is set. `mocks/demo` comes first. What one account does, the next one sees: records stay in memory until the page is reloaded, page access stays in the browser's local storage.
- It checks permissions the way the server should: roles, department, two people per decision. `mocks/demo/access.ts` is the reference for P-01 to P-04.
- Unit tests use the plain mocks. A test that needs the company adds `beforeEach(() => server.use(...demo))` and signs in with `signInAs('cs.staff')`.
- With `NEXT_PUBLIC_API_MOCK` empty none of it is in the bundle, the demo accounts on the sign-in page included (`security.spec.ts` proves it).

## How data moves

- The browser calls `/api/v1` on its own origin. `next.config.ts` forwards it to `API_ORIGIN`, so the staff cookie and CSRF token never cross origins.
- Pages are server components that read `params` and render client features. TanStack Query owns server data. The URL owns filters and tabs. `useState` owns the rest. There is no global store.
- Live data is polled, by decision of the PRD. Intervals live in `shared/api/polling.ts`.
- `useCommand` gives each attempt one idempotency key, refreshes the named queries, and never sends twice by itself.
- Errors are always `ApiProblem`. Its `code` is translated in `messages/problems.json`.

## Configuration

| File | Holds |
|---|---|
| `.env.example` | `API_ORIGIN`, `NEXT_PUBLIC_API_MOCK` |
| `next.config.ts` | API forwarding, typed routes |
| `eslint.config.mjs` | layer rules, logical classes, no raw colours, no text in JSX |
| `tsconfig.json` | strict, `@/*` → `src/*` |
| `vitest.config.ts` · `playwright.config.ts` | unit in jsdom · production build with mocks on port 3100 |

## Versions that behave differently from what you may remember

- **Next 16**: `params`, `searchParams` and `cookies()` are promises. `middleware.ts` is now `proxy.ts`. `next lint` is gone. Turbopack is the default. Docs for the exact version are in `node_modules/next/dist/docs/`.
- **TypeScript 6.0** and **ESLint 9** are pinned: the lint plugins do not support the next majors yet.
- **Tailwind 4**: configured in CSS (`@theme` in `globals.css`), no config file. The stock palette, sizes and shadows are switched off, so `bg-red-500` and `text-5xl` do nothing. `text-xs` to `text-4xl` are the document's sizes, not Tailwind's.
- **Zod 4**: `z.email()`, `z.uuid()`, `z.iso.datetime()` instead of methods on `z.string()`.
- **MSW 3**: the option is `onUnhandledFrame`. Import `msw/browser` only inside the guard in `mock-gate.tsx`, or it lands in the production bundle.
- **Radix**: one package. `import { Dialog, Slot } from 'radix-ui'`.
- **Motion**: CSS classes, and `Sliding` (`src/shared/ui/sliding.tsx`) for a list whose rows move. No animation library: it cost 40KB for one list.
- **Playwright 1.63.0** is pinned to the installed browser.

## Decided, do not reopen

No `dark:` variants (tokens use `light-dark()`), no locale in the URL (cookie, default Arabic), no Storybook, no global store, no server actions, no table or date library, no monorepo with the Flutter apps.
