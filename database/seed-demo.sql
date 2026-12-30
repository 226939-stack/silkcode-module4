-- SilkCode Module 4 — IKES Nanding demonstration dataset
-- Optional demo/screenshot dataset aligned with the Stitch 10-page UI.
-- Keep database/schema.sql and database/seed.sql untouched; run this file only on a
-- fresh or throwaway demo database because it clears existing Module 4 rows.
-- All amounts and records are synthetic demonstration data.

USE silkcode_module4;

DELETE FROM approval_records;
DELETE FROM allocation_audit_logs;
DELETE FROM cost_allocation_snapshots;
DELETE FROM cost_allocation_runs;
DELETE FROM cost_allocation_rule_items;
DELETE FROM cost_allocation_rules;
DELETE FROM budgets;
DELETE FROM expense_attachments;
DELETE FROM expenses;
DELETE FROM recurring_expenses;
DELETE FROM users;
DELETE FROM cost_centers;
DELETE FROM expense_categories;

-- Lightweight prototype users (no authentication)
INSERT INTO users (id, name, role, email) VALUES
(1, 'Puan Aminah binti Ismail', 'Admin', 'arminah@ikesnanding.my'),
(2, 'Enick Razak bin Hassan', 'Staff', 'razak@ikesnanding.my'),
(3, 'Hajah Zaleha binti Omar', 'Approver', 'zaleha@ikesnanding.my');

-- Five operating cost centres
INSERT INTO cost_centers (id, name, description) VALUES
(1, 'Central Kitchen', 'Main food preparation, baking, and packaging facility'),
(2, 'MyKiosk', 'Community retail kiosk operations and stall utilities'),
(3, 'Catering', 'Event catering, bulk orders, and mobile kitchen gas'),
(4, 'Community Programmes', 'Outreach meals, training workshops, and local initiatives'),
(5, 'General Administration', 'Office internet, stationery, and shared administrative bills');

-- Food-business operating expense categories
INSERT INTO expense_categories (id, name, parent_group) VALUES
(1, 'Electricity (TNB)', 'Utilities'),
(2, 'Water (Air Selangor)', 'Utilities'),
(3, 'Cooking Gas (LPG)', 'Utilities'),
(4, 'Internet & Telco', 'Utilities'),
(5, 'Premises Rental', 'Premises'),
(6, 'Cleaning Supplies', 'Premises'),
(7, 'Kitchen Maintenance', 'Equipment'),
(8, 'Packaging & Supplies', 'Premises'),
(9, 'Delivery Fuel', 'Transportation'),
(10, 'Printing & Stationery', 'Manpower & Admin'),
(11, 'Manpower & Wages', 'Manpower & Admin'),
(12, 'Marketing', 'Other');

-- 18 synthetic expenses totalling MYR 14,820.50 in the current month.
-- Paid: MYR 11,690.50 | Outstanding: MYR 3,130.00
-- Upcoming (4 bills): MYR 2,450.00 | Overdue (2 bills): MYR 680.00
INSERT INTO expenses
(id, transaction_date, category_id, cost_center_id, description, amount, supplier,
 payment_method, payment_status, amount_paid, due_date, created_by, approved_by)
