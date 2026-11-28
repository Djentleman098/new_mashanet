-- Development seed data for Mashanet
-- Run this after init_db.py to populate sample data
-- This assumes a fresh database with roles already created by init_db.py

-- Seed sample users with admin and read_only roles (if roles exist)
INSERT INTO auth (uuid, username, role_uuid)
SELECT gen_random_uuid(), 'localadmin', r.uuid FROM role r WHERE r.role='admin' AND r.deleted_at IS NULL
AND EXISTS (SELECT 1 FROM role WHERE role='admin' AND deleted_at IS NULL);

INSERT INTO auth (uuid, username, role_uuid)
SELECT gen_random_uuid(), 'readonlyuser', r.uuid FROM role r WHERE r.role='read_only' AND r.deleted_at IS NULL
AND EXISTS (SELECT 1 FROM role WHERE role='read_only' AND deleted_at IS NULL);

-- Seed categories
INSERT INTO categories (uuid, title, group_title) VALUES
    (gen_random_uuid(), 'תורה חילית', 'תורה'),
    (gen_random_uuid(), 'כוח אדם', 'פקודות'),
    (gen_random_uuid(), 'ביקורת', 'בקרה'),
    (gen_random_uuid(), 'תחקירים', 'למידה'),
    (gen_random_uuid(), 'הנחיות', 'הנחיות'),
    (gen_random_uuid(), 'סמכויות', 'סמכויות'),
    (gen_random_uuid(), 'ת"ש', 'ת"ש ופרט'),
    (gen_random_uuid(), '米尔ואים', '米尔ואים');

-- Seed subjects
INSERT INTO subjects (uuid, title, group_title) VALUES
    (gen_random_uuid(), 'סדיר', 'תורה'),
    (gen_random_uuid(), 'ميلואים', 'תורה'),
    (gen_random_uuid(), 'ת"ש', 'תורה'),
    (gen_random_uuid(), 'נפגעים', 'תורה'),
    (gen_random_uuid(), 'משמעת', 'תורה'),
    (gen_random_uuid(), 'חירום', 'תורה'),
    (gen_random_uuid(), 'כשרות', 'ביקורת'),
    (gen_random_uuid(), 'ביקורת חיצונית', 'ביקורת');

-- Seed domains
INSERT INTO domains (uuid, title) VALUES
    (gen_random_uuid(), 'סדיר'),
    (gen_random_uuid(), 'ميلואים'),
    (gen_random_uuid(), 'ת"ש ופרט'),
    (gen_random_uuid(), 'נפגעים'),
    (gen_random_uuid(), 'שגרה ומשמעת'),
    (gen_random_uuid(), 'חירום'),
    (gen_random_uuid(), '秣战备'),
    (gen_random_uuid(), 'תוב"ם');

-- Seed document types
INSERT INTO document_types (uuid, title, category_uuid) VALUES
    (gen_random_uuid(), 'ספר תורה מלא', (SELECT uuid FROM categories WHERE title='תורה חילית' AND deleted_at IS NULL LIMIT 1)),
    (gen_random_uuid(), 'הוראה מקצועית', (SELECT uuid FROM categories WHERE title='תורה חילית' AND deleted_at IS NULL LIMIT 1)),
    (gen_random_uuid(), 'מדריך מקצועי', (SELECT uuid FROM categories WHERE title='תורה חילית' AND deleted_at IS NULL LIMIT 1)),
    (gen_random_uuid(), 'אוגדן', (SELECT uuid FROM categories WHERE title='תורה חילית' AND deleted_at IS NULL LIMIT 1)),
    (gen_random_uuid(), 'פקודת כ"א', (SELECT uuid FROM categories WHERE title='כוח אדם' AND deleted_at IS NULL LIMIT 1)),
    (gen_random_uuid(), 'הנחיות קמש"ר', (SELECT uuid FROM categories WHERE title='הנחיות' AND deleted_at IS NULL LIMIT 1)),
    (gen_random_uuid(), 'תב"ם', (SELECT uuid FROM categories WHERE title='תוב"ם' AND deleted_at IS NULL LIMIT 1));

