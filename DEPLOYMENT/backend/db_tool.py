#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
משא"נט — כלי תקשורת ושאילתות ישירות מול מסד הנתונים (DuckDB)
Mashanet Database Interactive CLI & Management Tool

כלי זה מאפשר הרצת שאילתות SELECT, פקודות INSERT / UPDATE / DELETE / ALTER / CREATE
ישירות מול קובץ ה-DuckDB של המערכת, בסביבת הפיתוח ובסביבת ה-Deployment.

שימוש:
1. הפעלה אינטראקטיבית (REPL):
   python db_tool.py
   python db_tool.py --db-path "C:/path/to/mashanet.duckdb"

2. הרצת שאילתה חד-פעמית משורת הפקודה:
   python db_tool.py -q "SELECT * FROM units LIMIT 10;"
   python db_tool.py --exec "UPDATE units SET unit_code = '101' WHERE unit = 'גולני';"

3. הרצת קובץ סקריפט SQL שלם:
   python db_tool.py -f path/to/migrations.sql
"""

import sys
import time
import argparse
from pathlib import Path

if __name__ == "__main__":
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8")

# נסה לטעון duckdb
try:
    import duckdb
except ImportError:
    print("שגיאה: ספריית duckdb אינה מותקנת בסביבת הפייתון הנוכחית.")
    print("נא להפעיל באמצעות ה-Virtual Environment של המערכת:")
    print("  backend\\venv\\Scripts\\python.exe db_tool.py")
    sys.exit(1)


def find_default_db_path():
    """Never guess a server DB from the working directory."""
    root = Path(__file__).resolve().parent.parent
    if (root / "runtime.py").is_file() or not (root / "dev.py").is_file():
        raise SystemExit("Specify the existing server database explicitly with -d.")
    return root / ".local" / "dev.duckdb"


def format_table(headers, rows):
    """עיצוב תוצאות בטבלת טקסט קריאה ומסודרת."""
    if not headers:
        return "(אין עמודות להצגה)"
    if not rows:
        return "(0 שורות הוחזרו)"

    # המרת כל הערכים למחרוזות
    str_rows = [[str(val if val is not None else "NULL") for val in row] for row in rows]

    # חישוב רוחב עמודות מקסימלי
    col_widths = [len(str(h)) for h in headers]
    for row in str_rows:
        for idx, cell in enumerate(row):
            col_widths[idx] = max(col_widths[idx], len(cell))

    # הגבלת רוחב עמודה מקסימלי ל-60 תווים למניעת שבירות מכוערות
    col_widths = [min(w, 60) for w in col_widths]

    # בניית שורת כותרת ומפריד
    header_line = " | ".join(h.ljust(col_widths[i]) for i, h in enumerate(headers))
    separator = "-+-".join("-" * col_widths[i] for i in range(len(headers)))

    lines = [header_line, separator]
    for row in str_rows:
        line = " | ".join(cell.ljust(col_widths[i])[:col_widths[i]] for i, cell in enumerate(row))
        lines.append(line)

    return "\n".join(lines)


def execute_query(sql_query, db_path=None, read_only=False, max_retries=15, retry_delay=0.2):
    """
    הרצת שאילתת SQL מול מסד הנתונים עם מנגנון ניסיונות חוזרים (Retry)
    במידה והקובץ תפוס רגעית על ידי שאילתה אחרת של השרת.
    מחזירה: (headers, rows, rows_affected)
    """
    path = Path(db_path) if db_path else find_default_db_path()
    if not path.is_file():
        raise FileNotFoundError(f"Existing DuckDB file required: {path}")

    conn = None
    for attempt in range(max_retries):
        try:
            conn = duckdb.connect(str(path), read_only=read_only)
            break
        except Exception as e:
            err_str = str(e).lower()
            if attempt < max_retries - 1 and (
                "lock" in err_str
                or "used by another process" in err_str
                or "conflict" in err_str
                or "io error" in err_str
            ):
                time.sleep(retry_delay)
                continue
            raise RuntimeError(
                f"קובץ מסד הנתונים ({path.name}) נעול על ידי תהליך אחר לאחר {max_retries} ניסיונות: {e}"
            ) from e

    try:
        cursor = conn.execute(sql_query)
        description = cursor.description
        if description:
            headers = [d[0] for d in description]
            rows = cursor.fetchall()
            return headers, rows, len(rows)
        else:
            return None, None, 0
    finally:
        if conn:
            conn.close()


def interactive_repl(db_path=None):
    """מסך REPL אינטראקטיבי להקלדת פקודות ושאילתות SQL בזמן אמת."""
    path = Path(db_path) if db_path else find_default_db_path()
    print("=" * 70)
    print('משא"נט — כלי תקשורת וניהול ישיר מול מסד הנתונים (DuckDB CLI)')
    print(f"קובץ מסד נתונים מחובר: {path}")
    print("פקודות מיוחדות: .tables | .schema [טבלה] | .help | exit / quit")
    print("לסיום שאילתה הקלד נקודה-פסיק ';' בסוף השורה או לחץ אנטר פעמיים.")
    print("=" * 70)

    buffer = []
    while True:
        try:
            prompt = "mashanet-db> " if not buffer else "          ...> "
            line = input(prompt)
        except (EOFError, KeyboardInterrupt):
            print("\nלהתראות.")
            break

        stripped = line.strip()

        # פקודות יציאה
        if stripped.lower() in ("exit", "quit", "q", ".exit", ".quit"):
            print("להתראות.")
            break

        if not buffer and stripped == ".help":
            print("\nעזרה:")
            print("  .tables             — הצגת רשימת כל הטבלאות במסד הנתונים")
            print("  .schema [טבלה]      — הצגת מבנה העמודות והטיפוסים של טבלה מסוימת")
            print("  .count              — הצגת כמות רשומות בכל הטבלאות")
            print("  exit / quit         — יציאה מהכלי\n")
            continue

        if not buffer and stripped == ".tables":
            try:
                h, rows, _ = execute_query(
                    "SELECT table_name FROM information_schema.tables WHERE table_schema='main' ORDER BY table_name;",
                    path,
                )
                print("\nטבלאות במסד הנתונים:")
                for r in rows:
                    print(f"  - {r[0]}")
                print()
            except Exception as e:
                print(f"שגיאה בהצגת טבלאות: {e}")
            continue

        if not buffer and stripped.startswith(".schema"):
            parts = stripped.split(maxsplit=1)
            if len(parts) > 1:
                tbl = parts[1].strip('"\';')
                try:
                    h, rows, _ = execute_query(f'DESCRIBE "{tbl}";', path)
                    print(f"\nמבנה טבלה '{tbl}':")
                    print(format_table(h, rows))
                    print()
                except Exception as e:
                    print(f"שגיאה בהצגת סכמה עבור {tbl}: {e}")
            else:
                print("נא לציין שם טבלה: .schema <table_name>")
            continue

        if not buffer and stripped == ".count":
            try:
                h, tables, _ = execute_query(
                    "SELECT table_name FROM information_schema.tables WHERE table_schema='main' ORDER BY table_name;",
                    path,
                )
                print("\nכמות רשומות לפי טבלה:")
                for t in tables:
                    tbl = t[0]
                    try:
                        _, count_rows, _ = execute_query(
                            f'SELECT count(*) FROM "{tbl}" WHERE deleted_at IS NULL;', path
                        )
                        cnt = count_rows[0][0]
                    except Exception:
                        try:
                            _, count_rows, _ = execute_query(f'SELECT count(*) FROM "{tbl}";', path)
                            cnt = count_rows[0][0]
                        except Exception:
                            cnt = "שגיאה"
                    print(f"  {tbl.ljust(26)}: {cnt}")
                print()
            except Exception as e:
                print(f"שגיאה: {e}")
            continue

        if not stripped and not buffer:
            continue

        buffer.append(line)
        full_sql = "\n".join(buffer).strip()

        # אם השורה מסתיימת בנקודה-פסיק או שהוזן אנטר כפול על buffer מלא
        if full_sql.endswith(";") or (not stripped and buffer):
            if full_sql.endswith(";"):
                full_sql = full_sql[:-1].strip()

            buffer = []
            if not full_sql:
                continue

            try:
                headers, rows, count = execute_query(full_sql, path)
                if headers is not None:
                    print("\n" + format_table(headers, rows))
                    print(f"({count} שורות הוחזרו)\n")
                else:
                    print("הפקודה בוצעה בהצלחה (ללא תוצאות להצגה).\n")
            except Exception as err:
                print(f"\nשגיאת SQL: {err}\n")


def main():
    parser = argparse.ArgumentParser(
        description='משא"נט — כלי פייתון לניהול ותקשורת מול מסד הנתונים DuckDB'
    )
    parser.add_argument(
        "-d",
        "--db-path",
        type=str,
        default=None,
        help="נתיב לקובץ מסד הנתונים mashanet.duckdb (ברירת מחדל: מסד הפיתוח המקומי בלבד)",
    )
    parser.add_argument(
        "-q",
        "--query",
        type=str,
        default=None,
        help='שאילתת SELECT להרצה מהירה והצגת תוצאות (למשל: -q "SELECT * FROM units LIMIT 5")',
    )
    parser.add_argument(
        "-e",
        "--exec",
        type=str,
        default=None,
        help='פקודת DDL/DML להרצה (INSERT, UPDATE, DELETE, ALTER)',
    )
    parser.add_argument(
        "-f",
        "--file",
        type=str,
        default=None,
        help="נתיב לקובץ SQL (.sql) להרצה מלאה מול מסד הנתונים",
    )

    args = parser.parse_args()

    db_path = Path(args.db_path).resolve() if args.db_path else find_default_db_path()
    if not db_path.is_file():
        parser.error(f"Existing DuckDB file required: {db_path}")

    if args.query or args.exec:
        sql = args.query or args.exec
        try:
            headers, rows, count = execute_query(sql, db_path)
            if headers is not None:
                print(format_table(headers, rows))
                print(f"\n({count} שורות הוחזרו)")
            else:
                print("הפקודה בוצעה בהצלחה.")
        except Exception as e:
            print(f"שגיאה בהרצת השאילתה: {e}")
            sys.exit(1)
        return

    if args.file:
        sql_file = Path(args.file)
        if not sql_file.is_file():
            print(f"שגיאה: קובץ SQL לא נמצא: {sql_file}")
            sys.exit(1)
        content = sql_file.read_text(encoding="utf-8")
        try:
            headers, rows, count = execute_query(content, db_path)
            print(f"הקובץ {sql_file.name} הופעל בהצלחה.")
            if headers is not None:
                print(format_table(headers, rows))
        except Exception as e:
            print(f"שגיאה בהרצת קובץ SQL: {e}")
            sys.exit(1)
        return

    # ברירת מחדל: הרצת REPL אינטראקטיבי
    interactive_repl(db_path)


if __name__ == "__main__":
    main()
