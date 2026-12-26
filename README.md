# AutoServe · staff portal

Next.js portal for operations, customer service, workshop, quality, purchasing, finance and HR. Arabic and English, light and dark. The customer and field apps are separate Flutter projects.

## Start

Node 22.18 or newer.

```bash
corepack enable && pnpm install
```

```bash
pnpm exec playwright install chromium
```

```bash
pnpm dev
```

Open http://localhost:3004. The portal opens on the sign-in page and runs on a sample company, so every screen has something in it. No settings file is needed for that; `.env.example` lists what can be set. The component gallery is at http://localhost:3004/identity.

Decided for now: the name and tagline are the same in Arabic and English, the backend is connected after the screens are finished (task 13.4), and the marketing website is not built here.

## Demo accounts

Press an account on the sign-in page: it fills the form and signs in. The password of all of them is `AutoServe@2026`. The Super Admin and the finance admin also need a code: `123456`.

| Department                    | Admin                     | Employee                  |
| ----------------------------- | ------------------------- | ------------------------- |
| Whole company                 | `super.admin`, everything | `executive`, reports only |
| Customer service              | `cs.admin`                | `cs.staff`                |
| Operations                    | `ops.admin`               | `ops.staff`               |
| Technical office and workshop | `tech.admin`              | `tech.staff`              |
| Quality                       | `qc.admin`                | `qc.staff`                |
| Purchasing                    | `proc.admin`              | `proc.staff`              |
| Finance                       | `finance.admin`           | `finance.staff`           |
| Human resources               | `hr.admin`                | `hr.staff`                |

To see how pages are turned on: sign in as `cs.staff`, press a page with a lock and ask for it. Sign in as `cs.admin`, open Team access and approve. Sign in as `cs.staff` again: the page is open. The browser remembers page access; everything else you change starts fresh when you reload the page.

The accounts and the sample company exist only while `NEXT_PUBLIC_API_MOCK=1`. `pnpm dev` turns it on by itself while no backend is set. Connecting the backend means putting `API_ORIGIN=` with its address in `.env.local`, without that line; the sign-in page then shows the form alone. What the backend has to add is in `docs/contract/proposed.md`.

## Where things stand

Every screen of the plan is built. Three tasks are open and wait for the real backend: 13.3 security with real roles, 13.4 the real contract, 13.5 the release. `pnpm task list` shows them. `docs/handoff/` holds the questions for the backend team and the decisions for the owner.

## Build it with an agent

Open this folder in your coding agent. It reads `AGENTS.md` by itself. You do not paste documents, colours or endpoints: `pnpm task` gives it everything one task needs in about a page. Copy these messages as they are.

**1. First session**

```text
Read AGENTS.md and docs/patterns.md. Run `pnpm verify` and tell me in five lines what is ready. Do not change anything yet.
```

**2. Every task** (the message you will use most)

```text
Do the next task. Follow the work loop in AGENTS.md.
```

**3. Several tasks in a row**

```text
Do the next 3 tasks, one after another. Finish each with `pnpm task done <id>` before you start the next. Stop at the first one you cannot finish as written.
```

**4. Something looks or works wrong**

```text
Task 4.2 is not right: <what you see, on which page, in which language and theme>. Run `pnpm task 4.2`, write a test that shows the problem, fix it, then run `pnpm verify`.
```

**5. End of a phase**

```text
Phase 2 is done. Check it against its cards without changing code: run `pnpm task 2.1` to the last one, open every new page in Arabic dark and English light, and list what is missing or differs from docs/brand/identity.md, most important first.
```

**6. The screens are finished and the backend is ready** (put its official file at `contracts/openapi.json` first)

```text
The official contract is now in contracts/openapi.json. Staging runs at <address>. Do task 13.4. List every operation that is missing or different, and do not work around any of them.
```

**7. A question in the gaps list is answered**

```text
G-02 is answered: <the answer>. Update its line in docs/contract/gaps.md and the task cards that cite it. Do not build anything.
```

Start a new session after each task or phase: the files hold the progress, so nothing is lost and the agent reads less. A task is ticked only when types, lint, unit and browser tests pass. Do not tick `STATUS.md` by hand.

## Read

- `docs/brand/identity.md`: colour, type, motion, wording
- `docs/architecture.md`: layers and folders
- `docs/plan/README.md`: phases and how a task card works
- `docs/contract/gaps.md`: open questions for the backend team and the business
- `docs/contract/proposed.md`: what the backend has to add for accounts, page access and the first screen
- `public/demo/CREDITS.md`: photographers of the sample pictures
