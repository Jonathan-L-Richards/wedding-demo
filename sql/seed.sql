-- SQL script to insert test profiles into the database
INSERT INTO households (household_id, household_name, invite_code) VALUES
    ('H-001', 'The O''Connor Family', 'OAK101'),
    ('H-002', 'Elena and Marcus Vance', 'PINE22'),
    ('H-003', 'Jordan Hayes', 'BIRCH3'),
    ('H-004', 'The Bennett-Cole Family', 'CEDAR4'),
    ('H-005', 'Nora O''Connor', 'MAPLE5'),
    ('H-006', 'Marcus Delgado', 'WILLOW')
ON CONFLICT (household_id) DO NOTHING;

INSERT INTO guests (guest_id, household_id, first_name, last_name, rsvp_status, meal_choice, dietary_notes, allows_plus_one, is_plus_one, plus_one_of_guest_id) VALUES
-- H-001: Large family, all Pending, apostrophe in last name
('G-101', 'H-001', 'Clara', 'O''Connor', 'Pending', NULL, NULL, FALSE, FALSE, NULL),
('G-102', 'H-001', 'Liam', 'O''Connor', 'Pending', NULL, NULL, FALSE, FALSE, NULL),
('G-103', 'H-001', 'Tessa', 'O''Connor', 'Pending', NULL, NULL, FALSE, FALSE, NULL),
('G-104', 'H-001', 'Owen', 'O''Connor', 'Pending', NULL, NULL, FALSE, FALSE, NULL),

  -- H-002: Mixed statuses (Attending + Declined)
('G-201', 'H-002', 'Elena', 'Vance', 'Attending', 'Fish', 'Gluten-free', FALSE, FALSE, NULL),
('G-202', 'H-002', 'Marcus', 'Vance', 'Declined', NULL, NULL, FALSE, FALSE, NULL),

  -- H-003: Solo guest with unused plus-one
('G-301', 'H-003', 'Jordan', 'Hayes', 'Pending', NULL, NULL, TRUE, FALSE, NULL),

  -- H-004: Hyphenated last name, one guest with a filled-in plus-one
('G-401', 'H-004', 'Hannah', 'Bennett-Cole', 'Attending', 'Chicken', 'No tree nuts', FALSE, FALSE, NULL),
('G-402', 'H-004', 'Miles', 'Bennett-Cole', 'Attending', 'Fish', NULL, TRUE, FALSE, NULL),
('G-402-P1', 'H-004', 'Priya', 'Nair', 'Attending', 'No Preference', 'Vegetarian', FALSE, TRUE, 'G-402'),

  -- H-005: Duplicate last name across households, solo Declined
('G-501', 'H-005', 'Nora', 'O''Connor', 'Declined', NULL, NULL, FALSE, FALSE, NULL),

  -- H-006: Duplicate first name across households, Attending with No Preference
('G-601', 'H-006', 'Marcus', 'Delgado', 'Attending', 'No Preference', NULL, FALSE, FALSE, NULL)
ON CONFLICT (guest_id) DO NOTHING;