-- Seed commander message
INSERT INTO commander_message (uuid, title, author, letter_date, description, quote) VALUES
    (gen_random_uuid(), 'איגרת קמש"ר - מלחמת חרבות ברזל', 'רמ"ח חיל משאבי האנוש', '2026-11-25T00:00:00Z',
     'לאחר מלחמת חרבות ברזל, ערך החיל משתנה. אנו מתמודדים אתגרים חדשים ודורשים מהכל גבוה.

הנחיות对我们的工作:

1. שיקוף המלחמה בתורה החילית
2. טיפול מתקדם בנפגעים וbservה במשפחות
3. קיימאות ורציפות תפקודית במצבי לחימה
4. שיפור רציף של הכשירות והכשירות

ביחד נמשיך ללחום במערך האנושי.',
     'לאחר מלחמת חרבות ברזל, ערך החיל משתנה. אנו מתמודדים אתגרים חדשים ודורשים מהכל גבוה.');

-- Seed sample documents
INSERT INTO documents (uuid, username, document_type_uuid, technical_title, title, description, active, documnet_date) VALUES
    (gen_random_uuid(), 'localadmin', (SELECT uuid FROM document_types WHERE title='ספר תורה מלא' AND deleted_at IS NULL LIMIT 1), 'ogueid-2026.pdf',
     'אוגדן ניהול המשא"ן בגדוד הסדיר', 'המדריך המקיף לקציני ומש"קי משא"ן בגדודי השדה: שגרת הטיפול בחייל, בניין הכוח וניהול תמונת מצב.',
     true, '2026-01-15T00:00:00Z'),
    (gen_random_uuid(), 'localadmin', (SELECT uuid FROM document_types WHERE title='הוראה מקצועית' AND deleted_at IS NULL LIMIT 1), 'duch-1-handbook-2026.pdf',
     'נוהל בקרת דו"ח 1 ורציפות דיווח', 'פרוטוקול מחייבפתיחה, אימות וחתימת דו"ח 1 יומי ביחידות צה"ל.',
     true, '2026-02-20T00:00:00Z'),
    (gen_random_uuid(), 'localadmin', (SELECT uuid FROM document_types WHERE title='פקודת כ"א' AND deleted_at IS NULL LIMIT 1), 'koca-01-2026.pdf',
     'פקודת כ"א 01/26: נהלי הצבות, סיפוחים ומעבר בין יחידות', 'הנחיות מחייבות לביצוע תנועות כוח אדם, טפסי טיולים דיגיטליים והזנת אסמכתאות.',
     true, '2026-01-01T00:00:00Z');

-- Link document to domains and subjects
INSERT INTO document_domain (uuid, document_uuid, domain_uuid) VALUES
    (gen_random_uuid(), (SELECT uuid FROM documents WHERE title LIKE '%אוגדן ניהול%' LIMIT 1), (SELECT uuid FROM domains WHERE title='סדיר' LIMIT 1)),
    (gen_random_uuid(), (SELECT uuid FROM documents WHERE title LIKE '%דו"ח 1%' LIMIT 1), (SELECT uuid FROM domains WHERE title='סדיר' LIMIT 1));

INSERT INTO document_subject (uuid, document_uuid, subject_uuid) VALUES
    (gen_random_uuid(), (SELECT uuid FROM documents WHERE title LIKE '%אוגדן ניהול%' LIMIT 1), (SELECT uuid FROM subjects WHERE title='סדיר' LIMIT 1)),
    (gen_random_uuid(), (SELECT uuid FROM documents WHERE title LIKE '%דו"ח 1%' LIMIT 1), (SELECT uuid FROM subjects WHERE title='נפגעים' LIMIT 1));

