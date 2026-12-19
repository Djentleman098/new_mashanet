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





