# FolioForge

A no-login portfolio builder that runs in your browser. Choose from eleven templates, import public GitHub projects or LinkedIn's official CSV export, select what to include, and preview your portfolio as you edit.

## Guest mode

- Click **Get started** to open the builder; no account or database is required.
- Import public GitHub profile details and repositories, then choose which to add. Import LinkedIn data from official CSV exports; a LinkedIn URL is saved as a link but is not scraped.
- Drafts and uploaded profile photos stay in this browser using local storage.
- Download a README or JSON backup, restore a JSON backup on another device, or print the portfolio to PDF.
- Online publishing, resume imports, cloud sync, and multi-device access are not available in this browser-only mode.

## Run locally

```powershell
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No `.env` file or PostgreSQL setup is required for the guest builder.

## Local data

Portfolio data and LinkedIn CSV exports are processed in the browser and are not uploaded to the application server. GitHub imports request public data from GitHub's API. Clearing the browser's site data removes the saved draft, so download a JSON backup if you want to keep it. The privacy page describes this behavior.

## Legacy backend

Database-backed API routes and their PostgreSQL schema remain in the repository but are not used by the guest builder. To work on those routes, set `DATABASE_URL` in `.env`, start PostgreSQL, and run:

```powershell
npm run db:push
```

## Validation

```powershell
npm run typecheck
npm run lint
npm test -- --exclude tests/integration/database.test.ts
npm run build
```

The database integration suite requires a running PostgreSQL instance. End-to-end tests use Playwright:

```powershell
npx playwright install chromium
npm run test:e2e
```

## Project structure

```text
src/
  app/                  Next.js routes; /builder is the local guest experience
  components/           marketing, local builder, dashboard and editor UI
  features/              templates, README generation, import/export and legacy APIs
  portfolio-kit/        shared portfolio renderer, layouts, themes and CSS
  schemas/               Zod schemas for portfolio and profile content
  db/                    Drizzle/PostgreSQL schema for legacy server features
tests/                   unit, integration and Playwright tests
```
