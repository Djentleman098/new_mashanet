-- ==============================================================================
-- Mashanet Database Migration Log / שינויים במסד הנתונים
-- התאמות לטבלת ניטור שימושיות והגדרת תצוגת דבר המפקד (PDF / טקסט)
-- ==============================================================================

-- 1. טבלת ניטור שימושיות (Usage Logs)
-- שמירת לוגים של כניסות לאתר (התחלת סשן) וכניסות לכל אחד מעמודי האתר
CREATE TABLE IF NOT EXISTS "usage_logs" (
    uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at TIMESTAMP,
    username VARCHAR NOT NULL,
    action_type VARCHAR NOT NULL,
    page_name VARCHAR,
    details VARCHAR
);

-- 2. הוספת עמודת אופן תצוגה לטבלת דבר המפקד (טקסט חופשי או מסמך PDF)
ALTER TABLE "commander_message" ADD COLUMN IF NOT EXISTS display_mode VARCHAR DEFAULT 'text';

-- 3. טבלאות נוספות עבור מודולי סגל, גלריה ומורשת
CREATE TABLE IF NOT EXISTS "segal_dashboards" (
    uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at TIMESTAMP,
    title VARCHAR NOT NULL,
    description VARCHAR,
    file_path VARCHAR,
    "order" INTEGER,
    order_ INTEGER,
    active BOOLEAN DEFAULT true NOT NULL
);

CREATE TABLE IF NOT EXISTS "gallery_subjects" (
    uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at TIMESTAMP,
    title VARCHAR NOT NULL,
    group_title VARCHAR
);

CREATE TABLE IF NOT EXISTS "gallery_images" (
    uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at TIMESTAMP,
    title VARCHAR,
    description VARCHAR,
    file_path VARCHAR NOT NULL,
    gallery_subject_uuid UUID REFERENCES gallery_subjects(uuid),
    "order" INTEGER,
    order_ INTEGER,
    active BOOLEAN DEFAULT true NOT NULL
);

CREATE TABLE IF NOT EXISTS "moreshet_articles" (
    uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at TIMESTAMP,
    title VARCHAR NOT NULL,
    kicker VARCHAR,
    period VARCHAR,
    period_label VARCHAR,
    date VARCHAR,
    deck VARCHAR,
    image VARCHAR,
    file_path VARCHAR,
    image_caption VARCHAR,
    description VARCHAR,
    full_content TEXT,
    author VARCHAR,
    read_time VARCHAR,
    "order" INTEGER,
    order_ INTEGER,
    active BOOLEAN DEFAULT true NOT NULL
);

-- 4. הזנת תפקידים מערכתיים וענפיים לניהול הרשאות מבוסס תפקיד (RBAC)
INSERT INTO "role" (role)
SELECT r FROM (
    VALUES
        ('admin'),
        ('מנהלן'),
        ('ענף תוה"ד'),
        ('ענף תוב"ם'),
        ('ענף כ"א'),
        ('ענף ביקורת אכ"א'),
        ('בה"ד 11'),
        ('רמ"ד הו"ב'),
        ('read_only')
) AS new_roles(r)
WHERE NOT EXISTS (
    SELECT 1 FROM "role" WHERE role = new_roles.r AND deleted_at IS NULL
);

-- 6. עדכון הרשאות: ביטול תפקידי admin ו-read_only, השארת מנהלן ותפקידים ענפיים בלבד
-- העברת משתמשים שהוגדרו עם תפקיד admin לתפקיד מנהלן
INSERT INTO "auth" (username, role_uuid)
SELECT a.username, r_target.uuid
FROM "auth" a
JOIN "role" r_old ON a.role_uuid = r_old.uuid AND r_old.role = 'admin'
JOIN "role" r_target ON r_target.role = 'מנהלן' AND r_target.deleted_at IS NULL
WHERE a.deleted_at IS NULL
  AND NOT EXISTS (
      SELECT 1 FROM "auth" a2
      WHERE lower(a2.username) = lower(a.username)
        AND a2.role_uuid = r_target.uuid
        AND a2.deleted_at IS NULL
  );

-- מחיקה רכה של תפקידי admin ו-read_only מטבלת התפקידים
UPDATE "role"
SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
WHERE role IN ('admin', 'read_only') AND deleted_at IS NULL;

