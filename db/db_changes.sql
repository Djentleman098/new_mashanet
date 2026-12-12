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

-- 5. שיוך משתמשים ראשוני לבדיקת IWA וסביבות פיתוח
INSERT INTO "auth" (username, role_uuid)
SELECT u.username, r.uuid
FROM (
    VALUES
        ('admin', 'admin'),
        ('admin', 'מנהלן'),
        ('johna', 'admin'),
        ('johna', 'מנהלן'),
        ('s8638260', 'ענף תוה"ד'),
        ('tohad_user', 'ענף תוה"ד'),
        ('tovam_user', 'ענף תוב"ם'),
        ('ka_user', 'ענף כ"א'),
        ('aka_user', 'ענף ביקורת אכ"א'),
        ('bahad11_user', 'בה"ד 11'),
        ('hov_user', 'רמ"ד הו"ב')
) AS u(username, role_name)
JOIN "role" r ON r.role = u.role_name AND r.deleted_at IS NULL
WHERE NOT EXISTS (
    SELECT 1 FROM "auth" a
    WHERE lower(a.username) = lower(u.username) AND a.role_uuid = r.uuid AND a.deleted_at IS NULL
);


