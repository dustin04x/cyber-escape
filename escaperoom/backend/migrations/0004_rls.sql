-- 0004_rls.sql
-- Row Level Security. The backend connects as cyber_api; browser clients never connect directly.

ALTER TABLE cyber.missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE cyber.puzzles ENABLE ROW LEVEL SECURITY;
ALTER TABLE cyber.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE cyber.session_puzzle_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE cyber.attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE cyber.scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE cyber_private.validation_specs ENABLE ROW LEVEL SECURITY;
ALTER TABLE cyber_private.hints ENABLE ROW LEVEL SECURITY;

-- Backend-only access. No anon/authenticated policies are created.
CREATE POLICY cyber_api_missions_all
    ON cyber.missions
    FOR ALL
    TO cyber_api
    USING (true)
    WITH CHECK (true);

CREATE POLICY cyber_api_puzzles_all
    ON cyber.puzzles
    FOR ALL
    TO cyber_api
    USING (true)
    WITH CHECK (true);

CREATE POLICY cyber_api_sessions_all
    ON cyber.sessions
    FOR ALL
    TO cyber_api
    USING (true)
    WITH CHECK (true);

CREATE POLICY cyber_api_progress_all
    ON cyber.session_puzzle_progress
    FOR ALL
    TO cyber_api
    USING (true)
    WITH CHECK (true);

CREATE POLICY cyber_api_attempts_all
    ON cyber.attempts
    FOR ALL
    TO cyber_api
    USING (true)
    WITH CHECK (true);

CREATE POLICY cyber_api_scores_all
    ON cyber.scores
    FOR ALL
    TO cyber_api
    USING (true)
    WITH CHECK (true);

-- cyber_private tables have no direct table policies for cyber_api.
-- Access is provided only through SECURITY DEFINER functions.
REVOKE ALL ON cyber_private.validation_specs FROM cyber_api;
REVOKE ALL ON cyber_private.hints FROM cyber_api;
GRANT USAGE ON SCHEMA cyber_private TO cyber_api;
