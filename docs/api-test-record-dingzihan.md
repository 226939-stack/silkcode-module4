# API Test Record — Ding Zihan

Date: 2026-12-29  
Tester: Ding Zihan  
Branch: feature/backend-expenses  
Environment: Local Express http://localhost:3000 + MySQL silkcode_module4 (XAMPP)

## Tested Endpoints

| # | Method | Endpoint | Input | Expected | Actual | Status |
|---|---|---|---|---|---|---|
| 1 | POST | /api/v1/expenses | TNB Electricity 350.00, due 2026-12-15, created_by 1 | 201 + expense | id=7, is_overdue=true | PASS |
| 2 | GET | /api/v1/expenses?month=2026-12 | month=2026-12 | 200 + list | data array | PASS |
| 3 | GET | /api/v1/expenses/7 | id=7 | 200 + one expense | full expense + joined names | PASS |
| 4 | GET | /api/v1/expenses?category_id=1&payment_status=Pending&search=TNB | filters | filtered list | returned data | PASS |
| 5 | PUT | /api/v1/expenses/7 | update description/supplier | 200 + updated | description updated | PASS |
| 6 | PATCH | /api/v1/expenses/7/payment | Partially Paid, 150 | 200 + updated | payment_status/amount_paid updated, is_overdue=true | PASS |
| 7 | POST | /api/v1/budgets | cc=1, cat=1, 2026-12, 400 | 201 + budget | id=1, budget_amount=400.00 | PASS |
| 8 | GET | /api/v1/budgets?month=2026-12 | month=2026-12 | list | 4 budgets | PASS |
| 9 | GET | /api/v1/budgets/variance?month=2026-12 | month=2026-12 | budget vs actual | Electricity 400 vs 700, variance 300 / 75% | PASS |
| 10 | GET | /api/v1/reminders?days=7 | days=7 | upcoming + overdue | id=7 overdue; upcoming includes id=4,3,8,5 | PASS |
| 11 | GET | /api/v1/reports/monthly?month=2026-12 | month=2026-12 | monthly summary | count=8, total=1660.00, paid=860.00, outstanding=800.00 | PASS |
| 12 | GET | /api/v1/reports/by-category?month=2026-12 | month=2026-12 | grouped category | 6 categories, sum=1660.00 | PASS |
| 13 | GET | /api/v1/reports/by-cost-center?month=2026-12 | month=2026-12 | grouped cost center | 3 cost centers, sum=1660.00 | PASS |
| 14 | GET | /api/v1/export/excel?month=2026-12 | month=2026-12 | xlsx file | 7529 bytes generated | PASS |
| 15 | GET | /api/v1/export/csv?month=2026-12 | month=2026-12 | csv file | 8 rows, headers correct | PASS |
| 16 | DELETE | /api/v1/expenses/:id | temp id=9 | deleted + 404 | deleted, re-fetch 404 | PASS |

## Notes
- `is_overdue` dynamic: `due_date < CURDATE()` and `amount_paid < amount` and status not Paid.
- Budget variance = actual - budget.
- Exported csv/xlsx removed before commit.
- `backend/src/app.js` only adds 5 route mounts; `db.js`, `schema.sql`, `seed.sql`, `package.json` unchanged.