# Deploying to Vercel

1. Import the repository. Vercel detects Next.js and pnpm (`packageManager` pins 10.28, Node >= 22.18). `vercel.json` sets a frozen install.
2. Environment variables (Project Settings, all environments as noted):

| Name | Value | Note |
| --- | --- | --- |
| `API_ORIGIN` | Origin of the NestJS API, no trailing slash | Production. `/api/v1/*` is rewritten to it, so cookies stay same-origin. |
| `NEXT_PUBLIC_API_MOCK` | `1` for a demo or preview on mocks, empty in production | Build-time. Mock code is removed from the bundle when empty. |
| `NEXT_PUBLIC_MAP_STYLE` | MapLibre style JSON URL, optional | Its origin is added to the CSP. Empty = plain background. |

3. Do not set `NEXT_DIST_DIR`; Vercel needs `.next`.
4. Health check: `GET /health` answers 204.
5. Security headers and CSP nonces come from `src/proxy.ts`; they apply on Vercel with no extra config.
6. Open decisions that block a real launch are in `docs/handoff/owner-decisions.md` (D6 script size, D7 headers) and tasks 13.4 (real contract) and 13.5 are not ticked.
