# SilkCode Module 4 — User Guide (Frontend Pages)

Module 4: Utilities & Operating Expenses — IKES Nanding Enterprise  
Frontend: React + Vite (JavaScript) · Charts: Recharts · PDF export: jsPDF + jspdf-autotable

This guide covers the pages delivered in the `feature/frontend-reports` branch (owner: Zhao Fangxuan):
F05 Cost Allocation, F06 Budgets, F07 Payments & Reminders, F08 Monthly Reports, F09 Export (PDF),
F10 Cost Centres, F12 Approvals (simplified) and F15 Team & Roles (simplified).

Screenshots in `docs/screenshots/` were captured from the running pages with demo data that matches
`database/seed.sql`.

## 1. Before you start

1. Start the backend (`cd backend && npm run dev`, http://localhost:3000) and the frontend
   (`cd frontend && npm run dev`, http://localhost:5173).
2. Make sure the MySQL database has been created from `database/schema.sql` and seeded from
   `database/seed.sql`.
3. Open http://localhost:5173 and use the top navigation to reach the Module 4 pages.

> The prototype has no real login. "Run by" / "Created by" selectors use the lightweight `users`
> list (F15) instead of authentication, which is a shared system-level module.

## 2. Page by page

### F08 · Monthly Reports — `/reports` ([screenshot](screenshots/01-monthly-reports.png))

Purpose: compare monthly spending by category and cost centre, review payment status and export the
monthly report.

- Pick a month with the month selector (`< December 2026 >`). "This month" jumps back to the current month.
- KPI cards show total expenses, amount paid, outstanding balance and average per transaction.
- "Spending by Category" (horizontal bar chart) and "Spending by Cost Centre" (donut + share list)
  use the `/api/v1/reports/*` endpoints.
- "Payment Status Breakdown" shows Paid / Partially Paid / Approved / Pending with amounts and shares.
- Export buttons: **CSV** and **Excel** download from the backend (`/api/v1/export/csv`,
  `/api/v1/export/excel`); **Export PDF report** builds a branded one-page A4 report in the browser
  (KPIs, category table, cost centre table, payment status table and summary notes).

### F09 · PDF export details

The PDF is generated client-side with jsPDF + jspdf-autotable and loads on demand (code-split), so
it does not increase the initial bundle. File name: `SilkCode-Monthly-Report-YYYY-MM.pdf`.
If a month has no expenses, the PDF still generates and notes that no expenses were recorded.

### F05 · Cost Allocation — `/allocation` ([screenshot](screenshots/02-cost-allocation.png))

Purpose: allocate a shared expense to products / batches / production hours / cost centres with a
rule, store a snapshot, and show the cost per unit.

- **Run Allocation** panel: choose the expense month, an expense, an allocation rule and "Run by"
  (from the users list), then press **Run allocation**.
- **Allocation Result** panel: shows total allocated, each target's weight/share and allocated amount.
  When the rule uses weights (Batch / Product / ProductionHours / CostCenter), the cost per unit is
  shown, e.g. `RM 35.00 ÷ 100 units = RM 0.35 per unit` (the Maruku example). For `FixedPercentage`
  rules the percentage shares are shown instead.
- **Allocation Rules**: every rule lists its targets and weights/percentages. **Use this rule**
  selects it for the next run. **New rule** opens a form (name, type, description, items with
  weight or percentage; "+ Add item" adds more targets).
- **Allocation Run History**: every run with date, expense, rule, total, target count, status and a
  **View** button that loads its snapshot into the result panel.
- **Allocations by Month — Integration View**: shows `GET /api/v1/allocations?month=YYYY-MM`, the
  endpoint shared with Module 1 (Product Costing) and Module 7.
- Rounding follows the backend rule: the remainder is assigned to the last item so the snapshot
  always adds up to the expense total.

### F06 · Budgets & Variance — `/budgets` ([screenshot](screenshots/03-budgets.png))

- Stat cards: total budget, actual spending, variance (actual − budget) and number of over-budget lines.
- **Budget vs Actual** chart: grey bars = budget, green = actual, red = over budget.
- **Budget Lines** table: cost centre, category, budget, actual, variance (RM and %), status badge
  and an **Edit** button that loads the line into the form below.
- **Add or Update Budget**: choose cost centre (or "All cost centres (shared)"), category,
  budget amount and optionally "Created by". Saving an existing combination updates its amount.

### F07 · Payments & Reminders — `/payments` ([screenshot](screenshots/04-payments-reminders.png))

- Choose the reminder window (3 / 7 / 14 / 30 days) to control which upcoming bills are listed.
- Stat cards: overdue amount, amount due within the window, and total outstanding.
- **Overdue Bills** and **Upcoming Bills** tables show due date (with "N day(s) overdue" / "Due in N
  day(s)"), description, supplier, cost centre, status badge, amount, outstanding balance.
- Row actions: **Mark as paid** (sets status Paid and amount paid = amount) or **Partial / other...**
  which opens an inline editor for the amount paid and status (Paid / Partially Paid / Approved /
  Pending).
- Overdue is calculated dynamically by the backend (due date passed, not fully paid, status not Paid).

### F10 · Cost Centres — `/cost-centres` ([screenshot](screenshots/05-cost-centres.png))

- Cards list all cost centres (CC-01 ...) with description and Active badge.
- **Add Cost Centre** form posts to `/api/v1/cost-centers` and refreshes the list.
- The bottom panel shows the expense categories grouped by parent group (read-only reference).

### F12 · Expense Approvals (simplified) — `/approvals` ([screenshot](screenshots/06-approvals.png))

- Two tabs: "Pending approval" and "Approved - awaiting payment".
- **Approve** moves a pending expense to Approved; **Return to pending** reverts it.
- Prototype scope: approvals are recorded through the expense payment status
  (Pending → Approved → Paid). The `approval_records` table is reserved for a future release with a
  dedicated approvals endpoint.

### F15 · Team & Roles (simplified) — `/users` ([screenshot](screenshots/07-team-roles.png))

- Lists prototype users, roles (Admin / Approver / Management / Staff) and emails, plus a short
  description of what each role does. Used to populate "Created by" / "Run by" selectors.

## 3. API endpoints used by these pages

| Page | Method & path |
|---|---|
| F08 Reports | `GET /api/v1/reports/monthly?month=`, `GET /api/v1/reports/by-category?month=`, `GET /api/v1/reports/by-cost-center?month=` |
| F09 Export | `GET /api/v1/export/excel?month=`, `GET /api/v1/export/csv?month=` (PDF is client-side) |
| F05 Allocation | `GET/POST /api/v1/allocation-rules`, `POST /api/v1/allocations/run`, `GET /api/v1/allocations/runs`, `GET /api/v1/allocations?month=` |
| F05 / F12 | `GET /api/v1/expenses`, `PATCH /api/v1/expenses/:id/payment` |
| F06 Budgets | `GET /api/v1/budgets?month=`, `GET /api/v1/budgets/variance?month=`, `POST /api/v1/budgets` |
| F07 Payments | `GET /api/v1/reminders?days=`, `PATCH /api/v1/expenses/:id/payment` |
| F10 / F15 | `GET/POST /api/v1/cost-centers`, `GET /api/v1/expense-categories`, `GET /api/v1/users` |

## 4. Notes and known limitations

- Full authentication is a shared system-level module; the user selectors are demo-only.
- Master-data selects fall back to the lists in `database/seed.sql` if `/api/v1/cost-centers`,
  `/api/v1/expense-categories` or `/api/v1/users` are not available, so the pages stay usable.
- The frontend uses its own scoped stylesheet (`src/styles/m4.css`, classes prefixed `m4-`) so the
  shared layout styles owned by the frontend lead remain untouched.
- Test evidence for these pages: `docs/frontend-test-record-zhaofangxuan.md`.
