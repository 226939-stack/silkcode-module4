USE silkcode_module4;

-- Users (prototype only)
INSERT INTO users (name, role, email) VALUES
('Pei YiLan','Admin','226939@student.upm.edu.my'),
('Ding Zihan','Approver','226669@student.upm.edu.my'),
('Zhou Mo','Staff','227218@student.upm.edu.my'),
('Li Xuan','Staff','226833@student.upm.edu.my'),
('Zhao Fangxuan','Staff','227217@student.upm.edu.my');

-- Cost centres
INSERT INTO cost_centers (name, description) VALUES
('Central Kitchen','Food and snack production'),
('MyKiosk','Retail sales and daily kiosk operations'),
('Catering','Catering and customer food orders'),
('Community Programmes','Training and community activities'),
('General Administration','Shared business expenses');

-- Categories
INSERT INTO expense_categories (name, parent_group) VALUES
('Electricity','Utilities'),
('Water','Utilities'),
('Cooking Gas','Utilities'),
('Internet & Telephone','Utilities'),
('Premises Rental','Premises'),
('Cleaning Supplies','Premises'),
('Equipment Maintenance','Equipment'),
('Equipment Depreciation','Equipment'),
('Manpower & Wages','Manpower & Admin'),
('Printing & Stationery','Manpower & Admin'),
('Fuel & Delivery','Transportation'),
('Marketing','Other');

-- Sample expenses with relative dates
INSERT INTO expenses
(transaction_date, category_id, cost_center_id, description, amount, supplier, payment_method, payment_status, amount_paid, due_date, created_by)
VALUES
(DATE_SUB(CURDATE(), INTERVAL 20 DAY), 1, 1, 'Electricity bill - October', 350.00, 'TNB', 'Bank Transfer', 'Paid', 350.00, DATE_SUB(CURDATE(), INTERVAL 10 DAY), 1),
(DATE_SUB(CURDATE(), INTERVAL 15 DAY), 3, 1, 'LPG cooking gas', 120.00, 'Local Supplier', 'Cash', 'Paid', 120.00, DATE_SUB(CURDATE(), INTERVAL 5 DAY), 3),
(DATE_SUB(CURDATE(), INTERVAL 10 DAY), 2, 1, 'Water bill', 80.00, 'Air Selangor', 'Bank Transfer', 'Partially Paid', 40.00, DATE_ADD(CURDATE(), INTERVAL 5 DAY), 1),
(DATE_SUB(CURDATE(), INTERVAL 5 DAY), 5, 2, 'MyKiosk rental', 300.00, 'MPKJ', 'Bank Transfer', 'Pending', 0.00, DATE_ADD(CURDATE(), INTERVAL 2 DAY), 3),
(DATE_SUB(CURDATE(), INTERVAL 2 DAY), 7, 1, 'Oven maintenance', 180.00, 'Tech Service', 'Cash', 'Pending', 0.00, DATE_ADD(CURDATE(), INTERVAL 7 DAY), 4),
(DATE_SUB(CURDATE(), INTERVAL 25 DAY), 11, 3, 'Delivery fuel', 200.00, 'Petronas', 'Cash', 'Paid', 200.00, DATE_SUB(CURDATE(), INTERVAL 20 DAY), 5);

-- Recurring expenses
INSERT INTO recurring_expenses (category_id, cost_center_id, description, amount, frequency, next_due_date) VALUES
(5, 2, 'MyKiosk monthly rental', 300.00, 'Monthly', DATE_ADD(CURDATE(), INTERVAL 7 DAY)),
(4, 1, 'Internet bill', 120.00, 'Monthly', DATE_ADD(CURDATE(), INTERVAL 3 DAY));

-- Budgets (relative month)
INSERT INTO budgets (cost_center_id, category_id, month, budget_amount, created_by) VALUES
(1, 1, DATE_FORMAT(CURDATE(), '%Y-%m'), 400.00, 1),
(1, 3, DATE_FORMAT(CURDATE(), '%Y-%m'), 150.00, 1),
(1, 2, DATE_FORMAT(CURDATE(), '%Y-%m'), 100.00, 1),
(2, 5, DATE_FORMAT(CURDATE(), '%Y-%m'), 350.00, 1);

-- Allocation rule for Maruku example
INSERT INTO cost_allocation_rules (name, rule_type, description, created_by) VALUES
('Maruku Batch Allocation', 'Batch', 'Allocate shared operating cost to Maruku Kacang Peas batch', 1);

INSERT INTO cost_allocation_rule_items (rule_id, target_name, target_id, percentage, weight) VALUES
(1, 'Maruku Kacang Peas - Batch 100 packs', 1, 100.00, 100.00);

-- Example allocation run (RM35 total for 100 packs => RM0.35/pack)
INSERT INTO cost_allocation_runs (expense_id, rule_id, total_amount, currency, run_by, status)
VALUES (2, 1, 35.00, 'MYR', 1, 'Completed');

INSERT INTO cost_allocation_snapshots (run_id, target_name, target_id, allocated_amount)
VALUES (1, 'Maruku Kacang Peas - Batch 100 packs', 1, 35.00);

INSERT INTO allocation_audit_logs (run_id, action, performed_by, details)
VALUES (1, 'ALLOCATED', 1, 'Maruku RM35 / 100 packs = RM0.35 per pack');

INSERT INTO approval_records (expense_id, action, acted_by, remarks) VALUES
(1, 'Approved', 2, 'Approved for payment'),
(4, 'Submitted', 3, 'Submitted for approval');