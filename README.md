# SilkCode Module 4 — Utilities & Operating Expenses

SSW3200 Digital Entrepreneurship · Group 5 — SilkCode Sdn. Bhd.
**Client:** IKES Nanding Enterprise, Taman Sri Nanding, Hulu Langat, Selangor.

Module 4 of the IKES Smart Business Management System (IKES-SBMS) records utilities and operating expenses, attaches receipts, allocates shared costs to products/batches, monitors budgets and payment deadlines, and produces monthly reports and exports. This is a prototype without full authentication: lightweight `users` / `role` records support owner, approver and staff-adoption demonstrations only.

## Live Demo

| Service | URL |
|---|---|
| Frontend (Vercel) | <https://silkcode-module4.vercel.app> |
| Backend API (Railway) | <https://silkcode-module4-production.up.railway.app> |
| Health check | <https://silkcode-module4-production.up.railway.app/api/health> → `{"status":"OK"}` |

The hosted demo runs the same 10-page English UI and API as this repository, backed by a Railway MySQL service and a persistent receipt volume. It is a prototype with no login: use synthetic receipts only and do not upload private customer documents. The hosted database is seeded with the demonstration baseline described in [Demo data baseline and reset](#demo-data-baseline-and-reset).

## Tech stack

| Layer | Stack |
|---|---|
| Database | MySQL 8.0+ (`silkcode_module4`, 13 tables) |
| Backend | Node.js + Express 5 + mysql2/promise + cors/helmet/morgan/dotenv/multer/exceljs/pdfkit/@json2csv/plainjs |
| Frontend | React 19 + Vite + React Router + Recharts + jsPDF/autoTable |

## Local setup

Prerequisites: Node.js 20+ (22 recommended) and MySQL 8.0+.

### 1. Database

```bash
# From the repository root, using your MySQL account:
mysql -u <DB_USER> -p < database/schema.sql
mysql -u <DB_USER> -p < database/seed.sql
```

`schema.sql` **drops and recreates** `silkcode_module4`. Never run it against real client data.
`seed.sql` is the small structural baseline (6 expenses, 4 budgets). For demos, screenshots or the hosted preview, load the optional demonstration dataset instead **after** `schema.sql`:

```bash
mysql -u <DB_USER> -p < database/seed-demo.sql
```

`seed-demo.sql` clears Module 4 rows and inserts 18 synthetic expenses totalling **MYR 14,820.50** (MYR 11,690.50 paid, 4 upcoming bills of MYR 2,450.00, 2 overdue bills of MYR 680.00), 5 budgets totalling MYR 18,000.00, 2 allocation rules with 2 completed runs (including `Maruku RM35.00 / 100 packs = RM0.35/pack`), and 2 approval records. Both `schema.sql` and `seed.sql` remain unchanged.

### 2. Backend

```bash
cd backend
npm ci
cp .env.example .env
# Edit .env and fill in DB_USER and DB_PASSWORD
npm run db:check     # verifies MySQL connectivity
npm run dev          # http://localhost:3000
```

Environment variables (`backend/.env`):

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | HTTP port (Railway injects this) |
| `CLIENT_ORIGIN` | *(empty)* | Exact frontend origin(s), comma-separated, or `*` for open demo CORS. Empty = any origin allowed **only outside production**; in production an exact origin is required |
| `NODE_ENV` | *(unset locally)* | Set `production` on Railway; with `CLIENT_ORIGIN` empty, production CORS denies cross-origin requests |
| `DB_HOST` | `127.0.0.1` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_NAME` | `silkcode_module4` | Database name |
| `DB_USER` | *(required)* | MySQL user |
| `DB_PASSWORD` | *(required)* | MySQL password |
| `UPLOAD_DIR` | `uploads` | Receipt directory; mount a persistent volume and set `/data/receipts` on Railway |

### 3. Frontend

```bash
cd frontend
npm ci
cp .env.example .env   # optional locally; Vite proxies /api -> localhost:3000
npm run dev            # http://localhost:5173
npm run build          # production bundle in frontend/dist
```

`frontend/.env.example`:

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | *(empty → `/api` via Vite proxy)* | Deployed backend origin, e.g. `https://silkcode-module4-production.up.railway.app/api` (with or without the `/api` suffix). Injected at build time — redeploy after changing it |

## Demo data baseline and reset

The demo database (local and hosted) is loaded from `database/seed-demo.sql`.

| Metric | Baseline |
|---|---|
| Expenses | **18** records, total **MYR 14,820.50** |
| Paid / outstanding | MYR 11,690.50 / MYR 3,130.00 |
| Upcoming / overdue bills | 4 bills (MYR 2,450.00) / 2 bills (MYR 680.00) |
| Budgets | 5 records, MYR 18,000.00 (82.3% usage on the demo month) |
| Other | 2 allocation rules, 2 completed runs, 2 approvals, 5 cost centres, 3 users |
| Worked example | Maruku `RM35.00 ÷ 100 packs = RM0.35/pack` |

**Reset (destructive — only on a demo database):** `seed-demo.sql` starts with `USE silkcode_module4;` and deletes all Module 4 rows before re-inserting the baseline, so a routine reset only needs the seed file:

```bash
# Local
mysql -u <DB_USER> -p < database/seed-demo.sql

# Hosted (Railway public/proxy host and port from the MySQL service variables)
mysql -h <MYSQL_PUBLIC_HOST> -P <MYSQL_PUBLIC_PORT> -u <MYSQLUSER> -p < database/seed-demo.sql
```

For a **fresh instance** run `database/schema.sql` first (it drops and recreates `silkcode_module4`), then `database/seed-demo.sql`. Verify with:

```sql
SELECT COUNT(*), SUM(amount), SUM(amount_paid) FROM expenses;   -- 18 | 14820.50 | 11690.50
SELECT SUM(budget_amount) FROM budgets;                        -- 18000.00
```

Receipt files are stored outside MySQL in `UPLOAD_DIR` (`/data/receipts` on Railway); after a reset, clear any orphaned files there if you want a fully clean demo. `database/schema.sql` and `database/seed.sql` are never modified by the reset.

## API overview

Base URL: `http://localhost:3000` locally, `https://silkcode-module4-production.up.railway.app` on the hosted demo · Prefix: `/api/v1` · Health: `GET /api/health` → `{"status":"OK"}`. Full contract: [`docs/api-spec.md`](docs/api-spec.md).

| Area | Endpoints |
|---|---|
| Expenses | `GET/POST /api/v1/expenses`, `GET/PUT/DELETE /api/v1/expenses/:id`, `PATCH /api/v1/expenses/:id/payment` |
| Receipts | `POST/GET /api/v1/expenses/:id/receipt`, `GET /uploads/:name` (alias `GET /api/uploads/:name`) |
| Budgets | `GET/POST /api/v1/budgets`, `GET /api/v1/budgets/variance`, `GET /api/v1/budgets/summary` |
| Reminders | `GET /api/v1/reminders?days=7` |
| Reports | `GET /api/v1/reports/monthly`, `/by-category`, `/by-cost-center`, `/trend` |
| Exports | `GET /api/v1/export/excel`, `/csv`, `/pdf` (all accept `?month=YYYY-MM`) |
| Allocations | `GET/POST /api/v1/allocation-rules`, `POST /api/v1/allocations/run`, `GET /api/v1/allocations?month=`, `GET /api/v1/allocations/runs` |
| Approvals | `GET/POST /api/v1/approvals` |
| Meta | `GET/POST /api/v1/cost-centers`, `/expense-categories`, `GET /api/v1/users` |

`is_overdue` is computed dynamically (`due_date < CURDATE()` and `amount_paid < amount` and `payment_status != 'Paid'`). Duplicate allocation runs for the same expense return HTTP 409; the remaining rounding difference is assigned to the last snapshot so totals always match.

## Tests

```bash
cd backend
npm test                                  # HTTP/CORS/error tests (no DB required)
# With a configured MySQL database, also run the receipt/metadata suite:
TEST_MYSQL=1 npm test                     # Windows PowerShell: $env:TEST_MYSQL="1"; node --test
```

Frontend production build: `cd frontend && npm run build`.

## Deployment (Railway + Vercel)

No credentials or tokens are stored in this repository.

1. **MySQL on Railway:** create a MySQL service, then import `database/schema.sql` and (optionally) `database/seed-demo.sql` using the public/private connection credentials from Railway's service variables.
2. **Backend on Railway:** create a service from this repository with **Root directory = `backend`**, Build command `npm ci`, Start command `npm start`. Set `NODE_ENV=production`, `CLIENT_ORIGIN` to the exact Vercel frontend origin, `DB_HOST`/`DB_PORT`/`DB_NAME`/`DB_USER`/`DB_PASSWORD` from the MySQL service, and `UPLOAD_DIR=/data/receipts`; leave `PORT` to Railway's injected value. Add a persistent volume mounted at `/data` with **one** application instance (local filesystem receipt storage). The upload directory is created automatically on first upload. Verify `GET /api/health`, then verify a receipt upload and download after a restart.
3. **Frontend on Vercel:** create a project from this repository with **Root directory = `frontend`**, Framework Preset `Vite`, Build command `npm run build`, Output directory `dist`. Set `VITE_API_BASE_URL` to the Railway backend URL ending in `/api` (e.g. `https://silkcode-module4-production.up.railway.app/api`); this value is injected at build time, so redeploy after changing it.
4. **CORS:** set Railway `CLIENT_ORIGIN` to the exact Vercel origin (no trailing slash, no `/api` suffix) and restart the backend service so `app.js` reloads the value. `*` may be used temporarily during setup, but avoid it before authentication is added. With `NODE_ENV=production` and an empty `CLIENT_ORIGIN`, all cross-origin requests are denied.
5. **Data hygiene:** the prototype has no login; use synthetic receipts only, and do not upload private customer documents until access control is implemented. Back up MySQL and the receipt volume together. The current deployment is listed under [Live Demo](#live-demo); its baseline can be restored with [seed-demo.sql](#demo-data-baseline-and-reset).

## Prototype scope and future work

In scope: F01–F10, F12 (simplified approval log), F15 (lightweight users/roles).

**Future Work (not implemented in this prototype):** F11 recurring expense scheduling and auto-posting, F13 full authentication and role-based access control, F14 multi-user notifications / email reminders, F16 native mobile app, F17 full cross-module integration with Modules 1 and 7 (integration read endpoints are documented in `docs/api-spec.md`).
