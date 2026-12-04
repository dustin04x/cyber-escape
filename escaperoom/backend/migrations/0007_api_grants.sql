-- 0007_api_grants.sql
-- The runtime role owns no tables and must not delete game history. These are
-- the only privileges the Axum repository needs; RLS policies from 0004 still
-- apply. Private specs/hints remain accessible only through the SECURITY
-- DEFINER functions granted in 0005.

GRANT SELECT ON cyber.missions TO cyber_api;
GRANT SELECT ON cyber.puzzles TO cyber_api;
GRANT SELECT, INSERT, UPDATE ON cyber.sessions TO cyber_api;
GRANT SELECT, INSERT, UPDATE ON cyber.session_puzzle_progress TO cyber_api;
GRANT SELECT, INSERT ON cyber.attempts TO cyber_api;
GRANT SELECT, INSERT ON cyber.scores TO cyber_api;
