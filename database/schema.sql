-- SilkCode Module 4: Utilities & Operating Expenses
-- MySQL 8.0+ compatible

DROP DATABASE IF EXISTS silkcode_module4;
CREATE DATABASE silkcode_module4
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE silkcode_module4;

-- 1. Lightweight users (for prototype only; not full authentication)
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  role ENUM('Admin','Staff','Management','Approver') NOT NULL DEFAULT 'Staff',
  email VARCHAR(150) UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Cost centres
CREATE TABLE cost_centers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description VARCHAR(255),
  is_active BOOLEAN DEFAULT TRUE
);

-- 3. Expense categories
CREATE TABLE expense_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  parent_group ENUM('Utilities','Premises','Equipment','Manpower & Admin','Transportation','Other') NOT NULL,
  is_active BOOLEAN DEFAULT TRUE
);

-- 4. Expenses (F02 / F03 / F07)
CREATE TABLE expenses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  transaction_date DATE NOT NULL,
  category_id INT NOT NULL,
  cost_center_id INT NOT NULL,
  description VARCHAR(255),
  amount DECIMAL(12,2) NOT NULL,
  supplier VARCHAR(150),
  payment_method ENUM('Cash','QR','Bank Transfer','Credit','Other') DEFAULT 'Cash',
  payment_status ENUM('Pending','Approved','Paid','Partially Paid') DEFAULT 'Pending',
  amount_paid DECIMAL(12,2) DEFAULT 0.00,
  due_date DATE,
  receipt_url VARCHAR(500),
  created_by INT,
  approved_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_exp_cat FOREIGN KEY (category_id) REFERENCES expense_categories(id),
  CONSTRAINT fk_exp_cc FOREIGN KEY (cost_center_id) REFERENCES cost_centers(id),
  CONSTRAINT fk_exp_created_by FOREIGN KEY (created_by) REFERENCES users(id),
  CONSTRAINT fk_exp_approved_by FOREIGN KEY (approved_by) REFERENCES users(id)
);

-- 5. Receipt attachments (F04)
CREATE TABLE expense_attachments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  expense_id INT NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  file_type VARCHAR(50),
  file_size INT,
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_att_exp FOREIGN KEY (expense_id) REFERENCES expenses(id) ON DELETE CASCADE
);

-- 6. Recurring expenses (F11 optional)
CREATE TABLE recurring_expenses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  cost_center_id INT NOT NULL,
  description VARCHAR(255),
  amount DECIMAL(12,2) NOT NULL,
  frequency ENUM('Weekly','Monthly','Quarterly','Yearly') DEFAULT 'Monthly',
  next_due_date DATE NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_rec_cat FOREIGN KEY (category_id) REFERENCES expense_categories(id),
  CONSTRAINT fk_rec_cc FOREIGN KEY (cost_center_id) REFERENCES cost_centers(id)
);

-- 7. Budgets (F06)
CREATE TABLE budgets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  cost_center_id INT,
  category_id INT,
  month CHAR(7) NOT NULL, -- YYYY-MM
  budget_amount DECIMAL(12,2) NOT NULL,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_budget (cost_center_id, category_id, month),
  CONSTRAINT fk_bud_cc FOREIGN KEY (cost_center_id) REFERENCES cost_centers(id),
  CONSTRAINT fk_bud_cat FOREIGN KEY (category_id) REFERENCES expense_categories(id)
);

-- 8. Cost allocation rules (F05)
CREATE TABLE cost_allocation_rules (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  rule_type ENUM('Product','Batch','ProductionHours','CostCenter','FixedPercentage') NOT NULL,
  description VARCHAR(255),
  is_active BOOLEAN DEFAULT TRUE,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE cost_allocation_rule_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  rule_id INT NOT NULL,
  target_name VARCHAR(150) NOT NULL, -- product / batch / cost center name
  target_id INT,
  percentage DECIMAL(5,2),           -- for FixedPercentage
  weight DECIMAL(12,2),              -- for hours/quantity/batch
  CONSTRAINT fk_rule_item FOREIGN KEY (rule_id) REFERENCES cost_allocation_rules(id) ON DELETE CASCADE
);

-- 9. Allocation runs + snapshots + audit (F05)
CREATE TABLE cost_allocation_runs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  expense_id INT NOT NULL,
  rule_id INT NOT NULL,
  total_amount DECIMAL(12,2) NOT NULL,
  currency CHAR(3) DEFAULT 'MYR',
  run_by INT,
  run_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  status ENUM('Completed','Reversed') DEFAULT 'Completed',
  CONSTRAINT fk_run_exp FOREIGN KEY (expense_id) REFERENCES expenses(id),
  CONSTRAINT fk_run_rule FOREIGN KEY (rule_id) REFERENCES cost_allocation_rules(id),
  CONSTRAINT fk_run_by FOREIGN KEY (run_by) REFERENCES users(id)
);

CREATE TABLE cost_allocation_snapshots (
  id INT AUTO_INCREMENT PRIMARY KEY,
  run_id INT NOT NULL,
  target_name VARCHAR(150) NOT NULL,
  target_id INT,
  allocated_amount DECIMAL(12,2) NOT NULL,
  CONSTRAINT fk_snap_run FOREIGN KEY (run_id) REFERENCES cost_allocation_runs(id) ON DELETE CASCADE
);

CREATE TABLE allocation_audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  run_id INT,
  action VARCHAR(50) NOT NULL,
  performed_by INT,
  details VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 10. Approval records (F12 simplified)
CREATE TABLE approval_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  expense_id INT NOT NULL,
  action ENUM('Submitted','Approved','Rejected') NOT NULL,
  acted_by INT,
  remarks VARCHAR(255),
  acted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_appr_exp FOREIGN KEY (expense_id) REFERENCES expenses(id) ON DELETE CASCADE
);

-- Indexes
CREATE INDEX idx_exp_date ON expenses(transaction_date);
CREATE INDEX idx_exp_status ON expenses(payment_status);
CREATE INDEX idx_exp_cc ON expenses(cost_center_id);
CREATE INDEX idx_exp_cat ON expenses(category_id);
CREATE INDEX idx_run_month ON cost_allocation_runs(run_at);