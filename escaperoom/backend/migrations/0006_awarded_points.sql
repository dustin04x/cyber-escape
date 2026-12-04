-- 0006_awarded_points.sql
-- Track whether a puzzle score has already been awarded for a session.

ALTER TABLE cyber.session_puzzle_progress
    ADD COLUMN IF NOT EXISTS awarded_points integer NOT NULL DEFAULT 0 CHECK (awarded_points >= 0);
