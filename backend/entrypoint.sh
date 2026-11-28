#!/bin/sh
set -e

echo "Initializing database..."

# Clean up any existing database for a fresh start
rm -f "$DB_PATH" 2>/dev/null || true
mkdir -p "$(dirname "$DB_PATH")"

python init_db.py --admin "${DEV_USERNAME:-localadmin}" --seed

echo "Starting FastAPI server..."
exec uvicorn main:app --host 0.0.0.0 --port 8000
