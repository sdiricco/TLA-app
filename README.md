# TLA App — Tennis League Administration

TLA App is a client-side web application for **organising and managing tennis tournaments**. The current frontend is built with Vue and Vite; a separate Node/Express backend can now be introduced for auth and business APIs.

## Features at a glance

- 🎾 Create and manage tournaments (knockout, round-robin, or mixed formats)
- 🧭 Organizer profiles with attributed tournaments and list filtering
- 👤 Player registry with seeding support
- 🏆 Automatic draw generation with manual adjustment
- 📊 Real-time standings and bracket visualisation
- 💾 Offline-capable — data persists via `localStorage`

## Getting started

```bash
npm install
npm run dev
```

## End-to-end tests

The Playwright smoke suite starts Vite automatically and uses the local MSW API:

```bash
npx playwright install chromium
npm run test:e2e
```

See [E2E testing](docs/testing/e2e.md) for UI mode, reports and test conventions.

## Backend

The backend entrypoint lives under `server/` and currently exposes:

- `GET /api/health`
- `POST /api/auth/login`
- `POST /api/auth/register`
- `POST /api/auth/logout`
- `GET /api/auth/me` with a Supabase bearer token
- `GET /api/auth/profile`
- `GET /api/health/db` when `DATABASE_URL` is configured

Run it with:

```bash
npm run dev:server
```

The frontend reads `VITE_API_URL` to send auth traffic to Express, while the existing mock layer still covers the remaining `/api/*` data routes until we migrate them one by one.

### Email confirmation redirects

In Supabase, configure **Authentication → URL Configuration** with the production
frontend origin as the Site URL. Add the production frontend origin and the local
development origins (for example `http://localhost:5173/`) to the allowed Redirect
URLs. Registration and resend requests use the browser origin as their callback;
after verification, the Vue application consumes the Supabase token and shows an
explicit confirmation result.

## Vercel Frontend Deploy

The Vue application is deployed on Vercel from `master`. `vercel.json` rewrites
every path to `index.html`, so links shared to a page (for example
`/tournaments/<id>`) open the app instead of Vercel's 404 page. Static files in
`dist/` still take precedence over the rewrite.

## Fly.io Deploy

The backend is prepared for Fly.io with:

- `Dockerfile`
- `fly.toml`
- server listening on `PORT` when present

Before deploying, set these Fly secrets:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SECRET_KEY` (solo backend, necessario per la cancellazione degli account)
- `DATABASE_URL`
- `CORS_ORIGIN` is optional while we keep CORS open during this phase

Production deploys from `master` run the versioned SQL migrations in
`supabase/migrations/` before updating the Fly application. Configure the
repository secret `SUPABASE_DB_URL` with the production PostgreSQL connection
string used by the deployment workflow. If a migration fails, the Fly deploy
does not start.

Then deploy with:

```bash
fly launch
fly secrets set SUPABASE_URL=... SUPABASE_ANON_KEY=... SUPABASE_SECRET_KEY=... DATABASE_URL=...
fly deploy
```

`fly.toml` lets Fly stop the machine when idle (`min_machines_running = 0`), so
the first request after a pause waits roughly 20 seconds for it to boot. The
frontend pings `/api/health` at startup to start the boot early and, when an API
request stays pending for more than 3 seconds without a recent answer, shows a
notice explaining the wait (`src/services/serverWakeUp.ts`).

## Database

The backend uses Prisma with PostgreSQL. The schema separates account identity
(`Profile`), sports identity (`Player`), organization access
(`OrganizationMembership`), tournaments and their registrations, phases,
groups and matches, plus the organization request workflow.

`profiles.role` is reserved for the platform-wide administrator capability.
Organization permissions are scoped through `organization_memberships`; a
profile can therefore be both a player and an organization owner or admin.

Generate the Prisma client with:

```bash
npm run prisma:generate
```

## Releases

Commit messages and pull request titles follow
[Conventional Commits](https://www.conventionalcommits.org/):

```text
feat(tournaments): add doubles brackets
fix(auth): refresh expired sessions
docs: explain the release workflow
```

Husky and Commitlint validate new commits locally, while GitHub Actions validates
pull request titles and commits. Pushes to `master` run a full build and then
Semantic Release determines the next version:

- `fix` produces a patch release.
- `feat` produces a minor release.
- `BREAKING CHANGE` in the footer, or `!` after the type/scope, produces a major
  release.

Releases are published as Git tags and GitHub Releases with generated notes.
This private application is not published to npm. Run `npm run release:dry-run`
with a suitable GitHub token when release analysis must be tested locally.

## Documentation

| Document | Description |
|---|---|
| [Documentation index](docs/README.md) | Entry point and documentation conventions |
| [Technologies](docs/technologies.md) | Frontend stack and build tooling |
| [Architecture](docs/architecture.md) | Folder structure, layers and routing |
| [Requirements](docs/requiremnts/project-requirements.md) | Requisiti funzionali, non funzionali e criteri di accettazione tracciabili |
