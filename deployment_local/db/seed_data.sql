-- Development seed data for Mashanet
-- Run this after init_db.py to populate sample data
-- This assumes a fresh database with roles already created by init_db.py

-- Seed sample users with admin and read_only roles (if roles exist)
INSERT INTO auth (uuid, username, role_uuid)
SELECT gen_random_uuid(), 'admin', r.uuid FROM role r WHERE r.role='admin' AND r.deleted_at IS NULL
AND EXISTS (SELECT 1 FROM role WHERE role='admin' AND deleted_at IS NULL);