-- Seed updates feed
INSERT INTO updates (uuid, username, category_uuid, subject_uuid, title, description, active_from, active_until) VALUES
    (gen_random_uuid(), 'localadmin', (SELECT uuid FROM categories WHERE title='תורה חילית' LIMIT 1), (SELECT uuid FROM subjects WHERE title='סדיר' LIMIT 1),
     'עדכון הנחיה חדשה - סדיר', 'פורסם עדכון הנחיות מקצועי לשירות סדיר ומילואים במאגר התורה החילי.',
     '2026-10-22T00:00:00Z', NULL),
    (gen_random_uuid(), 'localadmin', (SELECT uuid FROM categories WHERE title='תורה חילית' LIMIT 1), (SELECT uuid FROM subjects WHERE title='miluim' LIMIT 1),
     'הקלה תורתית בדיווח דו"ח 1', 'הארכת חלון הדיווח עד השעה 10:30 עבור יחידות מתמרנות בגזרות הקצה.',
     '2026-10-20T00:00:00Z', '2026-11-20T00:00:00Z'),
    (gen_random_uuid(), 'localadmin', (SELECT uuid FROM categories WHERE title='כוח אדם' LIMIT 1), NULL,
     'פקודת כוח אדם חדשה - מעבר בין יחידות', 'פורסם נוהל מעודכן למעבר בין יחידות, הצבות, סיפוחים.',
     '2026-10-18T00:00:00Z', NULL),
    (gen_random_uuid(), 'localadmin', (SELECT uuid FROM categories WHERE title='ביקורת' LIMIT 1), NULL,
     'אוגדן ביקורת 2026', 'ערכת ההכנה המלאה לביקורות מטכ"ליות ופיקודיות זמינה כעת.',
     '2026-10-14T00:00:00Z', NULL);

-- Seed links
INSERT INTO links (uuid, title, link, description, active) VALUES
    (gen_random_uuid(), 'מערכת שחר', 'https://shachar.idf.gov.il', 'מערכת שכר ותנועות', true),
    (gen_random_uuid(), 'מערכת חוץ', 'https://chutz.idf.gov.il', 'מערכת משלוחי חוץ', true),
    (gen_random_uuid(), 'פורטל מילואים', 'https://miluim.idf.gov.il', 'פורטל שירות מילואים', true),
    (gen_random_uuid(), 'מערכת תנועות', 'https://tan.rotem.gov.il', 'מערכת תנועות רציפות', true),
    (gen_random_uuid(), 'מערכת דוח 1', 'https://duch1.idf.gov.il', 'מערכת דיווח נוכחות יומית', true);

-- Seed reference types (אסמכתאות)
INSERT INTO reference_types (uuid, title) VALUES
    (gen_random_uuid(), 'תקלה'),
    (gen_random_uuid(), 'השבתה'),
    (gen_random_uuid(), 'הקלות תורתיות'),
    (gen_random_uuid(), 'הנחיות דחופות'),
    (gen_random_uuid(), 'הנחיות צבאיות');

-- Seed sample references (אסמכתאות) - note: "references" is a reserved keyword in DuckDB
INSERT INTO "references" (uuid, reference_type_uuid, start_date, end_date, title, description) VALUES
    (gen_random_uuid(), (SELECT uuid FROM reference_types WHERE title='תקלה' LIMIT 1),
     '2026-10-27T08:00:00Z', NULL,
     'איטיות בסנכרון הזנות תנועה למערכת המרכזית',
     '媒介 סנכרון בין היחידה למרכז. אין חשש לאובדן נתונים.\n\nנוהל עבודה: תעדו פעולות במערכת גיבוי והזינו בדיעבד após סיום הסנכרון.'),
    (gen_random_uuid(), (SELECT uuid FROM reference_types WHERE title='השבתה' LIMIT 1),
     '2026-10-27T23:00:00Z', '2026-10-28T01:00:00Z',
     'השבתת תחזוקה מתוכננת במערכת דו"ח 1',
     'לצורך שדרוג שרתי מסד הנתונים תבוצע השבתה יזומה.\n\nכל המשתמשים מתבקשים לסייםהזנות עד 22:45.');

INSERT INTO reference_domain (uuid, reference_uuid, domain_uuid) VALUES
    (gen_random_uuid(), (SELECT uuid FROM "references" WHERE title LIKE '%איטיות%' LIMIT 1), (SELECT uuid FROM domains WHERE title='秣战备' LIMIT 1)),
    (gen_random_uuid(), (SELECT uuid FROM "references" WHERE title LIKE '%השבתת%' LIMIT 1), (SELECT uuid FROM domains WHERE title='סדיר' LIMIT 1));

