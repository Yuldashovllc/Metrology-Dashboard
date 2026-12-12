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
- Optional env: `APP_TIMEZONE` (default `Asia/Tashkent`; used for "today", status, email dates and the email schedule), `DUE_SOON_DAYS` (default 30, 1–365; the "yaqinlashmoqda" threshold), `SESSION_HOURS` (default 12), `CORS_ORIGIN` (comma-separated; leave unset when frontend and API share one domain), `COOKIE_SECURE` (`true`/`false`, default: secure in production)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- Frontend: React + Vite + Tailwind CSS + shadcn/ui
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Excel: `exceljs` (read and write, `.xlsx` only). The old `xlsx` (SheetJS) npm package was removed because its npm releases have unpatched vulnerabilities.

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
- Instrument detail view with inline editing and write-off (hisobdan chiqarish) confirmation
- Status color coding: green (> `DUE_SOON_DAYS`), amber (0 to `DUE_SOON_DAYS`), red (overdue)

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

## Hisobdan chiqarish (soft delete) va tarix
- `DELETE /api/instruments/:id` asbobni o'chirmaydi: `holat` = `hisobdan_chiqarilgan`, `hisobdan_chiqarilgan_at` yoziladi, tarixga "Hisobdan chiqarildi" qatori qo'shiladi.
- Ro'yxat, summary, sexlar, eksport, reja va email faqat `holat = ishlatilmoqda` asboblarni oladi (`activeInstruments()` in `artifacts/api-server/src/lib/status.ts`).
- Arxiv: `GET /api/instruments/archive`, sahifa `/archive` (admin menyusida). Tiklash: `POST /api/instruments/:id/restore`. Arxivdagi asbobni PATCH qilib bo'lmaydi (409).
- Bir xil nom + zavod raqami (katta-kichik harf va bo'shliqlar hisobga olinmaydi) ikkinchi marta qo'shilmaydi: POST va PATCH 409 qaytaradi, Excel import esa takroriy qatorni o'tkazib yuboradi va `duplicates` sonini qaytaradi.
- `calibration_history.changed_by` kim o'zgartirganini saqlaydi. Eski yozuvlarda bo'sh bo'ladi.

## Asbob kartasi
- Ixtiyoriy maydonlar: `turi`, `diapazon`, `aniqlik_sinfi`, `oxirgi_qiyoslov` (date), `mpi_oy` (qiyoslashlararo interval, 1–240 oy), `guvohnoma_raqami`, `tashkilot`. Formada umumiy komponent: `artifacts/metrologiya/src/components/karta-maydonlari.tsx`.
- Oxirgi qiyoslash va MPI kiritilsa, forma keyingi sanani taklif qiladi (oy qo'shish, oy oxiri qisqartiriladi: 31-yanvar + 1 oy = 28/29-fevral). Excel importda keyingi sana bo'sh bo'lsa, shu yo'l bilan hisoblanadi.
- Tekshiruvlar: oxirgi qiyoslash bugundan keyin bo'lmaydi va keyingi sanadan oldin bo'lishi kerak.
- `holat` qiymatlari: `ishlatilmoqda`, `tamirda`, `konservatsiyada` (formada tanlanadi) va `hisobdan_chiqarilgan` (faqat DELETE orqali). Holat o'zgarishi tarixga yoziladi.
- Konservatsiyadagi asbobning `status` qiymati `konservatsiya`: u yaqinlashgan/muddati o'tgan sanog'iga, xatga va 12 oylik rejaga kirmaydi, lekin ro'yxatda ko'rinadi.
- Excel import sarlavhalarni nomi bo'yicha taniydi (`SARLAVHA_QOIDALARI` in `routes/import.ts`), shuning uchun eksport fayli ham qayta import qilinadi. Shablonda "Ko'rsatma" varag'i bor.

## Tezlik: filtrlar bazada, sahifalab ko'rsatish
- Ro'yxat filtrlari (holat, sex, qidiruv) `artifacts/api-server/src/lib/instrument-query.ts` da SQL sharti sifatida yoziladi. Holat qoidasi `lib/status.ts` dagi `computeStatus` bilan bir xil bo'lishi shart: birini o'zgartirsangiz, ikkinchisini ham o'zgartiring.
- Boshqaruv paneli `GET /api/instruments/page` dan 50 tadan oladi (`limit` 1–200, `offset`), muddati eng yaqini birinchi. `GET /api/instruments` to'liq ro'yxat sifatida qoladi (chop etiladigan hisobot va sex sahifasi uchun). Statistika `GET /api/instruments/statistics` dan (sonlar, oylar bo'yicha qo'shilganlar, eng yaqin 10 ta), reja `GET /api/instruments/plan?sex=` dan (muddati o'tgan + 12 oy, konservatsiyasiz, keyinroqlar soni va sexlar ro'yxati) oladi.
- Umumiy sonlar, sexlar va xabarnoma sonlari bazada `count(*) filter (...)` bilan hisoblanadi.
- Qidiruv kirill harflarini `translate()` bilan kichraytiradi, chunki baza tili "C" bo'lsa `lower()` kirillni o'zgartirmaydi.
- Indekslar: `instruments(holat, keyingi_qiyoslov)`, `instruments(sex)`, `calibration_history(instrument_id)`. Birlashtirilgandan keyin `post-merge.sh` ularni o'zi qo'shadi.
- Asbob o'zgarganda frontendda `refreshInstruments(queryClient)` chaqiriladi: u `/api/instruments...` bilan boshlanadigan hamma so'rovlarni yangilaydi.

## Ishonchlilik: tranzaksiyalar, takror qulfi, xatolar
- Import 1 000 qatordan qismlab yoziladi (PostgreSQL bitta so'rovda 65 535 tadan ortiq parametr olmaydi; bir qatorda 13 maydon). Butun import bitta tranzaksiyada: xato bo'lsa, fayldan hech narsa saqlanmaydi. 15 000 qatorli fayl sinovda ~3 soniyada o'tdi.
- Takror asbob (nom + zavod raqami, katta-kichik harf va chetdagi bo'shliqsiz) tekshiruvi va yozish `lib/takror.ts` dagi `takrorQulfi()` ostida bajariladi (`pg_advisory_xact_lock`). Qo'lda qo'shish, nom/raqamni o'zgartirish va import shu qulfni ishlatadi, shuning uchun bir vaqtdagi ikki so'rov bir xil asbobni ikki marta yoza olmaydi. Bazada unique indeks qo'yilmadi: eski takror yozuvlar bo'lsa, `db push` to'xtab qolardi.
- Tahrirlash (PATCH) tarix yozuvlari va yangilashni bitta tranzaksiyada bajaradi, qator `FOR UPDATE` bilan qulflanadi.
- `/api` dagi kutilmagan xato JSON bilan qaytadi (`{ error }`), tafsilot faqat server jurnaliga yoziladi. Buzuq JSON 400, 10 MB dan katta fayl 413, noma'lum API manzili 404.

## Avtomatik testlar va CI
- Testlar `artifacts/api-server/tests/` da, Vitest bilan. Ishga tushirish: `pnpm run test`.
- `hisob.test.ts` bazasiz ishlaydi: holat qoidasi (`computeStatus`), sanalar (`addMonths`, `addDays`, Toshkent vaqti), Excel qatorlarini o'qish, takror kaliti.
- `api.test.ts` haqiqiy PostgreSQL bazasida ishlaydi: kirish va ruxsatlar, takror asboblar va qulf, tahrirlash tarixi va tranzaksiya, 6 000 qatorli import, statistika, reja, sahifalash, JSON xatolar. Buning uchun alohida bo'sh baza kerak: `TEST_DATABASE_URL=postgresql://.../metrologiya_test pnpm run test`. Avval shu bazada `DATABASE_URL=<o'sha manzil> pnpm --filter @workspace/db run push`.
- Ehtiyot: API testlari bazadagi hamma jadvallarni tozalaydi. Shuning uchun baza nomida "test" bo'lmasa, testlar ishlamay to'xtaydi. Hech qachon ishchi bazaning manzilini bermang. `TEST_DATABASE_URL` berilmasa, API testlari o'tkazib yuboriladi.
- GitHub Actions (`.github/workflows/ci.yml`, repo ildizida): har push va PR da paketlar, tiplar, ikkala build va testlar PostgreSQL 16 bilan tekshiriladi.

## Kompyuterda ishlatish (Docker)
- `Dockerfile` bitta obraz yig'adi: frontend (`vite build`) va API (`esbuild`). Konteynerda API server sayt sahifalarini ham beradi: `STATIC_DIR` o'zgaruvchisi bor bo'lsa `app.ts` shu papkani statik fayl sifatida beradi, noma'lum sahifa manzillariga `index.html` qaytaradi. Replit'da `STATIC_DIR` yo'q, u yerda xatti-harakat o'zgarmagan.
- `docker-compose.yml`: `app` + `db` (postgres:17-alpine, `db-data` nomli hajm, `./zaxira` zaxira papkasi). Sayt odatda faqat `127.0.0.1:3000` da ochiladi (`APP_BIND`, `APP_PORT`).
- `docker/start.sh` har ishga tushishda `drizzle-kit push` qiladi (post-merge.sh bilan bir xil), keyin serverni yoqadi.
- Sozlamalar `.env` da (namuna: `.env.example`). `.env` va `zaxira/` gitga kirmaydi.
- Obraz `linux/amd64`: lockfile faqat linux-x64 glibc uchun (pnpm-workspace.yaml overrides).
- To'liq qo'llanma (o'rnatish, Replit'dan ko'chirish, zaxira): `docs/kompyuterda-ishlatish.md`.