-- 7. הוספת ערכות הדרכה לדוגמה עבור עמוד הדרכה (Hatmaa)
INSERT INTO "documents" (uuid, title, description, technical_title, active)
SELECT gen_random_uuid(), d.title, d.description, d.technical_title, true
FROM (
    VALUES
        ('ערכת הדרכה לקליטת משרתים', 'מערך שיעור ומצגת הדרכה לקליטת חיילים ומפקדים ביחידה', 'sec:hadracha|klita_guide'),
        ('חוברת תרגול מערכות משא״ן', 'מדריך למידה ותרגול מעשי להפעלת מערכות המשא״ן השונות', 'sec:hadracha|systems_practice'),
        ('מארז הדרכה לרכזי כ״א', 'מערך הדרכה שלם עבור סגלי ורכזי כוח האדם בגדודים', 'sec:hadracha|koach_adam_pack')
) AS d(title, description, technical_title)
WHERE NOT EXISTS (
    SELECT 1 FROM "documents" docs
    WHERE docs.title = d.title AND docs.deleted_at IS NULL
);

-- ==============================================================================
-- 8. התאמות סכמה עבור שיוך ארגוני, ביקורות אכ"א, תחקירים, דש"בים, גלריה וקבצים
-- תאריך עדכון: 2026-12-19
-- ==============================================================================

-- 8.1 הוספת שדה קוד יחידה לטבלת שיוך ארגוני (units)
ALTER TABLE "units" ADD COLUMN IF NOT EXISTS unit_code VARCHAR;

-- 8.2 הוספת שדות קובץ, ציון ושם מקורי לטבלת ביקורות כשירות (assessments)
ALTER TABLE "assessments" ADD COLUMN IF NOT EXISTS file_path VARCHAR;
ALTER TABLE "assessments" ADD COLUMN IF NOT EXISTS score DECIMAL(5,1);
ALTER TABLE "assessments" ADD COLUMN IF NOT EXISTS original_filename VARCHAR;

-- 8.3 הוספת שיוך יחידה (unit_uuid) ושם מקורי למסמכים (documents) עבור ניהול תחקירים
ALTER TABLE "documents" ADD COLUMN IF NOT EXISTS unit_uuid UUID;
ALTER TABLE "documents" ADD COLUMN IF NOT EXISTS original_filename VARCHAR;

-- 8.4 הוספת תאריך העלאה ושם מקורי לטבלת דש"בים סגל (segal_dashboards)
ALTER TABLE "segal_dashboards" ADD COLUMN IF NOT EXISTS dashboard_date TIMESTAMP DEFAULT current_timestamp;
ALTER TABLE "segal_dashboards" ADD COLUMN IF NOT EXISTS original_filename VARCHAR;

-- 8.5 הוספת תאריך תמונה לטבלת תמונות גלריה (gallery_images)
ALTER TABLE "gallery_images" ADD COLUMN IF NOT EXISTS image_date TIMESTAMP;

-- 8.6 הוספת שדה שם קובץ מקורי עבור איגרות מפקד ואסמכתאות
ALTER TABLE "commander_message" ADD COLUMN IF NOT EXISTS original_filename VARCHAR;
ALTER TABLE "references" ADD COLUMN IF NOT EXISTS original_filename VARCHAR;

-- 8.7 הוספת שדות קוד יחידה ו-UUID יחידה לטבלת ציוני ליגת המשא"ן (league_scores)
ALTER TABLE "league_scores" ADD COLUMN IF NOT EXISTS unit_code VARCHAR;
ALTER TABLE "league_scores" ADD COLUMN IF NOT EXISTS unit_uuid UUID;

-- ==============================================================================
-- 9. טבלאות ניהול מורשת: גליונות עיתון, ציוני דרך וכרוניקה, וסוגי כתבות
-- ==============================================================================

-- 9.1 הוספת סוג פרסום לכתבות ומבזקי מורשת
ALTER TABLE "moreshet_articles" ADD COLUMN IF NOT EXISTS article_type VARCHAR DEFAULT 'main';

-- 9.2 טבלת גליונות / מהדורות מורשת (הטאבים העליונים בעיתון)
CREATE TABLE IF NOT EXISTS "moreshet_periods" (
    uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at TIMESTAMP,
    title VARCHAR NOT NULL,
    period_key VARCHAR NOT NULL,
    order_ INTEGER DEFAULT 1,
    active BOOLEAN DEFAULT true NOT NULL
);

-- 9.3 טבלת כרוניקה: ציוני דרך בתולדות החיל (העמודה הצדדית)
CREATE TABLE IF NOT EXISTS "moreshet_milestones" (
    uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at TIMESTAMP,
    year VARCHAR NOT NULL,
    event VARCHAR NOT NULL,
    order_ INTEGER DEFAULT 1,
    active BOOLEAN DEFAULT true NOT NULL
);

