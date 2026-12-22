# Metrology Dashboard

Web app for tracking calibration and verification of measuring instruments at an industrial plant.

Engineers see at a glance which instruments are overdue, due soon or fine, plan next year's verification work and keep reference standards, documents and requests in one place. The interface is in Uzbek.

> 🇺🇿 O'zbekcha qisqacha tavsif pastda.

## Features

- **Dashboard:** total, active, due-soon and overdue counts; searchable, filterable instrument table with colour-coded status.
- **Instruments:** add, edit, write off (soft delete) with full change history; printable labels with QR codes and a QR scanner.
- **12-month plan:** instruments grouped by next calibration month, filter by workshop, CSV export.
- **Excel import/export** (`.xlsx`) with workshop name normalisation.
- **Reference standards (etalonlar), documents, meters (hisoblagichlar)** and a small knowledge base.
- **Requests** from workshops, with status flow (new → accepted → done / rejected).
- **Roles:** admin (department staff) and viewer (workshop representative); session-based auth, scrypt password hashing.
- Status is computed on the server from today's date, so it never goes stale. "Due soon" threshold is configurable (`DUE_SOON_DAYS`, default 30).

## Tech stack

pnpm workspaces · Node.js 24 · TypeScript · Express 5 · React + Vite + Tailwind + shadcn/ui · PostgreSQL + Drizzle ORM · Zod · OpenAPI + Orval codegen · exceljs

## Quick start

Requirements: Node.js 24, pnpm, PostgreSQL.

```bash
cd Metrology-Dashboard
pnpm install
export DATABASE_URL=postgresql://user:password@localhost:5432/metrology
export ADMIN_USERNAME=admin
export ADMIN_PASSWORD=change-me-please   # min 10 chars, only used on first start
pnpm --filter @workspace/db run push
pnpm --filter @workspace/api-server run dev      # API on :8080
pnpm --filter @workspace/metrologiya run dev     # web app
```

Docker: `docker compose up` (see `Metrology-Dashboard/docs/kompyuterda-ishlatish.md`, in Uzbek).

Optional settings: `APP_TIMEZONE` (default `Asia/Tashkent`), `DUE_SOON_DAYS`, `SESSION_HOURS`, `CORS_ORIGIN`, `COOKIE_SECURE`.

## Project layout

| Path | What |
|---|---|
| `lib/api-spec/openapi.yaml` | API contract (source of truth) |
| `lib/db/src/schema/` | Database schema |
| `artifacts/api-server/` | Express API |
| `artifacts/metrologiya/` | React frontend |

## O'zbekcha

O'lchash vositalarining qiyoslov (поверка) va kalibrlash muddatlarini kuzatish uchun veb-ilova. Muddati o'tgan, yaqinlashayotgan va joyidagi asboblar, 12 oylik reja, etalonlar, hujjatlar, sexlar so'rovlari, Excel import/eksport va QR yorliqlar bir joyda.

## Author

Ruslan Yuldashov, instrumentation & metrology engineer (KIPiA).

## License

[MIT](LICENSE)
