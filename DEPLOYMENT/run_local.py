# -*- coding: utf-8 -*-
"""
Local Deployment Runner for Mashanet.
Runs the FastAPI backend and serves the React frontend from DEPLOYMENT/frontend/dist.
Does NOT modify any backend files.
"""

import os
import sys
from pathlib import Path

# Set paths relative to this file
ROOT = Path(__file__).resolve().parent
BACKEND_DIR = ROOT / "backend"
sys.path.insert(0, str(BACKEND_DIR))

# Ensure dummy dev.py exists so src.config passes its validation
dev_file = ROOT / "dev.py"
if not dev_file.exists():
    dev_file.write_text("# dev placeholder\n", encoding="utf-8")

# Set environment variables for local development
os.environ["MASHANET_MODE"] = "development"
os.environ["DEV_USERNAME"] = "dev-admin"

# Import backend modules
import src.config
import src.db.database

# Point DB_PATH and FILES_PATH directly to DEPLOYMENT/db
REAL_DB = (ROOT / "db" / "mashanet.duckdb").resolve()
REAL_FILES = (ROOT / "db" / "files").resolve()

src.config.DB_PATH = REAL_DB
src.config.FILES_PATH = REAL_FILES
src.db.database.DB_PATH = REAL_DB

# Ensure dev-admin user exists in auth table with role 'מנהלן' and required columns exist
try:
    with src.db.database.get_db_connection() as conn:
        conn.execute('ALTER TABLE "commander_message" ADD COLUMN IF NOT EXISTS image_path VARCHAR;')
        admin_role = conn.execute("SELECT uuid FROM role WHERE role = 'מנהלן'").fetchone()
        if admin_role:
            existing = conn.execute(
                "SELECT 1 FROM auth WHERE username = 'dev-admin' AND deleted_at IS NULL"
            ).fetchone()
            if not existing:
                conn.execute(
                    "INSERT INTO auth(username, role_uuid) VALUES ('dev-admin', ?)",
                    [admin_role[0]],
                )
except Exception as e:
    print(f"Notice: local runner db check: {e}")

# Allow both 127.0.0.1 and localhost in development middleware
import main
main._local_hosts.update({"localhost:8000", "localhost:3000"})
main._local_origins.update({"http://localhost:8000", "http://localhost:3000"})

import uvicorn

if __name__ == "__main__":
    print("=" * 60)
    print("  Mashanet Local Server Running")
    print("  URL:       http://127.0.0.1:8000")
    print("  User:      dev-admin (Full Administrator)")
    print(f"  Database:  {REAL_DB}")
    print(f"  Files:     {REAL_FILES}")
    print("=" * 60)
    uvicorn.run(main.app, host="127.0.0.1", port=8000, log_level="info")
