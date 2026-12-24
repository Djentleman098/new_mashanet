"""Seed a new, isolated development database. Never run migrations on existing data."""
import os
from pathlib import Path
import tempfile

import duckdb

from src.config import DB_PATH, DEV_MODE, FILES_PATH, ROLE_PERMISSIONS, ROOT, TABLES

NAVIGATION = [
    ("דבר המפקד", None, "koad", 1),
    ("מורשת", None, "moreshet", 2),
    ("מורשת", "מורשת החיל", "moreshet", 1),
    ("מורשת", "ספר המורשת החיילי", "moreshet_book", 2),
    ("מורשת", "יזכור", "yizkor", 3),
    ("מאגר הידע", None, "torah", 3),
    ("הדרכה", None, "hatmaa", 4),
    ("מערכות", None, "maarachot", 5),
    ("סגל", None, "segal", 6),
    ("תחקירים ולמידה", None, "tachkirim", 7),
    ("ליגת המשא״ן", None, "tacharut", 8),
    ("צור קשר", None, "contact", 9),
]


def _validate(conn):
    existing = {row[0] for row in conn.execute("show tables").fetchall()}
    missing = set(TABLES) - existing
    if missing:
        raise RuntimeError(f"Local schema is missing {sorted(missing)}. No changes applied.")


def _seed(conn):
    conn.execute((ROOT / "db" / "schema.sql").read_text(encoding="utf-8-sig"))
    _validate(conn)
    conn.executemany("insert into role(role) values (?)", [(r,) for r in ROLE_PERMISSIONS])
    for username, role in [('dev-admin', 'מנהלן'), ('dev-editor', 'ענף תוב"ם')]:
        conn.execute("insert into auth(username, role_uuid) select ?, uuid from role where role=?",
                     [username, role])
    conn.executemany(
        "insert into navigation_tabs(tab_name, sub_tab_name, view_key, order_, active) "
        "values (?, ?, ?, ?, true)", NAVIGATION,
    )
    conn.execute("insert into updates(title, description, username) values (?, ?, 'dev-admin')",
                 ["סביבת פיתוח מקומית", "רשומת דוגמה לעריכה ולבדיקת שמירה."])
    conn.execute("insert into document_types(title) values ('מסמך לדוגמה')")
    conn.execute("insert into domains(title) values ('תחום לדוגמה')")
    conn.execute("insert into subjects(title, group_title) values ('נושא לדוגמה', 'פיתוח')")
    conn.execute("insert into documents(title, technical_title, document_type_uuid, username) "
                 "select 'מסמך לבדיקת עריכה', 'sec:torah|demo', uuid, 'dev-admin' from document_types")
    conn.execute("insert into document_domain(document_uuid, domain_uuid) "
                 "select d.uuid, t.uuid from documents d cross join domains t")
    conn.execute("insert into document_subject(document_uuid, subject_uuid) "
                 "select d.uuid, s.uuid from documents d cross join subjects s")


def prepare_local_database():
    if not DEV_MODE or DB_PATH != ROOT / ".local" / "dev.duckdb":
        raise RuntimeError("Local initialization is disabled on the server.")
    if DB_PATH.exists():
        with duckdb.connect(str(DB_PATH), read_only=True) as conn:
            _validate(conn)
        FILES_PATH.mkdir(exist_ok=True)
        return False
    if Path(str(DB_PATH) + ".wal").exists():
        raise RuntimeError("Review the existing local WAL before creating a database.")
    FILES_PATH.mkdir(parents=True, exist_ok=True)
    # Publish only after DuckDB has fully closed. Never overwrite an existing DB.
    with tempfile.TemporaryDirectory(dir=DB_PATH.parent) as temp:
        db = Path(temp) / "new.duckdb"
        with duckdb.connect(str(db)) as conn:
            _seed(conn)
        if os.name == "nt":
            db.rename(DB_PATH)  # Windows refuses a rename onto an existing file.
        else:
            os.link(db, DB_PATH)
    return True


if __name__ == "__main__":
    raise SystemExit("Use dev.py --init-only from the repository root.")
