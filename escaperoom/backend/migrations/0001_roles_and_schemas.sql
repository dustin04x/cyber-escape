-- 0001_roles_and_schemas.sql
-- Roles, schemas, and baseline grants for Cyber Escape Challenge.

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'cyber_api') THEN
        -- Development default only. Change this password before any shared or production use.
        CREATE ROLE cyber_api LOGIN PASSWORD 'change-me-dev-only';
    END IF;
END
$$;

CREATE SCHEMA IF NOT EXISTS cyber;
CREATE SCHEMA IF NOT EXISTS cyber_private;

GRANT USAGE ON SCHEMA cyber TO cyber_api;
GRANT USAGE ON SCHEMA cyber_private TO cyber_api;
