-- seeds/0001_mission_and_puzzles.sql
-- Deterministic mission and puzzle seed data.

INSERT INTO cyber.missions (slug, title, time_bonus_full_seconds, time_bonus_zero_seconds)
VALUES ('operation-blackout', 'OPERATION: BLACKOUT', 900, 3600)
ON CONFLICT (slug) DO NOTHING;

WITH mission AS (
    SELECT id FROM cyber.missions WHERE slug = 'operation-blackout'
)
INSERT INTO cyber.puzzles (mission_id, slug, position, category)
SELECT mission.id, v.slug, v.position, v.category
FROM mission
CROSS JOIN (VALUES
    ('breach-trail', 1, 'forensics'),
    ('intercepted-note', 2, 'cryptography'),
    ('stop-the-countdown', 3, 'incident_response')
) AS v(slug, position, category)
ON CONFLICT (mission_id, slug) DO NOTHING;