INSERT INTO reference_subject (uuid, reference_uuid, subject_uuid) VALUES
    (gen_random_uuid(), (SELECT uuid FROM "references" WHERE title LIKE '%איטיות%' LIMIT 1), (SELECT uuid FROM subjects WHERE title='秣战备' LIMIT 1));

-- Seed system versions
INSERT INTO system_versions (uuid, title, version_date, description) VALUES
    (gen_random_uuid(), 'systems tan 2.5.0', '2026-10-01T00:00:00Z', 'שדרוג גרסה עם שיפורים ביצועים ותיקוני באגים.'),
    (gen_random_uuid(), 'מערכת חוץ 1.8.3', '2026-09-15T00:00:00Z', 'עדכון חלקי עם תיקון אבטחת מידע.');

-- Seed units (organization structure)
INSERT INTO units (uuid, pkd, ugd, htv, unit) VALUES
    (gen_random_uuid(), 'פיקוד מרכז', NULL, NULL, 'פיקוד מרכז'),
    (gen_random_uuid(), 'פיקוד מרכז', 'אוגדה 162', NULL, 'אוגדה 162'),
    (gen_random_uuid(), 'פיקוד מרכז', 'אוגדה 162', 'חטיבה 217', 'חטיבה 217'),
    (gen_random_uuid(), 'פיקוד מרכז', 'אוגדה 162', 'חטיבה 217', 'פלוגת תוב"ם'),
    (gen_random_uuid(), 'פיקוד דרום', NULL, NULL, 'פיקוד דרום'),
    (gen_random_uuid(), 'פיקוד צפון', NULL, NULL, 'פיקוד צפון');

-- Seed assessments (ביקורת כשירות)
INSERT INTO assessments (uuid, unit_uuid, title, description, document_uuid) VALUES
    (gen_random_uuid(), (SELECT uuid FROM units WHERE unit='חטיבה 217' LIMIT 1),
     'ביקורת כשירות חטיבה 217 - אוקטובר 2026', 'ביקורת מקיפה של כושר הפעלת החטיבה.',
     NULL),
    (gen_random_uuid(), (SELECT uuid FROM units WHERE unit='פלוגת תוב"ם' LIMIT 1),
     'ביקורת כשירות פלוגת תוב"ם - ספטמבר 2026', 'בקרת כושר הפעלת פלוגת תוב"ם.',
     NULL);

-- Seed league scores (ליגת המשא"ן)
INSERT INTO league_scores (uuid, pkd, ugd, htv, unit, score_date, score) VALUES
    (gen_random_uuid(), 'פיקוד מרכז', 'אוגדה 162', 'חטיבה 217', 'חטיבה 217', '2026-10-01T00:00:00Z', 89.5),
    (gen_random_uuid(), 'פיקוד מרכז', 'אוגדה 162', 'חטיבה 217', 'חטיבה 217', '2026-09-01T00:00:00Z', 87.2),
    (gen_random_uuid(), 'פיקוד דרום', NULL, 'פיקוד דרום', 'פיקוד דרום', '2026-10-01T00:00:00Z', 92.1),
    (gen_random_uuid(), 'פיקוד צפון', NULL, 'פיקוד צפון', 'פיקוד צפון', '2026-10-01T00:00:00Z', 95.3);

-- Seed contact information
INSERT INTO contact (uuid, title, description, phone_number, email, active) VALUES
    (gen_random_uuid(), 'מרכז משא"ן 360', 'מרכז תמיכה ומענה למשרתים', '03-555-1234', 'mashan360@idf.gov.il', true),
    (gen_random_uuid(), 'ענף תוב"ם', 'תוב"ם ותקלות מערכתיות', '03-555-5678', 'tovam@idf.gov.il', true),
    (gen_random_uuid(), 'ת"ש ופרט', 'ת"ש, סיוע ו_PARTicular', '03-555-9012', 'tash@idf.gov.il', true);

-- Seed visits (for tracking)
INSERT INTO visits (uuid, username) VALUES
    (gen_random_uuid(), 'localadmin');
