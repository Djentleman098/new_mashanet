-- Development seed data for Mashanet
-- Run this after init_db.py to populate sample data

-- Insert standard system role if not exists
INSERT OR IGNORE INTO role (uuid, role) VALUES
    (gen_random_uuid(), 'מנהלן');

-- Insert admin user if not exists (uses מנהלן role)
INSERT OR IGNORE INTO auth (uuid, username, role_uuid)
SELECT gen_random_uuid(), 'admin', r.uuid
FROM role r WHERE r.role = 'מנהלן';

-- Insert sample links
INSERT OR IGNORE INTO links (uuid, title, link, description, active, "order") VALUES
    (gen_random_uuid(), 'Home', '/', 'Home page', true, 1),
    (gen_random_uuid(), 'Torah', '/torah', 'Torah section', true, 2),
    (gen_random_uuid(), 'Asmachta', '/asmachta', 'Asmachta section', true, 3);

-- Insert sample categories
INSERT OR IGNORE INTO categories (uuid, title, group_title) VALUES
    (gen_random_uuid(), 'Weekly Parsha', 'Torah'),
    (gen_random_uuid(), 'Holidays', 'Torah'),
    (gen_random_uuid(), 'Prayers', 'Torah');

-- Insert sample subjects
INSERT OR IGNORE INTO subjects (uuid, title, group_title) VALUES
    (gen_random_uuid(), 'Genesis', 'Torah'),
    (gen_random_uuid(), 'Exodus', 'Torah'),
    (gen_random_uuid(), 'Leviticus', 'Torah');

-- Insert sample domains
INSERT OR IGNORE INTO domains (uuid, title) VALUES
    (gen_random_uuid(), 'General'),
    (gen_random_uuid(), 'Special');

-- Insert sample document types
INSERT OR IGNORE INTO document_types (uuid, title, category_uuid)
SELECT gen_random_uuid(), 'Article', c.uuid FROM categories c WHERE c.title = 'Weekly Parsha';

-- Insert sample commander message
INSERT OR IGNORE INTO commander_message (uuid, title, description, author) VALUES
    (gen_random_uuid(), 'Welcome', 'Welcome to Mashanet', 'Commander');

-- Insert sample contact
INSERT OR IGNORE INTO contact (uuid, title, description, phone_number, email, active) VALUES
    (gen_random_uuid(), 'Support', 'Contact support', '123-456-7890', 'support@example.com', true);

-- Insert sample system version
INSERT OR IGNORE INTO system_versions (uuid, title, description) VALUES
    (gen_random_uuid(), 'v1.0', 'Initial release');

-- Insert sample units
INSERT OR IGNORE INTO units (uuid, unit) VALUES
    (gen_random_uuid(), 'Unit 1'),
    (gen_random_uuid(), 'Unit 2');

-- Insert sample reference types
INSERT OR IGNORE INTO reference_types (uuid, title) VALUES
    (gen_random_uuid(), 'Book'),
    (gen_random_uuid(), 'Article');

-- Insert sample assessments
INSERT OR IGNORE INTO assessments (uuid, title, unit_uuid, description)
SELECT gen_random_uuid(), 'Assessment 1', u.uuid, 'Sample assessment'
FROM units u LIMIT 1;

-- Insert sample reviews
INSERT OR IGNORE INTO reviews (uuid, title, unit_uuid, description)
SELECT gen_random_uuid(), 'Review 1', u.uuid, 'Sample review'
FROM units u LIMIT 1;

-- Insert sample league scores
INSERT OR IGNORE INTO league_scores (uuid, pkd, ugd, htv, unit, score_date, score) VALUES
    (gen_random_uuid(), 'PKD1', 'UGD1', 'HTV1', 'Unit 1', current_timestamp, 95.5);

-- Insert sample training and doctrine documents (hadracha & torah)
INSERT OR IGNORE INTO documents (uuid, title, description, technical_title, active) VALUES
    (gen_random_uuid(), 'ערכת הדרכה לקליטת משרתים', 'מערך שיעור ומצגת הדרכה לקליטת חיילים ומפקדים ביחידה', 'sec:hadracha|klita_guide', true),
    (gen_random_uuid(), 'חוברת תרגול מערכות משא״ן', 'מדריך למידה ותרגול מעשי להפעלת מערכות המשא״ן השונות', 'sec:hadracha|systems_practice', true),
    (gen_random_uuid(), 'מארז הדרכה לרכזי כ״א', 'מערך הדרכה שלם עבור סגלי ורכזי כוח האדם בגדודים', 'sec:hadracha|koach_adam_pack', true);
