#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
סקריפט להוספת הרשאת מנהלן (Admin) למשתמש במערכת משאנ"ט 2.0
מעדכן את טבלת התפקידים (role) וטבלת ההרשאות (auth) ב-DuckDB.

אופן השימוש:
1. הרצה ישירה עם שם משתמש:
   python scripts/add_admin.py s8638260

2. הרצה אינטראקטיבית (ללא ארגומנטים - יבקש להקליד שם משתמש):
   python scripts/add_admin.py
   או לחיצה כפולה על add_admin.bat
"""

import sys
import os
import json
import getpass
import argparse
from pathlib import Path

# הגדרת קידוד פלט UTF-8 למניעת שגיאות במסוף Windows
if sys.stdout.encoding != 'utf-8':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
if sys.stderr.encoding != 'utf-8':
    try:
        sys.stderr.reconfigure(encoding='utf-8')
    except Exception:
        pass

# נתיב שורש הפרויקט
PROJECT_ROOT = Path(__file__).resolve().parent.parent

# בדיקה והפעלה מחדש עם venv אם duckdb לא מותקן בסביבת פייתון הנוכחית
try:
    import duckdb
except ImportError:
    candidate_venvs = [
        PROJECT_ROOT / 'deployment_local' / 'venv' / 'Scripts' / 'python.exe',
        PROJECT_ROOT / 'venv' / 'Scripts' / 'python.exe',
        PROJECT_ROOT / 'backend' / 'venv' / 'Scripts' / 'python.exe',
    ]
    venv_py = next((p for p in candidate_venvs if p.is_file()), None)
    if venv_py and sys.executable.lower() != str(venv_py).lower():
        import subprocess
        res = subprocess.run([str(venv_py), __file__] + sys.argv[1:])
        sys.exit(res.returncode)


def clean_username(raw_user: str) -> str:
    """ניקוי ונירמול שם המשתמש (הסרת דומיין, רווחים ואותיות קטנות)."""
    if not raw_user:
        return ''
    cleaned = raw_user.strip()
    # הסרת דומיין (CORP\username -> username)
    if '\\' in cleaned:
        cleaned = cleaned.split('\\')[-1]
    # הסרת סיומת דומיין (user@corp.mil -> user)
    if '@' in cleaned:
        cleaned = cleaned.split('@')[0]
    return cleaned.strip().lower()


def try_api_grant(username: str, port: int = 8000) -> bool:
    """
    במידה והשרת המקומי רץ ונועל את קובץ ה-DuckDB של deployment_local,
    מעדכנים את ההרשאה ישירות דרך ה-API של השרת הפעיל.
    """
    import urllib.request
    import urllib.error

    base_url = f"http://127.0.0.1:{port}"
    headers = {
        'x-remote-user': 'admin',
        'Content-Type': 'application/json',
    }

    try:
        # בדיקת זמינות השרת
        req = urllib.request.Request(f"{base_url}/api/crud/role", headers=headers)
        with urllib.request.urlopen(req, timeout=3) as resp:
            roles = json.loads(resp.read().decode('utf-8'))
    except Exception:
        return False

    admin_role = next((r for r in roles if r.get('role') == 'מנהלן'), None)
    if not admin_role:
        # יצירת תפקיד מנהלן דרך ה-API במידת הצורך
        try:
            req = urllib.request.Request(
                f"{base_url}/api/crud/role",
                data=json.dumps({'role': 'מנהלן'}).encode('utf-8'),
                headers=headers,
                method='POST'
            )
            with urllib.request.urlopen(req, timeout=3) as resp:
                created = json.loads(resp.read().decode('utf-8'))
                admin_role_uuid = created.get('uuid')
        except Exception as e:
            print(f"[-] שגיאה ביצירת תפקיד מנהלן דרך ה-API: {e}")
            return False
    else:
        admin_role_uuid = admin_role.get('uuid')

    # בדיקת הרשאות קיימות בטבלת auth
    try:
        req = urllib.request.Request(f"{base_url}/api/crud/auth", headers=headers)
        with urllib.request.urlopen(req, timeout=3) as resp:
            auth_entries = json.loads(resp.read().decode('utf-8'))
    except Exception as e:
        print(f"[-] שגיאה בקריאת טבלת auth מהשרת: {e}")
        return False

    existing = next(
        (a for a in auth_entries if a.get('username', '').lower() == username.lower() and a.get('role_uuid') == admin_role_uuid),
        None
    )

    if existing:
        if not existing.get('deleted_at'):
            print(f"[V] המשתמש '{username}' כבר מוגדר כמנהלן בשרת הפעיל (פורט {port}).")
            return True
        else:
            # שחזור הרשאה שנמחקה לוגית
            patch_url = f"{base_url}/api/crud/auth/{existing['uuid']}"
            req = urllib.request.Request(
                patch_url,
                data=json.dumps({'deleted_at': None}).encode('utf-8'),
                headers=headers,
                method='PATCH'
            )
            try:
                with urllib.request.urlopen(req, timeout=3):
                    print(f"[V] הרשאת מנהלן שוחזרה בהצלחה בשרת הפעיל עבור '{username}'.")
                    return True
            except Exception as e:
                print(f"[-] שגיאה בשחזור הרשאה דרך ה-API: {e}")
                return False

    # הוספת הרשאה חדשה
    try:
        req = urllib.request.Request(
            f"{base_url}/api/crud/auth",
            data=json.dumps({'username': username, 'role_uuid': admin_role_uuid}).encode('utf-8'),
            headers=headers,
            method='POST'
        )
        with urllib.request.urlopen(req, timeout=3) as resp:
            print(f"[V] הרשאת מנהלן נוספה בהצלחה בשרת הפעיל עבור המשתמש '{username}'.")
            return True
    except Exception as e:
        print(f"[-] שגיאה בהוספת הרשאה דרך ה-API: {e}")
        return False


def grant_admin_in_duckdb(db_path: Path, username: str) -> bool:
    """הוספת הרשאת מנהלן ישירות לקובץ DuckDB."""
    try:
        import duckdb
    except ImportError:
        print(f"[-] מודול duckdb אינו זמין בסביבה זו עבור {db_path}.")
        return False

    if not db_path.is_file():
        return False

    try:
        conn = duckdb.connect(str(db_path))
    except Exception as e:
        err_msg = str(e)
        if 'being used by another process' in err_msg or 'IO Error' in err_msg:
            # הקובץ נעול על ידי תהליך אחר (כגון שרת מקומי שרץ כעת)
            return try_api_grant(username)
        print(f"[-] שגיאה בפתיחת בסיס הנתונים {db_path}: {e}")
        return False

    try:
        # 1. וידוא קיום תפקיד 'מנהלן' בטבלת role
        role_row = conn.execute(
            "SELECT uuid, deleted_at FROM role WHERE role = 'מנהלן'"
        ).fetchone()

        if not role_row:
            inserted = conn.execute(
                "INSERT INTO role (role) VALUES ('מנהלן') RETURNING uuid"
            ).fetchone()
            admin_role_uuid = str(inserted[0])
            print(f"  + נוצר תפקיד 'מנהלן' חדש בטבלת role ({admin_role_uuid}).")
        else:
            admin_role_uuid = str(role_row[0])
            if role_row[1] is not None:
                conn.execute(
                    "UPDATE role SET deleted_at = NULL, updated_at = current_timestamp WHERE uuid = ?",
                    [admin_role_uuid]
                )
                print("  + תפקיד 'מנהלן' שוחזר מסטטוס מחוק.")

        # 2. בדיקה האם כבר קיימת הרשאה למשתמש זה
        auth_row = conn.execute(
            "SELECT uuid, deleted_at FROM auth WHERE lower(username) = lower(?) AND role_uuid = ?",
            [username, admin_role_uuid]
        ).fetchone()

        if auth_row:
            auth_uuid, deleted_at = auth_row
            if deleted_at is None:
                print(f"  [V] המשתמש '{username}' כבר מוגדר כמנהלן בבסיס הנתונים ({db_path.name}).")
            else:
                conn.execute(
                    "UPDATE auth SET deleted_at = NULL, updated_at = current_timestamp WHERE uuid = ?",
                    [str(auth_uuid)]
                )
                print(f"  [V] הרשאת מנהלן של '{username}' שוחזרה בהצלחה ב-{db_path.name}.")
        else:
            conn.execute(
                "INSERT INTO auth (username, role_uuid) VALUES (?, ?)",
                [username, admin_role_uuid]
            )
            print(f"  [V] נוספה הרשאת מנהלן חדשה עבור '{username}' ב-{db_path.name}.")

        return True
    except Exception as e:
        print(f"[-] שגיאה בביצוע פעולות בבסיס הנתונים {db_path}: {e}")
        return False
    finally:
        try:
            conn.close()
        except Exception:
            pass


def main():
    parser = argparse.ArgumentParser(
        description='הוספת הרשאת מנהלן (Admin) למשתמש במערכת משאנ"ט 2.0'
    )
    parser.add_argument(
        'username',
        nargs='?',
        help='שם המשתמש (לדוגמה: s8638260 או johna)'
    )
    parser.add_argument(
        '--db',
        help='נתיב מפורש לקובץ DuckDB (אופציונלי)'
    )
    args = parser.parse_args()

    # זיהוי משתמש ברירת מחדל מ-Windows
    default_user = clean_username(os.getenv('USERNAME') or getpass.getuser() or '')

    # קליטת שם משתמש
    raw_user = args.username
    if not raw_user:
        prompt_msg = (
            f"הזן שם משתמש להוספת הרשאת מנהלן [ברירת מחדל: {default_user}]: "
            if default_user else "הזן שם משתמש להוספת הרשאת מנהלן: "
        )
        try:
            raw_user = input(prompt_msg).strip()
        except (KeyboardInterrupt, EOFError):
            print("\nהפעולה בוטלה.")
            sys.exit(0)

        if not raw_user and default_user:
            raw_user = default_user

    username = clean_username(raw_user)
    if not username:
        print("[-] שגיאה: לא הוזן שם משתמש תקין.")
        sys.exit(1)

    print("=" * 60)
    print(f"  משאנ\"ט 2.0 - הגדרת הרשאת מנהלן")
    print(f"  שם משתמש: {username}")
    print("=" * 60)

    # רשימת יעדי בסיסי נתונים לעדכון
    db_targets = []
    if args.db:
        db_targets.append(Path(args.db).resolve())
    else:
        # 1. בסיס נתונים מקומי ראשי
        main_db = PROJECT_ROOT / 'db' / 'mashanet.duckdb'
        if main_db.exists():
            db_targets.append(main_db)

        # 2. בסיס נתונים של פריסה מקומית (אם קיים)
        deploy_db = PROJECT_ROOT / 'deployment_local' / 'db' / 'mashanet.duckdb'
        if deploy_db.exists() and deploy_db != main_db:
            db_targets.append(deploy_db)

    if not db_targets:
        print("[-] לא נמצאו קובצי DuckDB לעדכון.")
        sys.exit(1)

    success_count = 0
    for target in db_targets:
        print(f"\nמעדכן בסיס נתונים: {target.relative_to(PROJECT_ROOT) if target.is_relative_to(PROJECT_ROOT) else target}")
        if grant_admin_in_duckdb(target, username):
            success_count += 1

    # אם שרת מקומי רץ, נוודא שהרשאות המשתמש מזוהות מיידית
    try:
        import urllib.request
        check_req = urllib.request.Request(
            "http://127.0.0.1:8000/api/auth/me",
            headers={'x-remote-user': username}
        )
        with urllib.request.urlopen(check_req, timeout=2) as resp:
            data = json.loads(resp.read().decode('utf-8'))
            if data.get('is_admin'):
                print(f"\n[V] אימות שרת הצליח: המשתמש '{username}' מוכר כמנהלן פעיל (is_admin=True)!")
    except Exception:
        pass

    print("\n" + "=" * 60)
    if success_count > 0:
        print(f"[V] הפעולה הושלמה בהצלחה! המשתמש '{username}' מוגדר כעת כמנהלן במערכת משאנ\"ט 2.0.")
        print(f"    ניתן לגשת למסך הניהול (כפתור 'ניהול ומנהלן' בסרגל העליון).")
    else:
        print(f"[-] לא בוצעו עדכונים. אנא ודא שהקובץ אינו נעול ושיש הרשאות כתיבה.")
    print("=" * 60)


if __name__ == '__main__':
    main()
