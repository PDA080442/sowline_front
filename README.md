# SowLine

Web client for SowLine: map a spreadsheet or Google Sheet onto a Jira project, preview the publish plan, and send the issues. The UI is in Russian. This repository is the frontend; the API lives in [sowline_back](https://github.com/PDA080442/sowline_back).

## Requirements

- Node.js `^20.19.0` or `>=22.12.0` (see `engines` in `package.json`)
- npm
- A running SowLine API, by default at `http://127.0.0.1:8000`

## Setup

```sh
npm install
cp .env.example .env.local
npm run dev
```

The dev server is at `http://127.0.0.1:5173`.

### Environment

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | API origin, no trailing slash. Leave it empty to use the Vite dev proxy. |

`.env.example` is the template. Vite loads `.env.local` and does not commit it.

When `VITE_API_BASE_URL` is empty, `vite.config.ts` proxies `/api` to `http://127.0.0.1:8000`. Set the variable when the API is on another host. A production build calls that origin directly, so the API must allow this app's origin.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with the API proxy |
| `npm run build` | Type-check and production build into `dist/` |
| `npm run preview` | Serve `dist/` (used by CI end-to-end tests, port 4173) |
| `npm run test:unit` | Vitest unit tests. In CI, add `-- --run` |
| `npm run test:e2e` | Playwright. Install browsers once with `npx playwright install` |
| `npm run lint` | oxlint and ESLint |

GitHub Actions (`.github/workflows/ci.yml`) runs lint, unit tests, the production build, and the Chromium smoke test on every push and pull request. The smoke test expects the dashboard title after `npm run build`.

## Demo flow

Use an owner or admin account for Jira setup and publish. Editors can prepare drafts; viewers can read.

1. Start the API, then `npm run dev`.
2. Open `/auth/register`, create an account, and sign in at `/auth/login`.
3. Open `/workspace/select` and create a workspace.
4. In the sidebar, **Настройки** opens `/workspace/jira`. Add a Jira connection and confirm the account.
5. **Источники** (`/workspace/sources`) — upload a file or connect a Google Sheet and keep a snapshot.
6. **Шаблоны** (`/workspace/templates`) — create a template, map columns to Jira fields, and check coverage.
7. **Импорты** — create a job from that template and source. Run a dry-run, read the plan and the validation errors, then publish. Owners and admins publish directly. A sandbox project key and a publish window are optional on the job page.
8. **История** (`/workspace/history`) lists finished dry-runs and publishes. The audit log is linked from that page.
9. **SLA** (`/workspace/sla`) shows success rate and average duration for a 1–90 day window, frequent errors, problem templates, queue depth, and stuck or failed jobs.
10. The bell and `/notifications` list unread notices (finished jobs, dry-runs, Jira connection failures, invites, critical failures). `/notifications/preferences` turns email and in-app delivery on or off per kind.

## Layout

- `src/views` — screens
- `src/components` — shared UI
- `src/composables/Requests` — API clients
- `src/models` — labels, plan trees, SLA formatting
- `e2e` — Playwright
