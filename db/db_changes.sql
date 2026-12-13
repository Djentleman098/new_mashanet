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