VALUES
(1,  DATE_SUB(LAST_DAY(CURDATE()), INTERVAL 2 DAY),  1, 1, 'December 2026 central kitchen TNB bill',       1840.50, 'Tenaga Nasional Berhad',            'Bank Transfer', 'Partially Paid',  355.50, DATE_ADD(CURDATE(), INTERVAL 6 DAY),   1, 3),
(2,  DATE_SUB(LAST_DAY(CURDATE()), INTERVAL 16 DAY), 1, 1, 'Central kitchen TNB meter reading',            1720.00, 'Tenaga Nasional Berhad',            'Bank Transfer', 'Paid',           1720.00, DATE_SUB(CURDATE(), INTERVAL 10 DAY),  1, 3),
(3,  DATE_SUB(LAST_DAY(CURDATE()), INTERVAL 27 DAY), 1, 1, 'Central kitchen electricity - prior cycle',   1639.50, 'Tenaga Nasional Berhad',            'Bank Transfer', 'Paid',           1639.50, DATE_SUB(CURDATE(), INTERVAL 20 DAY),  1, 3),
(4,  DATE_SUB(LAST_DAY(CURDATE()), INTERVAL 4 DAY),  3, 3, 'LPG Cylinder Refill (12 units) - Catering',    420.00, 'Gas Malaysia',                       'QR',            'Pending',           0.00, DATE_ADD(CURDATE(), INTERVAL 5 DAY),   2, NULL),
(5,  DATE_SUB(LAST_DAY(CURDATE()), INTERVAL 12 DAY), 3, 3, 'Bulk LPG supply for catering orders',         1380.00, 'Gas Malaysia',                       'Cash',          'Paid',           1380.00, DATE_SUB(CURDATE(), INTERVAL 5 DAY),   2, 3),
(6,  DATE_SUB(LAST_DAY(CURDATE()), INTERVAL 24 DAY), 3, 3, 'Catering gas cylinder refill',                1400.00, 'Gas Malaysia',                       'Bank Transfer', 'Paid',           1400.00, DATE_SUB(CURDATE(), INTERVAL 12 DAY),  2, 3),
(7,  DATE_SUB(LAST_DAY(CURDATE()), INTERVAL 8 DAY),  2, 2, 'MyKiosk stall water meter billing',            315.00, 'Air Selangor',                       'Bank Transfer', 'Partially Paid',  150.00, DATE_ADD(CURDATE(), INTERVAL 3 DAY),   1, NULL),
(8,  DATE_SUB(LAST_DAY(CURDATE()), INTERVAL 14 DAY), 2, 2, 'MyKiosk water bill - previous cycle',         1805.50, 'Air Selangor',                       'Bank Transfer', 'Paid',           1805.50, DATE_SUB(CURDATE(), INTERVAL 8 DAY),   2, 3),
(9,  DATE_SUB(LAST_DAY(CURDATE()), INTERVAL 9 DAY),  8, 4, 'Community Programmes Packaging Bags',          380.00, 'Kedai Pembungkusan Sri Nanding',     'QR',            'Approved',           0.00, DATE_ADD(CURDATE(), INTERVAL 9 DAY),   2, 3),
(10, DATE_SUB(LAST_DAY(CURDATE()), INTERVAL 11 DAY), 8, 4, 'Outreach meal packaging and containers',       480.00, 'Kedai Pembungkusan Sri Nanding',     'Bank Transfer', 'Pending',            0.00, DATE_SUB(CURDATE(), INTERVAL 5 DAY),   2, 3),
(11, DATE_SUB(LAST_DAY(CURDATE()), INTERVAL 19 DAY), 8, 4, 'Training workshop supply bags',                200.00, 'Kedai Pembungkusan Sri Nanding',     'Cash',          'Pending',            0.00, DATE_SUB(CURDATE(), INTERVAL 2 DAY),   2, 3),
(12, DATE_SUB(LAST_DAY(CURDATE()), INTERVAL 20 DAY), 8, 4, 'Bulk packaging supplies for workshops',       1320.00, 'Kedai Pembungkusan Sri Nanding',     'Bank Transfer', 'Paid',           1320.00, DATE_SUB(CURDATE(), INTERVAL 10 DAY),  2, 3),
(13, DATE_SUB(LAST_DAY(CURDATE()), INTERVAL 26 DAY), 8, 4, 'Community programme food boxes',               420.00, 'Kedai Pembungkusan Sri Nanding',     'Bank Transfer', 'Paid',            420.00, DATE_SUB(CURDATE(), INTERVAL 16 DAY),  2, 3),
(14, DATE_SUB(LAST_DAY(CURDATE()), INTERVAL 15 DAY), 4, 5, 'Office internet and telco - December',         189.00, 'TM Unifi',                           'Bank Transfer', 'Paid',            189.00, DATE_SUB(CURDATE(), INTERVAL 3 DAY),   1, 3),
(15, DATE_SUB(LAST_DAY(CURDATE()), INTERVAL 21 DAY), 4, 5, 'Shared office broadband subscription',         700.00, 'TM Unifi',                           'Bank Transfer', 'Paid',            700.00, DATE_SUB(CURDATE(), INTERVAL 7 DAY),   1, 3),
(16, DATE_SUB(LAST_DAY(CURDATE()), INTERVAL 18 DAY), 4, 5, 'Mobile data for delivery coordination',        350.00, 'Maxis',                              'QR',            'Paid',            350.00, DATE_SUB(CURDATE(), INTERVAL 11 DAY),  2, 3),
(17, DATE_SUB(LAST_DAY(CURDATE()), INTERVAL 23 DAY), 4, 5, 'Administrative phone line charges',            226.00, 'TM Unifi',                           'Bank Transfer', 'Paid',            226.00, DATE_SUB(CURDATE(), INTERVAL 18 DAY),  1, 3),
(18, DATE_SUB(LAST_DAY(CURDATE()), INTERVAL 28 DAY), 4, 5, 'Maruku batch packaging utility levy',           35.00, 'Kedai Pembungkusan Sri Nanding',     'Cash',          'Paid',             35.00, DATE_SUB(CURDATE(), INTERVAL 22 DAY),  1, 3);

