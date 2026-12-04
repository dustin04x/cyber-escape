-- 0008_stop_the_countdown.sql
-- Replace the retired Maintenance Gate metadata with the NEXA-OS incident.
-- The puzzle row is renamed in place so existing session progress and scores
-- remain attached to position 3. No session, attempt, or score rows are deleted.

DO $$
DECLARE
    old_count integer;
    new_count integer;
BEGIN
    SELECT COUNT(*) INTO old_count FROM cyber.puzzles WHERE slug = 'maintenance-gate';
    SELECT COUNT(*) INTO new_count FROM cyber.puzzles WHERE slug = 'stop-the-countdown';

    IF old_count = 1 AND new_count = 0 THEN
        UPDATE cyber.puzzles
        SET slug = 'stop-the-countdown', category = 'incident_response'
        WHERE slug = 'maintenance-gate';
    ELSIF old_count = 0 AND new_count = 1 THEN
        UPDATE cyber.puzzles SET category = 'incident_response'
        WHERE slug = 'stop-the-countdown';
    ELSIF old_count = 1 AND new_count = 1 THEN
        -- Both rows can only exist after a manual repair. Renaming one of
        -- them would orphan whichever row owns player progress, so refuse.
        RAISE EXCEPTION 'both third-mission slugs exist; reconcile before migration';
    END IF;
END $$;

-- Four stage-specific hints are authored for the new mission.
ALTER TABLE cyber_private.hints DROP CONSTRAINT IF EXISTS hints_tier_check;
ALTER TABLE cyber_private.hints
    ADD CONSTRAINT hints_tier_check CHECK (tier BETWEEN 1 AND 4);
DELETE FROM cyber_private.hints
WHERE puzzle_id = (SELECT id FROM cyber.puzzles WHERE slug = 'stop-the-countdown');

UPDATE cyber_private.validation_specs
SET spec_json = jsonb_build_object(
    'disarm_code', 'moxie1987',
    'disarm_sha256', '7755b74663b6eac257375d095282e9f91fe9121a1a8c185ecb3f2ae96d3c7c35',
    'attacker_ip', '203.0.113.66',
    'malware_pid', 337,
    'restart_pid', 338,
    'initial_seconds', 720,
    'hint_count', 4
)
WHERE puzzle_id = (SELECT id FROM cyber.puzzles WHERE slug = 'stop-the-countdown');

CREATE TABLE IF NOT EXISTS cyber.countdown_runs (
    session_id uuid PRIMARY KEY REFERENCES cyber.sessions(id) ON DELETE CASCADE,
    puzzle_id uuid NOT NULL REFERENCES cyber.puzzles(id) ON DELETE CASCADE,
    stage integer NOT NULL DEFAULT 1 CHECK (stage BETWEEN 1 AND 4),
    status text NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'saved', 'destroyed')),
    started_at timestamptz NOT NULL DEFAULT now(),
    deadline_at timestamptz NOT NULL,
    attacker_blocked boolean NOT NULL DEFAULT false,
    process_alive boolean NOT NULL DEFAULT true,
    cron_removed boolean NOT NULL DEFAULT false,
    restart_at timestamptz,
    penalties_seconds integer NOT NULL DEFAULT 0 CHECK (penalties_seconds >= 0),
    penalty_count integer NOT NULL DEFAULT 0 CHECK (penalty_count >= 0),
    hint_mask integer NOT NULL DEFAULT 0 CHECK (hint_mask BETWEEN 0 AND 15),
    completed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK (completed_at IS NULL OR completed_at >= started_at)
);

CREATE INDEX IF NOT EXISTS countdown_runs_deadline_idx
    ON cyber.countdown_runs (deadline_at)
    WHERE status = 'running';

CREATE TABLE IF NOT EXISTS cyber.countdown_events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id uuid NOT NULL REFERENCES cyber.sessions(id) ON DELETE CASCADE,
    command text NOT NULL,
    accepted boolean NOT NULL,
    penalty_seconds integer NOT NULL DEFAULT 0 CHECK (penalty_seconds >= 0),
    stage_after integer NOT NULL CHECK (stage_after BETWEEN 1 AND 4),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS countdown_events_session_idx
    ON cyber.countdown_events (session_id, created_at);

GRANT SELECT, INSERT, UPDATE ON cyber.countdown_runs TO cyber_api;
GRANT SELECT, INSERT ON cyber.countdown_events TO cyber_api;
