FROM python:3.11-slim

# Set working directory
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements first for better caching
COPY backend/requirements.txt .

# Install Python dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY backend/src/ ./src/
COPY backend/main.py .
COPY backend/init_db.py .
COPY backend/entrypoint.sh /entrypoint.sh

# Copy schema.sql
COPY db/schema.sql /app/db/schema.sql

# Copy seed_data.sql
COPY db/seed_data.sql /app/db/seed_data.sql

# Create data directory for database and files
RUN mkdir -p /app/data/files

RUN chmod +x /entrypoint.sh

# Set environment variables
ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1
ENV DB_PATH=/app/data/mashanet.duckdb
ENV FILES_PATH=/app/data/files

# Expose port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:8000/ || exit 1

# Use entrypoint script
ENTRYPOINT ["/entrypoint.sh"]
