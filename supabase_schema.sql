-- Pharmacy Management System Schema - PostgreSQL (Supabase)

CREATE TABLE Medicine (
  medicine_id      SERIAL PRIMARY KEY,
  name             VARCHAR(100) NOT NULL,
  category         VARCHAR(50),
  batch_number     VARCHAR(30),
  expiry_date      DATE NOT NULL,
  price            DECIMAL(10,2) NOT NULL,
  quantity         INT DEFAULT 0,
  min_stock_level  INT DEFAULT 10,
  is_prescription  BOOLEAN DEFAULT FALSE
);

CREATE TABLE Supplier (
  supplier_id      SERIAL PRIMARY KEY,
  name             VARCHAR(100) NOT NULL,
  address          TEXT,
  contact_number   VARCHAR(15),
  email            VARCHAR(100)
);

CREATE TABLE Purchase (
  purchase_id      SERIAL PRIMARY KEY,
  medicine_id      INT NOT NULL,
  supplier_id      INT NOT NULL,
  purchase_date    DATE NOT NULL,
  quantity         INT NOT NULL,
  purchase_price   DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (medicine_id) REFERENCES Medicine(medicine_id),
  FOREIGN KEY (supplier_id) REFERENCES Supplier(supplier_id)
);

CREATE TABLE Customer (
  customer_id      SERIAL PRIMARY KEY,
  name             VARCHAR(100) NOT NULL,
  address          TEXT,
  phone_number     VARCHAR(15)
);

CREATE TABLE Employee (
  employee_id      SERIAL PRIMARY KEY,
  name             VARCHAR(100) NOT NULL,
  role             VARCHAR(20) CHECK (role IN ('admin', 'pharmacist', 'staff')) NOT NULL,
  supervisor_id    INT,
  phone            VARCHAR(15),
  FOREIGN KEY (supervisor_id) REFERENCES Employee(employee_id)
);

CREATE TABLE Sale (
  sale_id          SERIAL PRIMARY KEY,
  medicine_id      INT NOT NULL,
  customer_id      INT NOT NULL,
  employee_id      INT NOT NULL,
  sale_date        DATE NOT NULL,
  quantity         INT NOT NULL,
  total_amount     DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (medicine_id)  REFERENCES Medicine(medicine_id),
  FOREIGN KEY (customer_id)  REFERENCES Customer(customer_id),
  FOREIGN KEY (employee_id)  REFERENCES Employee(employee_id)
);

CREATE TABLE Prescription (
  prescription_id  SERIAL PRIMARY KEY,
  sale_id          INT NOT NULL,
  doctor_name      VARCHAR(100),
  doctor_place     VARCHAR(100),
  prescription_no  VARCHAR(50),
  prescription_date DATE,
  FOREIGN KEY (sale_id) REFERENCES Sale(sale_id)
);

-- Application logic handles inventory updates through Postgres Triggers

-- Trigger function to increase Medicine quantity on Purchase
CREATE OR REPLACE FUNCTION update_inventory_on_purchase()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE Medicine
    SET quantity = quantity + NEW.quantity
    WHERE medicine_id = NEW.medicine_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tg_update_inventory_on_purchase
AFTER INSERT ON Purchase
FOR EACH ROW
EXECUTE FUNCTION update_inventory_on_purchase();

-- Trigger function to decrease Medicine quantity on Sale
CREATE OR REPLACE FUNCTION update_inventory_on_sale()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE Medicine
    SET quantity = quantity - NEW.quantity
    WHERE medicine_id = NEW.medicine_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tg_update_inventory_on_sale
AFTER INSERT ON Sale
FOR EACH ROW
EXECUTE FUNCTION update_inventory_on_sale();
