# SilkCode Module 4 — API Specification

Module 4: Utilities & Operating Expenses
Project: IKES Smart Business Management System (IKES-SBMS)
Base URL (local): http://localhost:3000
API Prefix: /api/v1
Auth: Not implemented in prototype (lightweight users/role only)

## 1. General Rules

- All request/response bodies are JSON unless specified.
- Currency: MYR.
- Dates: ISO 8601 (YYYY-MM-DD), month format: YYYY-MM.
- Amounts: DECIMAL(12,2), returned as string or number consistently by each endpoint.
- Error format:

{
  "error": "Error message"
}

- Status codes:
  - 200 OK
  - 201 Created
  - 400 Bad Request
  - 404 Not Found
  - 500 Internal Server Error

## 2. Health Check

### GET /api/health
Check server availability.

Response 200:

{
  "status": "OK"
}

## 3. Expenses (F02 / F03 / F07)

### POST /api/v1/expenses
Create an expense record.

Request body:

{
  "transaction_date": "2026-12-01",
  "category_id": 1,
  "cost_center_id": 1,
  "description": "Electricity bill - December",
  "amount": 350.00,
  "supplier": "TNB",
  "payment_method": "Bank Transfer",
  "payment_status": "Pending",
  "amount_paid": 0.00,
  "due_date": "2026-12-15",
  "receipt_url": null,
  "created_by": 1
}

Response 201: created expense object.

### GET /api/v1/expenses
List expenses with optional filters:
- category_id
- cost_center_id
- payment_status
- month=YYYY-MM
- search

Response 200:

{
  "data": [
    {
      "id": 1,
      "transaction_date": "2026-12-01",
      "category_id": 1,
      "category_name": "Electricity",
      "cost_center_id": 1,
      "cost_center_name": "Central Kitchen",
      "description": "Electricity bill - December",
      "amount": "350.00",
      "supplier": "TNB",
      "payment_method": "Bank Transfer",
      "payment_status": "Pending",
      "amount_paid": "0.00",
      "due_date": "2026-12-15",
      "receipt_url": null,
      "created_by": 1,
      "created_by_name": "Pei YiLan",
      "is_overdue": false
    }
  ]
}

Note: is_overdue is calculated dynamically (due_date < CURDATE() and amount_paid < amount).

### GET /api/v1/expenses/:id
Get one expense.

### PUT /api/v1/expenses/:id
Update an expense.

### DELETE /api/v1/expenses/:id
Delete an expense.

### PATCH /api/v1/expenses/:id/payment
Update payment status and amount paid.

Request body:

{
  "payment_status": "Partially Paid",
  "amount_paid": 150.00
}

### GET /api/v1/reminders
Return upcoming and overdue bills.

Query: days=7 (default 7 days ahead).

Response 200:

{
  "upcoming": [],
  "overdue": []
}

## 4. Receipts (F04)

### POST /api/v1/expenses/:id/receipt
Upload receipt file (multipart/form-data, field name receipt).
- Max size: 5 MB
- Allowed types: jpg, jpeg, png, pdf

Response 200:

{
  "receipt_url": "/uploads/receipt-123.pdf"
}

### GET /api/v1/expenses/:id/receipt
Download/view receipt attachment.

## 5. Cost Allocation Engine (F05)

### GET /api/v1/allocation-rules
List allocation rules.

### POST /api/v1/allocation-rules
Create allocation rule.

Request body:

{
  "name": "Maruku Batch Allocation",
  "rule_type": "Batch",
  "description": "Allocate operating cost to Maruku batch",
  "items": [
    {
      "target_name": "Maruku Kacang Peas - Batch 100 packs",
      "target_id": 1,
      "percentage": null,
      "weight": 100
    }
  ]
}

Rule types: Product, Batch, ProductionHours, CostCenter, FixedPercentage.

### POST /api/v1/allocations/run
Run allocation for an expense and create snapshot + audit.

Request body:

{
  "expense_id": 2,
  "rule_id": 1,
  "run_by": 1
}

Response 201:

{
  "run_id": 1,
  "expense_id": 2,
  "rule_id": 1,
  "total_amount": "35.00",
  "currency": "MYR",
  "snapshots": [
    {
      "target_name": "Maruku Kacang Peas - Batch 100 packs",
      "allocated_amount": "35.00"
    }
  ],
  "per_unit_example": {
    "quantity": 100,
    "cost_per_unit": "0.35"
  }
}

Rounding rule: remainder goes to the last item so the sum equals total_amount exactly.

### GET /api/v1/allocations?month=YYYY-MM
Integration endpoint for Module 1 / Module 7.

Response 200:

{
  "month": "2026-12",
  "currency": "MYR",
  "data": [
    {
      "run_id": 1,
      "expense_id": 2,
      "rule_id": 1,
      "target_name": "Maruku Kacang Peas - Batch 100 packs",
      "target_id": 1,
      "allocated_cost": "35.00",
      "currency": "MYR",
      "month": "2026-12",
      "run_at": "2026-12-20T10:00:00.000Z"
    }
  ]
}

### GET /api/v1/allocations/runs
List allocation runs with snapshots.

## 6. Budgets (F06)

### POST /api/v1/budgets
Create/update budget.

Request body:

{
  "cost_center_id": 1,
  "category_id": 1,
  "month": "2026-12",
  "budget_amount": 400.00,
  "created_by": 1
}

### GET /api/v1/budgets?month=YYYY-MM
List budgets.

### GET /api/v1/budgets/variance?month=YYYY-MM
Budget vs actual.

Response 200:

{
  "month": "2026-12",
  "data": [
    {
      "cost_center_id": 1,
      "category_id": 1,
      "budget_amount": "400.00",
      "actual_amount": "350.00",
      "variance": "-50.00",
      "variance_percentage": "-12.50"
    }
  ]
}

## 7. Reports (F08)

### GET /api/v1/reports/monthly?month=YYYY-MM
Monthly summary.

### GET /api/v1/reports/by-category?month=YYYY-MM
Expenses grouped by category.

### GET /api/v1/reports/by-cost-center?month=YYYY-MM
Expenses grouped by cost centre.

## 8. Exports (F09)

### GET /api/v1/export/excel?month=YYYY-MM
Return Excel file.

### GET /api/v1/export/csv?month=YYYY-MM
Return CSV file.

## 9. Meta / Master Data (F10 / F15)

### GET /api/v1/cost-centers
List cost centres.

### POST /api/v1/cost-centers
Create cost centre.

### GET /api/v1/expense-categories
List expense categories.

### POST /api/v1/expense-categories
Create category.

### GET /api/v1/users
List lightweight users/roles (prototype only; not full auth).

## 10. Integration Notes for Module 1 / Module 7

- Module 1 can consume GET /api/v1/allocations?month=YYYY-MM.
- Module 7 can consume:
  - GET /api/v1/reports/monthly?month=
  - GET /api/v1/reports/by-category?month=
  - GET /api/v1/reports/by-cost-center?month=
  - GET /api/v1/budgets/variance?month=
  - GET /api/v1/reminders
- Shared key fields: expense_id, category_id, cost_center_id, amount, payment_status, due_date, amount_paid, allocated_cost, currency, month, rule_id, run_id.
- Currency: MYR.
- Prototype auth: lightweight created_by / approved_by / role; not full authentication.