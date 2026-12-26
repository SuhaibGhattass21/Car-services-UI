# AutoServe · staff portal

Next.js portal for the staff of an Alexandria roadside and repair service. Arabic first, English too. Customers and field crews use separate Flutter apps, not this repo.

## Work loop (strict)

1. Run `pnpm task`. It prints the next open task with its operations, records, state moves and rules. That is your whole brief.
2. First task of a session: also read `docs/patterns.md`. Task with a `Look` line: also `docs/brand/identity.md`.
3. Build that task only. Write its tests with it, not after.
4. While working, run only what you touched: `pnpm test <file>`, `pnpm e2e -g "<name>"`.
5. Open the screenshots of your page in `test-results/look/`: `*-ar-dark.png` and `*-en-light.png`. Fix what looks wrong.
6. Run `pnpm task done <id>`. It runs every check and ticks the task. Red means not done.
7. Report in five lines or fewer: built, tested, gaps hit. Then stop, unless told to continue.

If a task cannot be finished as written, stop and say what is missing. Do not guess an endpoint, a value or a business rule.

The backend comes last, in task 13.4. Until then everything runs on mocks. An open gap (`G-..`) is no reason to stop: do what its entry says after the arrow.

## Where things are

| Need                                                  | Open                                                         |
| ----------------------------------------------------- | ------------------------------------------------------------ |
| Next task, any task, progress                         | `pnpm task` · `pnpm task 4.2` · `pnpm task list`             |
| How to write a query, command, form, page, mock, test | `docs/patterns.md`                                           |
| Folders, layers, versions and their traps             | `docs/architecture.md`                                       |
| Colour, type, motion, wording                         | `docs/brand/identity.md`                                     |
| One endpoint or record                                | `grep -h "/jobs/{id}" docs/contract/*.md`                    |
| Notation of the contract lines                        | `docs/contract/00-common.md`                                 |
| Business rule or open question by id                  | `grep -rhE "R-05\|G-03" docs/rules.md docs/contract/gaps.md` |
| Operations proposed to the backend                    | `docs/contract/proposed.md`                                  |
| Who sees which page                                   | `docs/architecture.md`, "Who sees what"                      |
| Components that exist                                 | `ls src/shared/*`, seen at `/identity`                       |
| Record states, tones, allowed moves                   | `src/domain/states.ts`                                       |

**Never open**: `src/shared/api/schema.d.ts`, `contracts/openapi.json`, `pnpm-lock.yaml`, `docs/plan/phase-*.md`, whole files in `docs/contract/`. They are large, and `pnpm task` and `grep` give you the lines you need.

## Rules

Marked ✓ = a check fails if you break it.

**Structure**

- Imports point inward: `app → features → shared → domain`. Features never import features. Pages in `src/app` put them together. ✓
- A feature is `api.ts`, `rules.ts`, `ui/`. Add a file when it has a reason, not for symmetry. No barrels, no base classes, no wrappers that only rename a library.
- Use what is in `shared/` before making something. Move code to `shared/` when a second feature needs it, not before.
- No new dependency unless the task card names it.

**Data**

- Only the operations on the card, and those in `docs/contract/proposed.md`. Record types come from `@/shared/api/types`. ✓
- Reads: `queryOptions` in `api.ts`. Writes: `useCommand`, with `ifMatch(version)` on existing records. Never `fetch`, never `useMutation` directly.
- Never calculate money, totals, fees or permissions. Never retry or resubmit a command.
- Hide what a role may not do. Explain what a state does not allow.

**Interface**

- No text in code. Every word is in `src/messages/ar` and `en`. ✓
- Only token classes. No hex, no arbitrary colours. ✓ Logical classes: `ms-`, `pe-`, `start-`, `text-start`. ✓
- Every query goes through `QueryView`, every state through `StatusBadge`, every reference, phone, plate and amount through `Ref`, `Plate`, `Money`.
- One primary button per screen. At most one `JobTrack` per screen; the other brand elements only where their meaning applies. No motion that carries no meaning.
- Works by keyboard, has a visible focus, and says in words what it says in colour.

**Tests, for every task**

- `rules.ts` and `domain/`: unit tests of each decision.
- Each screen: one component test per behaviour on the card's `Test` line, against mocks.
- Each new route: one line in `tests/e2e/pages.spec.ts`. That covers Arabic and English, light and dark, axe, and sideways scroll.
- Each flow across screens: one Playwright test in `tests/e2e/`.
- Test what a person sees and what is sent. No snapshots, no tests of class names, no sleeping.
- Never weaken a test, a lint rule or a threshold to get past it.

## Commands

`pnpm dev` with the sample company · `pnpm check` types, lint, unit · `pnpm e2e` build and browser · `pnpm verify` everything · `pnpm format`

Long output: add `2>&1 | grep -v WebServer | tail -40`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
