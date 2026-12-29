# Frontend Test Record — Zhao Fangxuan

Date: 2026-12-30  
Tester: Zhao Fangxuan  
Branch: feature/frontend-reports  
Environment: Vite dev server (http://localhost:5173) + mock API implementing `docs/api-spec.md`
(Playwright headless Chromium, 1280×900 desktop and 390×844 mobile)

> The UI checks below were run against a mock API that follows the response shapes in
> `docs/api-spec.md` and the route implementations on `feature/backend-expenses` and
> `feature/backend-allocation`. They should be re-run against the real Express + MySQL backend
> after the backend PRs are merged.

## Page rendering

| # | Page | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | `/reports` | Title "Monthly Reports", KPI cards, 2 charts, status breakdown, summary | Rendered, 3 network calls OK | PASS |
| 2 | `/allocation` | Title "Cost Allocation", run panel, rules, run history, integration table | Rendered | PASS |
| 3 | `/budgets` | Title "Budgets & Variance", stats, chart, table, form | Rendered | PASS |
| 4 | `/payments` | Title "Payments & Reminders", overdue + upcoming tables | Rendered | PASS |
| 5 | `/cost-centers` | Cost centre cards + add form + categories | Rendered | PASS |
| 6 | `/approvals` | Pending / Approved tabs | Rendered | PASS |
| 7 | `/users` | Role cards + team table | Rendered | PASS |

## Interactions

| # | Scenario | Action | Expected | Actual | Status |
|---|---|---|---|---|---|
| 8 | F08 export PDF | Click "Export PDF report" | PDF downloads | `SilkCode-Monthly-Report-2026-12.pdf`, 1 page, 29,483 bytes | PASS |
| 9 | F08 empty month | Previous month | Empty state shown | 3 empty-state blocks | PASS |
| 10 | F05 unit cost | View seeded run #1 | RM 35.00 ÷ 100 units = RM 0.35 | Shown | PASS |
| 11 | F05 run allocation | Click "Run allocation" | Success banner with run id | "Allocation run #2 completed - RM 350.00 allocated." | PASS |
| 12 | F05 create rule | New rule + save | Rule created and listed | Banner + 3 rule cards | PASS |
| 13 | F06 over budget | Load budgets | Over-budget rows marked red | 3 "Over budget" badges | PASS |
| 14 | F06 edit budget | Click Edit on a row | Form pre-filled | Notice shown, amount = 400 | PASS |
| 15 | F06 save budget | New line Catering / Fuel & Delivery 250 | Saved and variance refreshes | "Budget saved for ..." | PASS |
| 16 | F07 partial payment | Open editor, enter 60, save | Payment updated | "Payment for ... updated." | PASS |
| 17 | F07 mark paid | Click "Mark as paid" | Bill leaves reminder list | "marked as paid" banner | PASS |
| 18 | F10 add cost centre | Add "Event Booth" | Card appears | Banner + card listed | PASS |
| 19 | F12 approve | Click Approve on pending row | Expense moves to Approved tab | Banner + tab counts update | PASS |
| 20 | Mobile layout | 390px wide `/reports` | No horizontal page overflow | overflow = 0px | PASS |

## Console

No console errors or unhandled page errors on any visited page.

## Notes

- PDF verified with `pdfinfo` (1 page) and `pdftotext` (tables and summary complete).
- Extra screenshots captured during the run are not committed to keep the repository small;
  `docs/screenshots/` keeps the main page captures.
