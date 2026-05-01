-- ============================================
-- FOOD DONATION & DISTRIBUTION MANAGEMENT SYSTEM
-- COMPLETE DATABASE SCHEMA (FIXED VERSION)
-- ============================================

-- Drop tables if they exist (in correct order to handle foreign keys)
DROP TABLE IF EXISTS distribution_audit_log CASCADE;
DROP TABLE IF EXISTS donation_request CASCADE;
DROP TABLE IF EXISTS user_activity_log CASCADE;
DROP TABLE IF EXISTS user_sessions CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS DISTRIBUTION CASCADE;
DROP TABLE IF EXISTS FOOD CASCADE;
DROP TABLE IF EXISTS food_category CASCADE;
DROP TABLE IF EXISTS BENEFICIARY CASCADE;
DROP TABLE IF EXISTS NGO CASCADE;
DROP TABLE IF EXISTS DONOR CASCADE;

-- ============================================
-- TABLE: DONOR
-- ============================================
CREATE TABLE DONOR (
    Donor_ID SERIAL PRIMARY KEY,
    Donor_Name VARCHAR(50) NOT NULL,
    Donor_Type VARCHAR(30) CHECK (Donor_Type IN ('Restaurant', 'Individual', 'Hotel', 'Event Organizer', 'Other')),
    Contact_No VARCHAR(15) UNIQUE NOT NULL,
    Address VARCHAR(100),
    Email VARCHAR(100),
    Registration_Date DATE DEFAULT CURRENT_DATE,
    Status VARCHAR(20) DEFAULT 'Active' CHECK (Status IN ('Active', 'Inactive', 'Suspended')),
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TABLE: NGO
-- ============================================
CREATE TABLE NGO (
    NGO_ID SERIAL PRIMARY KEY,
    NGO_Name VARCHAR(50) NOT NULL,
    Location VARCHAR(50) NOT NULL,
    Contact_No VARCHAR(15) UNIQUE NOT NULL,
    Email VARCHAR(100),
    Registration_Number VARCHAR(50) UNIQUE,
    Status VARCHAR(20) DEFAULT 'Active' CHECK (Status IN ('Active', 'Inactive')),
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TABLE: FOOD_CATEGORY
-- ============================================
CREATE TABLE food_category (
    Category_ID SERIAL PRIMARY KEY,
    Category_Name VARCHAR(50) UNIQUE NOT NULL,
    Description TEXT,
    Shelf_Life_Days INT
);

-- ============================================
-- TABLE: FOOD
-- ============================================
CREATE TABLE FOOD (
    Food_ID SERIAL PRIMARY KEY,
    Food_Type VARCHAR(50) NOT NULL,
    Category_ID INTEGER REFERENCES food_category(Category_ID),
    Quantity INTEGER NOT NULL CHECK (Quantity >= 0),
    Expiry_Date DATE NOT NULL,
    Donor_ID INTEGER REFERENCES DONOR(Donor_ID) ON DELETE SET NULL,
    Storage_Location VARCHAR(100),
    Status VARCHAR(20) DEFAULT 'Available' CHECK (Status IN ('Available', 'Distributed', 'Expired', 'Wasted')),
    Donation_Date DATE DEFAULT CURRENT_DATE,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TABLE: BENEFICIARY
-- ============================================
CREATE TABLE BENEFICIARY (
    Beneficiary_ID SERIAL PRIMARY KEY,
    Name VARCHAR(50) NOT NULL,
    Area VARCHAR(50) NOT NULL,
    Contact_No VARCHAR(15) UNIQUE NOT NULL,
    Age INTEGER CHECK (Age >= 0 AND Age <= 150),
    Family_Size INTEGER DEFAULT 1,
    Income_Group VARCHAR(20) CHECK (Income_Group IN ('Below Poverty Line', 'Low Income', 'Middle Income')),
    Registration_Date DATE DEFAULT CURRENT_DATE,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TABLE: DISTRIBUTION
-- ============================================
CREATE TABLE DISTRIBUTION (
    Distribution_ID SERIAL PRIMARY KEY,
    Distribution_Date DATE NOT NULL DEFAULT CURRENT_DATE,
    Quantity_Distributed INTEGER NOT NULL CHECK (Quantity_Distributed > 0),
    Donor_ID INTEGER REFERENCES DONOR(Donor_ID) ON DELETE SET NULL,
    NGO_ID INTEGER REFERENCES NGO(NGO_ID) ON DELETE SET NULL,
    Food_ID INTEGER REFERENCES FOOD(Food_ID) ON DELETE SET NULL,
    Beneficiary_ID INTEGER REFERENCES BENEFICIARY(Beneficiary_ID) ON DELETE SET NULL,
    Distribution_Status VARCHAR(20) DEFAULT 'Completed' CHECK (Distribution_Status IN ('Pending', 'Completed', 'Cancelled')),
    Notes TEXT,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TABLE: USERS
-- ============================================
CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'ngo_manager', 'donor_rep', 'staff', 'viewer')),
    phone VARCHAR(15),
    donor_id INTEGER REFERENCES DONOR(Donor_ID) ON DELETE SET NULL,
    ngo_id INTEGER REFERENCES NGO(NGO_ID) ON DELETE SET NULL,
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT check_ngo_manager CHECK (
        (role = 'ngo_manager' AND ngo_id IS NOT NULL) OR 
        (role != 'ngo_manager')
    ),
    CONSTRAINT check_donor_rep CHECK (
        (role = 'donor_rep' AND donor_id IS NOT NULL) OR 
        (role != 'donor_rep')
    )
);

-- ============================================
-- TABLE: USER_ACTIVITY_LOG
-- ============================================
CREATE TABLE user_activity_log (
    log_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    action VARCHAR(100),
    table_name VARCHAR(50),
    record_id INTEGER,
    action_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    details TEXT
);

-- ============================================
-- TABLE: DISTRIBUTION_AUDIT_LOG
-- ============================================
CREATE TABLE distribution_audit_log (
    audit_id SERIAL PRIMARY KEY,
    distribution_id INTEGER,
    action_type VARCHAR(20),
    old_quantity INTEGER,
    new_quantity INTEGER,
    old_status VARCHAR(20),
    new_status VARCHAR(20),
    changed_by VARCHAR(50),
    change_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TABLE: DONATION_REQUEST
-- ============================================
CREATE TABLE donation_request (
    Request_ID SERIAL PRIMARY KEY,
    NGO_ID INTEGER REFERENCES NGO(NGO_ID) ON DELETE CASCADE,
    Food_Type_Needed VARCHAR(50),
    Quantity_Needed INTEGER CHECK (Quantity_Needed > 0),
    Urgency_Level VARCHAR(20) CHECK (Urgency_Level IN ('Low', 'Medium', 'High', 'Critical')),
    Request_Date DATE DEFAULT CURRENT_DATE,
    Status VARCHAR(20) DEFAULT 'Open' CHECK (Status IN ('Open', 'Fulfilled', 'Cancelled')),
    Fulfilled_Date DATE,
    Notes TEXT
);

-- ============================================
-- TABLE: USER_SESSIONS
-- ============================================
CREATE TABLE user_sessions (
    session_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    token VARCHAR(500),
    login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    logout_time TIMESTAMP,
    ip_address VARCHAR(45),
    user_agent TEXT
);

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX idx_food_expiry ON FOOD(Expiry_Date);
CREATE INDEX idx_food_status ON FOOD(Status);
CREATE INDEX idx_distribution_date ON DISTRIBUTION(Distribution_Date);
CREATE INDEX idx_distribution_ngo ON DISTRIBUTION(NGO_ID);
CREATE INDEX idx_distribution_donor ON DISTRIBUTION(Donor_ID);
CREATE INDEX idx_beneficiary_area ON BENEFICIARY(Area);
CREATE INDEX idx_donor_type ON DONOR(Donor_Type);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_ngo ON users(ngo_id);

-- ============================================
-- SAMPLE DATA
-- ============================================
INSERT INTO food_category (Category_ID, Category_Name, Description, Shelf_Life_Days) VALUES
(1, 'Cooked Food', 'Freshly prepared meals', 1),
(2, 'Vegetables', 'Fresh vegetables', 3),
(3, 'Fruits', 'Fresh fruits', 4),
(4, 'Bakery', 'Bread, pastries, etc.', 2),
(5, 'Packaged Food', 'Sealed packaged items', 30),
(6, 'Dairy', 'Milk, cheese, yogurt', 2),
(7, 'Grains', 'Rice, wheat, pulses', 180);

INSERT INTO DONOR (Donor_ID, Donor_Name, Donor_Type, Contact_No, Address, Email) VALUES
(1, 'ABC Restaurant', 'Restaurant', '9876543210', 'Connaught Place, Delhi', 'contact@abcrestaurant.com'),
(2, 'Rahul Sharma', 'Individual', '9123456789', 'Sector 62, Noida', 'rahul.sharma@gmail.com'),
(3, 'Grand Hotel', 'Hotel', '9988776655', 'Chanakyapuri, Delhi', 'info@grandhotel.com'),
(4, 'Community Kitchen', 'Event Organizer', '9876541230', 'South Extension, Delhi', 'community@kitchen.org');

INSERT INTO NGO (NGO_ID, NGO_Name, Location, Contact_No, Email, Registration_Number) VALUES
(101, 'Helping Hands Foundation', 'Delhi', '9000011111', 'contact@helpinghands.org', 'NGO/2024/001'),
(102, 'Food For All Trust', 'Noida', '9000022222', 'info@foodforall.org', 'NGO/2024/002'),
(103, 'Annapurna Seva Sansthan', 'Ghaziabad', '9000033333', 'seva@annapurna.org', 'NGO/2024/003');

INSERT INTO BENEFICIARY (Beneficiary_ID, Name, Area, Contact_No, Age, Family_Size, Income_Group) VALUES
(301, 'Amit Kumar', 'Delhi', '8888811111', 35, 4, 'Below Poverty Line'),
(302, 'Sita Devi', 'Noida', '8888822222', 28, 3, 'Low Income'),
(303, 'Ramesh Singh', 'Ghaziabad', '8888833333', 42, 5, 'Below Poverty Line'),
(304, 'Priya Sharma', 'Delhi', '8888844444', 31, 2, 'Low Income');

INSERT INTO FOOD (Food_ID, Food_Type, Category_ID, Quantity, Expiry_Date, Donor_ID, Storage_Location, Status) VALUES
(201, 'Cooked Rice', 1, 100, CURRENT_DATE + INTERVAL '5 days', 1, 'Delhi Warehouse A', 'Available'),
(202, 'Fresh Vegetables', 2, 75, CURRENT_DATE + INTERVAL '3 days', 2, 'Noida Storage', 'Available'),
(203, 'Bread Packets', 4, 50, CURRENT_DATE + INTERVAL '2 days', 3, 'Delhi Warehouse B', 'Available'),
(204, 'Packed Meals', 5, 60, CURRENT_DATE + INTERVAL '4 days', 4, 'Delhi Warehouse A', 'Available');

INSERT INTO DISTRIBUTION (Distribution_ID, Distribution_Date, Quantity_Distributed, Donor_ID, NGO_ID, Food_ID, Beneficiary_ID, Distribution_Status) VALUES
(401, CURRENT_DATE, 20, 1, 101, 201, 301, 'Completed'),
(402, CURRENT_DATE, 10, 2, 102, 202, 302, 'Completed');

INSERT INTO users (username, password_hash, email, full_name, role) VALUES
('admin', 'admin123_hash', 'admin@fooddonation.com', 'System Administrator', 'admin');

-- ============================================
-- FUNCTION 1: Total Food Distributed
-- ============================================
CREATE OR REPLACE FUNCTION Total_Food_Distributed()
RETURNS INTEGER AS $$
DECLARE
    total INTEGER;
BEGIN
    SELECT COALESCE(SUM(Quantity_Distributed), 0) INTO total
    FROM DISTRIBUTION
    WHERE Distribution_Status = 'Completed';
    RETURN total;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- FUNCTION 2: Get Donor Rank
-- ============================================
CREATE OR REPLACE FUNCTION Get_Donor_Rank(donor_id_param INTEGER)
RETURNS VARCHAR AS $$
DECLARE
    donation_total INTEGER;
    donor_rank VARCHAR(20);
BEGIN
    SELECT COALESCE(SUM(f.Quantity), 0) INTO donation_total
    FROM DONOR d
    LEFT JOIN FOOD f ON d.Donor_ID = f.Donor_ID
    WHERE d.Donor_ID = donor_id_param
    GROUP BY d.Donor_ID;
    
    IF donation_total >= 1000 THEN
        donor_rank := 'Platinum';
    ELSIF donation_total >= 500 THEN
        donor_rank := 'Gold';
    ELSIF donation_total >= 100 THEN
        donor_rank := 'Silver';
    ELSIF donation_total > 0 THEN
        donor_rank := 'Bronze';
    ELSE
        donor_rank := 'New';
    END IF;
    
    RETURN donor_rank;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- FUNCTION 3: Get Area Distribution Summary
-- ============================================
CREATE OR REPLACE FUNCTION Get_Area_Distribution_Summary(area_param VARCHAR DEFAULT NULL)
RETURNS TABLE(
    area_name VARCHAR,
    total_beneficiaries BIGINT,
    total_distributions BIGINT,
    total_quantity BIGINT,
    avg_quantity_per_person NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        b.Area::VARCHAR,
        COUNT(DISTINCT b.Beneficiary_ID)::BIGINT,
        COUNT(DISTINCT d.Distribution_ID)::BIGINT,
        COALESCE(SUM(d.Quantity_Distributed), 0)::BIGINT,
        COALESCE(ROUND(AVG(d.Quantity_Distributed), 2), 0)::NUMERIC
    FROM BENEFICIARY b
    LEFT JOIN DISTRIBUTION d ON b.Beneficiary_ID = d.Beneficiary_ID 
        AND d.Distribution_Status = 'Completed'
    WHERE area_param IS NULL OR b.Area = area_param
    GROUP BY b.Area
    ORDER BY total_quantity DESC;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- PROCEDURE 1: Add Distribution
-- ============================================
CREATE OR REPLACE PROCEDURE Add_Distribution(
    p_distribution_id INTEGER DEFAULT NULL,
    p_donor_id INTEGER,
    p_ngo_id INTEGER,
    p_food_id INTEGER,
    p_beneficiary_id INTEGER,
    p_quantity INTEGER
)
LANGUAGE plpgsql AS $$
DECLARE
    v_available_quantity INTEGER;
    v_expiry_date DATE;
    v_food_type VARCHAR;
    v_new_dist_id INTEGER;
BEGIN
    SELECT Quantity, Expiry_Date, Food_Type 
    INTO v_available_quantity, v_expiry_date, v_food_type
    FROM FOOD WHERE Food_ID = p_food_id;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Food item not found';
    END IF;
    
    IF v_expiry_date < CURRENT_DATE THEN
        RAISE EXCEPTION 'Cannot distribute expired food. Expiry Date: %', v_expiry_date;
    END IF;
    
    IF v_available_quantity < p_quantity THEN
        RAISE EXCEPTION 'Insufficient food quantity. Available: %, Requested: %', 
                        v_available_quantity, p_quantity;
    END IF;
    
    IF p_distribution_id IS NULL THEN
        SELECT COALESCE(MAX(Distribution_ID), 0) + 1 INTO v_new_dist_id FROM DISTRIBUTION;
    ELSE
        v_new_dist_id := p_distribution_id;
    END IF;
    
    INSERT INTO DISTRIBUTION (Distribution_ID, Distribution_Date, Quantity_Distributed, 
                              Donor_ID, NGO_ID, Food_ID, Beneficiary_ID, Distribution_Status)
    VALUES (v_new_dist_id, CURRENT_DATE, p_quantity, 
            p_donor_id, p_ngo_id, p_food_id, p_beneficiary_id, 'Completed');
    
    UPDATE FOOD SET Quantity = Quantity - p_quantity WHERE Food_ID = p_food_id;
    UPDATE FOOD SET Status = 'Distributed' WHERE Food_ID = p_food_id AND Quantity = 0;
    
    RAISE NOTICE 'Distribution completed successfully. Distribution ID: %', v_new_dist_id;
END;
$$;

-- ============================================
-- PROCEDURE 2: Generate Waste Report
-- ============================================
CREATE OR REPLACE PROCEDURE Generate_Waste_Report(
    p_week_start DATE DEFAULT CURRENT_DATE - INTERVAL '7 days'
)
LANGUAGE plpgsql AS $$
DECLARE
    v_total_wasted INTEGER;
    v_total_donated INTEGER;
    v_waste_percentage NUMERIC;
BEGIN
    SELECT COALESCE(SUM(f.Quantity), 0) INTO v_total_wasted
    FROM FOOD f
    WHERE f.Status = 'Expired'
      AND f.Donation_Date BETWEEN p_week_start AND p_week_start + INTERVAL '6 days';
    
    SELECT COALESCE(SUM(f.Quantity), 0) INTO v_total_donated
    FROM FOOD f
    WHERE f.Donation_Date BETWEEN p_week_start AND p_week_start + INTERVAL '6 days';
    
    IF v_total_donated > 0 THEN
        v_waste_percentage := (v_total_wasted::NUMERIC / v_total_donated) * 100;
    ELSE
        v_waste_percentage := 0;
    END IF;
    
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'WEEKLY FOOD WASTE REPORT';
    RAISE NOTICE 'Week Starting: %', p_week_start;
    RAISE NOTICE 'Total Food Donated: % kg', v_total_donated;
    RAISE NOTICE 'Total Food Wasted: % kg', v_total_wasted;
    RAISE NOTICE 'Waste Percentage: % %', ROUND(v_waste_percentage, 2);
    RAISE NOTICE '==========================================';
END;
$$;

-- ============================================
-- TRIGGER 1: Prevent Expired Food Distribution
-- ============================================
CREATE OR REPLACE FUNCTION prevent_expired_food_trigger()
RETURNS TRIGGER AS $$
DECLARE
    exp_date DATE;
BEGIN
    SELECT Expiry_Date INTO exp_date
    FROM FOOD WHERE Food_ID = NEW.Food_ID;
    
    IF exp_date < CURRENT_DATE THEN
        RAISE EXCEPTION 'Cannot distribute expired food';
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER Prevent_Expired_Food
    BEFORE INSERT ON DISTRIBUTION
    FOR EACH ROW
    EXECUTE FUNCTION prevent_expired_food_trigger();

-- ============================================
-- TRIGGER 2: Log Distribution Changes
-- ============================================
CREATE OR REPLACE FUNCTION log_distribution_changes()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO distribution_audit_log (distribution_id, action_type, new_quantity, new_status, changed_by)
        VALUES (NEW.Distribution_ID, 'INSERT', NEW.Quantity_Distributed, NEW.Distribution_Status, CURRENT_USER);
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO distribution_audit_log (distribution_id, action_type, old_quantity, new_quantity, old_status, new_status, changed_by)
        VALUES (NEW.Distribution_ID, 'UPDATE', OLD.Quantity_Distributed, NEW.Quantity_Distributed, OLD.Distribution_Status, NEW.Distribution_Status, CURRENT_USER);
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        INSERT INTO distribution_audit_log (distribution_id, action_type, old_quantity, old_status, changed_by)
        VALUES (OLD.Distribution_ID, 'DELETE', OLD.Quantity_Distributed, OLD.Distribution_Status, CURRENT_USER);
        RETURN OLD;
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_distribution_changes
    AFTER INSERT OR UPDATE OR DELETE ON DISTRIBUTION
    FOR EACH ROW
    EXECUTE FUNCTION log_distribution_changes();

-- ============================================
-- VIEWS
-- ============================================
CREATE OR REPLACE VIEW NGO_Distribution_Report AS
SELECT 
    n.NGO_ID,
    n.NGO_Name,
    n.Location,
    COUNT(DISTINCT d.Distribution_ID) AS Total_Distributions,
    COALESCE(SUM(d.Quantity_Distributed), 0) AS Total_Food
FROM NGO n
LEFT JOIN DISTRIBUTION d ON n.NGO_ID = d.NGO_ID AND d.Distribution_Status = 'Completed'
GROUP BY n.NGO_ID, n.NGO_Name, n.Location;

CREATE OR REPLACE VIEW Donor_Contribution_Report AS
SELECT 
    d.Donor_ID,
    d.Donor_Name,
    d.Donor_Type,
    COUNT(DISTINCT f.Food_ID) AS Total_Donations,
    COALESCE(SUM(f.Quantity), 0) AS Total_Food_Donated,
    COALESCE(SUM(di.Quantity_Distributed), 0) AS Food_Distributed,
    Get_Donor_Rank(d.Donor_ID) AS Donor_Rank
FROM DONOR d
LEFT JOIN FOOD f ON d.Donor_ID = f.Donor_ID
LEFT JOIN DISTRIBUTION di ON f.Food_ID = di.Food_ID AND di.Distribution_Status = 'Completed'
GROUP BY d.Donor_ID, d.Donor_Name, d.Donor_Type;

-- ============================================
-- CURSOR FUNCTION
-- ============================================
CREATE OR REPLACE FUNCTION process_all_food()
RETURNS TABLE(food_type VARCHAR, quantity INTEGER, expiry_date DATE) AS $$
DECLARE
    food_cursor CURSOR FOR SELECT Food_Type, Quantity, Expiry_Date FROM FOOD;
    v_food_type VARCHAR;
    v_quantity INTEGER;
    v_expiry_date DATE;
BEGIN
    OPEN food_cursor;
    LOOP
        FETCH food_cursor INTO v_food_type, v_quantity, v_expiry_date;
        EXIT WHEN NOT FOUND;
        
        food_type := v_food_type;
        quantity := v_quantity;
        expiry_date := v_expiry_date;
        RETURN NEXT;
    END LOOP;
    CLOSE food_cursor;
END;
$$ LANGUAGE plpgsql;