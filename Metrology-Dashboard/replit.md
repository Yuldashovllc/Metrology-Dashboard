# Zavod Metrologiya Nazorati Tizimi

A factory metrology control system for tracking instrument calibration deadlines. Engineers see at a glance which instruments are overdue, expiring soon, or healthy — with a searchable, filterable dashboard table and full CRUD support.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/metrologiya run dev` — run the frontend (port 22662)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- First admin (only used when the `users` table is empty): `ADMIN_USERNAME`, `ADMIN_PASSWORD` (min 10 chars). Remove `ADMIN_PASSWORD` after the first start.
- Optional env: `SESSION_HOURS` (default 12), `CORS_ORIGIN` (comma-separated; leave unset when frontend and API share one domain), `COOKIE_SECURE` (`true`/`false`, default: secure in production)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- Frontend: React + Vite + Tailwind CSS + shadcn/ui
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for all API contracts)
- `lib/db/src/schema/instruments.ts` — Drizzle schema for instruments table
- `artifacts/api-server/src/routes/instruments.ts` — API route handlers
- `artifacts/metrologiya/src/pages/dashboard.tsx` — Main dashboard page
- `artifacts/metrologiya/src/pages/instrument-form.tsx` — Add instrument form
- `artifacts/metrologiya/src/pages/instrument-detail.tsx` — Instrument detail/edit

## Architecture decisions

- Auth: username + password, sessions in the `sessions` table (only the SHA-256 of the cookie token is stored), passwords hashed with Node `crypto.scrypt`. Cookie `metro_sid` is httpOnly, SameSite=Lax.
- Roles: `admin` (bo'lim xodimi — full access, manages users) and `viewer` (sex vakili — read only). Every `/api` route except `/healthz` and `/auth/login` needs a session; POST/PATCH/DELETE need `admin`.
- Requests (`requests` table, `/requests`): any signed-in user can create one; viewers see only their own; only `admin` changes status (yangi → qabul → bajarildi / rad) or deletes. The router is mounted before the admin-only write guard.
- Department page (`/about`): static content in `artifacts/metrologiya/src/lib/department.ts` (tasks, services with legal basis, regulatory documents with a verified flag, contacts). Contacts are placeholders (`—`); edit that file to fill them in. Visible to every role.
- 12-month plan (`/plan`): groups instruments by `keyingiQiyoslov` month for the next 12 months, overdue in its own column; workshop filter; CSV export (UTF-8 BOM, `;` separator) for one month or the whole plan. Built on the client from `GET /instruments`, no schema change.
- Themes: colors in pages go through CSS variables in `artifacts/metrologiya/src/theme.css` (each `--c-xxxxxx` is named after the original Klassik hex). Two styles (Klassik, Sanoat) × light/dark, chosen in the sidebar and kept in the browser's localStorage. Print always uses Klassik light. A third style, Korxona, uses colors taken from the company logo (`public/logo-korxona.png`), shown in the sidebar and on the login page only in that style.
- Auth and request endpoints (`/auth/*`, `/users`, `/requests`) are not in `openapi.yaml` yet; the frontend calls them with plain `fetch` (`artifacts/metrologiya/src/lib/auth.tsx`).

- Status (`active`, `due_soon`, `overdue`) and `qolganKun` (days remaining) are computed at query time on the server — not stored in DB — so they always reflect today's date accurately.
- `keyingiQiyoslov` (next calibration date) is stored as a `date` column (YYYY-MM-DD) in PostgreSQL.
- The `/instruments/summary` route is registered before `/instruments/:id` to prevent "summary" being captured as an id parameter.
- All UI text is in Uzbek language.

## Product

- Dashboard with 4 summary cards (total, active, due-soon, overdue counts)
- Filterable/searchable instrument table with color-coded status badges
- Add new instrument form with date picker
- Instrument detail view with inline editing and delete confirmation
- Status color coding: green (>30 days), amber (0–30 days), red (overdue)

## User preferences

- UI language: Uzbek
- Status thresholds: >30 days = active (yashil/green), 0–30 days = due soon (sariq/amber), <0 = overdue (qizil/red)

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml`
- Always run `pnpm --filter @workspace/db run push` after changing the DB schema
- Do not restart the frontend workflow while the design subagent is still running

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details

## Sexlar ro'yxati
- Rasmiy sexlar bitta joyda: `lib/db/src/sexlar.ts` (`SEXLAR`). Server ishga tushganda ularni `workshops` jadvaliga yozadi, formalar ro'yxatni `GET /api/workshops/official` dan oladi.
- Yangi asbob faqat ro'yxatdagi sex bilan qo'shiladi; Excel importda ruscha yoki qisqa nom ham taniladi (`normalizeSex`), tanilmagan qator saqlanmaydi.
- Eski nomli asboblar "Sexlar" sahifasida belgilanadi; admin ularni `POST /api/workshops/rename` orqali rasmiy sexga ko'chiradi (asboblar va so'rovlar birga).
