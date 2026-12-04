-- 0002_tables.sql
-- Core relational schema for OPERATION: BLACKOUT.

CREATE TABLE IF NOT EXISTS cyber.missions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug text NOT NULL UNIQUE,
    title text NOT NULL,
    time_bonus_full_seconds integer NOT NULL CHECK (time_bonus_full_seconds > 0),
    time_bonus_zero_seconds integer NOT NULL CHECK (time_bonus_zero_seconds > time_bonus_full_seconds),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cyber.puzzles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    mission_id uuid NOT NULL REFERENCES cyber.missions(id) ON DELETE CASCADE,
    slug text NOT NULL,
    position integer NOT NULL CHECK (position BETWEEN 1 AND 3),
    category text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (mission_id, position),
    UNIQUE (mission_id, slug)
);

CREATE TABLE IF NOT EXISTS cyber.sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    mission_id uuid NOT NULL REFERENCES cyber.missions(id),
    status text NOT NULL CHECK (status IN ('active', 'completed', 'abandoned', 'expired')),
    started_at timestamptz NOT NULL DEFAULT now(),
    last_seen_at timestamptz NOT NULL DEFAULT now(),
    completed_at timestamptz,
    token_hash bytea NOT NULL UNIQUE,
    ip_hash bytea,
    CHECK (completed_at IS NULL OR completed_at >= started_at)
);

CREATE TABLE IF NOT EXISTS cyber.session_puzzle_progress (
    session_id uuid NOT NULL REFERENCES cyber.sessions(id) ON DELETE CASCADE,
    puzzle_id uuid NOT NULL REFERENCES cyber.puzzles(id) ON DELETE CASCADE,
    state text NOT NULL CHECK (state IN ('locked', 'active', 'solved')),
    wrong_attempts integer NOT NULL DEFAULT 0 CHECK (wrong_attempts >= 0),
    revealed_hint_mask integer NOT NULL DEFAULT 0 CHECK (revealed_hint_mask BETWEEN 0 AND 7),
    solved_at timestamptz,
    PRIMARY KEY (session_id, puzzle_id),
    CHECK ((state = 'solved') = (solved_at IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS cyber.attempts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id uuid NOT NULL REFERENCES cyber.sessions(id) ON DELETE CASCADE,
    puzzle_id uuid NOT NULL REFERENCES cyber.puzzles(id) ON DELETE CASCADE,
    submitted_at timestamptz NOT NULL DEFAULT now(),
    correct boolean NOT NULL,
    matched_count integer NOT NULL CHECK (matched_count >= 0)
);

CREATE TABLE IF NOT EXISTS cyber.scores (
    session_id uuid PRIMARY KEY REFERENCES cyber.sessions(id) ON DELETE CASCADE,
    total integer NOT NULL CHECK (total >= 0),
    rating text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cyber_private.validation_specs (
    puzzle_id uuid PRIMARY KEY REFERENCES cyber.puzzles(id) ON DELETE CASCADE,
    spec_json jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS cyber_private.hints (
    puzzle_id uuid NOT NULL REFERENCES cyber.puzzles(id) ON DELETE CASCADE,
    tier integer NOT NULL CHECK (tier BETWEEN 1 AND 3),
    text text NOT NULL,
    PRIMARY KEY (puzzle_id, tier)
);