-- Five monthly budgets totalling MYR 18,000.00 (actual MYR 14,820.50)
INSERT INTO budgets (cost_center_id, category_id, month, budget_amount, created_by) VALUES
(1, 1, DATE_FORMAT(CURDATE(), '%Y-%m'), 4500.00, 1),
(3, 3, DATE_FORMAT(CURDATE(), '%Y-%m'), 3800.00, 1),
(2, 2, DATE_FORMAT(CURDATE(), '%Y-%m'), 2500.00, 1),
(4, 8, DATE_FORMAT(CURDATE(), '%Y-%m'), 4200.00, 1),
(5, 4, DATE_FORMAT(CURDATE(), '%Y-%m'), 3000.00, 1);

-- Allocation rules and audit snapshots
INSERT INTO cost_allocation_rules (id, name, rule_type, description, is_active, created_by) VALUES
(1, 'Kitchen Utility Split', 'FixedPercentage', 'Splits shared electricity & gas: Central Kitchen (50%), Catering (30%), MyKiosk (20%)', 1, 1),
(2, 'Maruku Batch Allocation', 'Batch', 'Divides batch packaging cost by pack count (e.g. RM35.00 / 100 packs = RM0.35/pack)', 1, 1);

INSERT INTO cost_allocation_rule_items (rule_id, target_name, target_id, percentage, weight) VALUES
(1, 'Central Kitchen', 1, 50.00, NULL),
(1, 'Catering', 3, 30.00, NULL),
(1, 'MyKiosk (remainder)', 2, 20.00, NULL),
(2, 'Maruku Kacang Peas - Batch 100 packs', 1, NULL, 100.00);

INSERT INTO cost_allocation_runs (id, expense_id, rule_id, total_amount, currency, run_by, run_at, status) VALUES
(1, 1,  1, 1840.50, 'MYR', 1, DATE_SUB(NOW(), INTERVAL 2 DAY),  'Completed'),
(2, 18, 2,   35.00, 'MYR', 2, DATE_SUB(NOW(), INTERVAL 10 DAY), 'Completed');

INSERT INTO cost_allocation_snapshots (run_id, target_name, target_id, allocated_amount) VALUES
(1, 'Central Kitchen', 1, 920.25),
(1, 'Catering', 3, 552.15),
(1, 'MyKiosk (remainder)', 2, 368.10),
(2, 'Maruku Kacang Peas - Batch 100 packs', 1, 35.00);

INSERT INTO allocation_audit_logs (run_id, action, performed_by, details, created_at) VALUES
(1, 'ALLOCATED', 1, 'Allocated MYR 1840.50 using rule "Kitchen Utility Split" (FixedPercentage)', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(2, 'ALLOCATED', 2, 'Maruku RM35.00 / 100 packs = RM0.35 per pack', DATE_SUB(NOW(), INTERVAL 10 DAY));

-- Simplified approval log
INSERT INTO approval_records (expense_id, action, acted_by, remarks, acted_at) VALUES
(1, 'Approved',  3, 'Verified against TNB meter reading', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(4, 'Submitted', 2, 'Awaiting approver sign-off',         DATE_SUB(NOW(), INTERVAL 4 DAY));
