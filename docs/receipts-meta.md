# Module 4 receipts and reference data

## Running locally

Use Node 24 and MySQL 8. From backend/ run npm ci. For a new checkout copy .env.example to .env, configure DB_HOST, DB_PORT, DB_NAME, DB_USER and DB_PASSWORD for an initialized schema, then run npm run db:check and npm start. Never rerun the destructive schema bootstrap on an existing database.

## API examples

All paths below use /api/v1. Lists return arrays ordered by id.

| Route | Method | Payload or response |
|---|---|---|
| /cost-centers | GET, POST | POST {"name":"Kitchen","description":null} |
| /expense-categories | GET, POST | POST {"name":"Water","parent_group":"Utilities"} |
| /users | GET | id, name and role only |
| /expenses/:id/receipt | POST | multipart field receipt, one JPG/JPEG, PNG or PDF up to 5 MiB |
| /expenses/:id/receipt | GET | Latest receipt bytes, or 404 |

New metadata rows return 201. Use a unique name up to 100 characters. Description is optional up to 255 characters. Category groups are Utilities, Premises, Equipment, Manpower & Admin, Transportation and Other.

An upload returns HTTP 200 and receipt_url. Resolve /uploads/... against the backend origin. The latest upload replaces the expense pointer and earlier attachment records remain accessible by their URLs. Invalid input returns 400. Unknown expenses return 404.

## Railway deployment checklist

- Use backend/ as service root, npm ci for installation and npm start for startup. Supply PORT through the environment. Set CLIENT_ORIGIN to the exact frontend origin without a trailing slash.
- Configure the five DB variables above using the deployed MySQL service and a dedicated application account. Keep secrets outside Git. Verify connectivity with npm run db:check. GET /api/health only confirms HTTP availability.
- Mount a persistent volume at /data and set UPLOAD_DIR=/data/receipts. Use one application instance with this local filesystem design. Verify upload and download again after a restart. Back up files alongside the database.
- Use synthetic receipts only. This prototype lacks authentication. Extension, MIME and header checks do not validate entire documents or scan for malware. Add access controls before handling private data. Deleting expenses can leave unreferenced files on disk. Reconcile against expense_attachments before cleanup.

## Test record — 2026-12-30

From backend/ in PowerShell run $env:TEST_MYSQL="1" followed by node --test. Remove the session flag afterwards with Remove-Item Env:TEST_MYSQL. Without that flag the MySQL suite is skipped.

Local HTTP and MySQL tests passed using session-local temporary copies of five tables, a temporary upload directory and synthetic byte fixtures. Covered all seven methods, duplicate and invalid metadata, unknown IDs, file type mismatch, wrong field, exact size limit and one byte over, downloads by both routes and rollback on simulated expense update failure. The expected 500 in this test checks cleanup. Temporary tables omit foreign keys. No cloud deployment was tested.