-- 9.4 הזנת נתוני ברירת מחדל לגליונות מורשת (אם טרם הוזנו)
INSERT INTO "moreshet_periods" (title, period_key, order_, active)
SELECT p.title, p.period_key, p.order_, true
FROM (
    VALUES
        ('חרבות ברזל (2023–2026)', 'iron_swords', 1),
        ('עידן המחשוב (1985–2020)', 'transformation', 2),
        ('יום הכיפורים (1973)', 'yom_kippur', 3),
        ('הקמת החיל (1948)', 'foundation', 4)
) AS p(title, period_key, order_)
WHERE NOT EXISTS (
    SELECT 1 FROM "moreshet_periods" mp WHERE mp.period_key = p.period_key AND mp.deleted_at IS NULL
);

-- 9.5 הזנת נתוני ברירת מחדל לכרוניקה וציוני דרך (אם טרם הוזנו)
INSERT INTO "moreshet_milestones" (year, event, order_, active)
SELECT m.year, m.event, m.order_, true
FROM (
    VALUES
        ('1948', 'הקמת מערך השלישות (אג״ם 4) במלחמת העצמאות', 1),
        ('1973', 'הקמת מרכז השליטה המטכ״לי ומערך הנפגעים לאחר יום הכיפורים', 2),
        ('1992', 'מעבר לדיווח מצבות ממוחשב ותשתית מחשוב חילית', 3),
        ('2016', 'כינון חיל משאבי האנוש והטמעת משא״ן 360', 4),
        ('2023–2026', 'גיוס חירום היסטורי וליווי יחידות במלחמת חרבות ברזל', 5)
) AS m(year, event, order_)
WHERE NOT EXISTS (
    SELECT 1 FROM "moreshet_milestones" mm WHERE mm.year = m.year AND mm.deleted_at IS NULL
);

-- ==============================================================================
-- 10. טבלת ניהול טאבים ותתי-טאבים (Navigation Tabs Management)
-- תאריך עדכון: 2026-12-23
-- שליטה על תצוגת הטאבים ותתי-הטאבים בסרגל הניווט העליון, סדר הופעתם והפעלתם/השבתתם
-- ==============================================================================

CREATE TABLE IF NOT EXISTS "navigation_tabs" (
    uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at TIMESTAMP,
    tab_name VARCHAR NOT NULL,
    sub_tab_name VARCHAR,
    view_key VARCHAR NOT NULL,
    order_ INTEGER DEFAULT 1 NOT NULL,
    active BOOLEAN DEFAULT true NOT NULL
);

-- הזנת ברירת המחדל של כל הטאבים ותתי-הטאבים הקיימים במערכת
INSERT INTO "navigation_tabs" (tab_name, sub_tab_name, view_key, order_, active)
SELECT t.tab_name, t.sub_tab_name, t.view_key, t.order_, t.active
FROM (
    VALUES
        ('דבר המפקד', NULL, 'koad', 1, true),
        ('מורשת', NULL, 'moreshet', 2, true),
        ('מורשת', 'מורשת החיל', 'moreshet', 1, true),
        ('מורשת', 'ספר המורשת החיילי', 'moreshet_book', 2, true),
        ('מורשת', 'יזכור', 'yizkor', 3, true),
        ('מאגר הידע', NULL, 'torah', 3, true),
        ('הדרכה', NULL, 'hatmaa', 4, true),
        ('מערכות', NULL, 'maarachot', 5, true),
        ('סגל', NULL, 'segal', 6, true),
        ('תחקירים ולמידה', NULL, 'tachkirim', 7, true),
        ('ליגת המשא״ן', NULL, 'tacharut', 8, true),
        ('צור קשר', NULL, 'contact', 9, true)
) AS t(tab_name, sub_tab_name, view_key, order_, active)
WHERE NOT EXISTS (
    SELECT 1 FROM "navigation_tabs"
    WHERE tab_name = t.tab_name
      AND (sub_tab_name = t.sub_tab_name OR (sub_tab_name IS NULL AND t.sub_tab_name IS NULL))
      AND deleted_at IS NULL
);

-- ==============================================================================
-- 11. הוספת עמודת תמונה עבור איגרות מפקד (Koad)
-- ==============================================================================
ALTER TABLE "commander_message" ADD COLUMN IF NOT EXISTS image_path VARCHAR;

-- ==============================================================================
-- 12. הוספת עמודות מזהה סשן ומשך שהייה (שניות) לטבלת ניטור שימושיות (usage_logs)
-- ==============================================================================
ALTER TABLE "usage_logs" ADD COLUMN IF NOT EXISTS session_id VARCHAR;
ALTER TABLE "usage_logs" ADD COLUMN IF NOT EXISTS duration_seconds INTEGER;






