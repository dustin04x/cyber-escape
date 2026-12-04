-- 0003_indexes.sql
-- Indexes for session lookup, progression, attempts, and purge jobs.

CREATE INDEX IF NOT EXISTS sessions_last_seen_at_idx
    ON cyber.sessions (last_seen_at);

CREATE INDEX IF NOT EXISTS session_puzzle_progress_session_idx
    ON cyber.session_puzzle_progress (session_id);

CREATE INDEX IF NOT EXISTS attempts_session_puzzle_submitted_idx
    ON cyber.attempts (session_id, puzzle_id, submitted_at);
