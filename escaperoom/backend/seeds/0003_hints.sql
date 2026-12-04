-- seeds/0003_hints.sql
-- Authored hints. Puzzle 03 uses one hint per investigation stage.
-- These are backend-only; the terminal command endpoint reveals them after
-- server-side stage and penalty validation.

INSERT INTO cyber_private.hints (puzzle_id, tier, text)
SELECT p.id, v.tier, v.text
FROM cyber.puzzles p
JOIN (VALUES
    ('breach-trail', 1, 'Read the failed logins. Which external address kept trying the same account?'),
    ('breach-trail', 2, 'The successful login after the failures came from the same external address.'),
    ('breach-trail', 3, 'Set the attacker IP and the compromised account together. The first accepted login line is 12.'),
    ('intercepted-note', 1, 'The wrapper says the file was encoded, then transformed with a keyed alphabet run.'),
    ('intercepted-note', 2, 'The key is the compromised service account name, without punctuation: BERTH.'),
    ('intercepted-note', 3, 'Decode Base64, then reverse the Vigenere shift. The directive ends with the passphrase.'),
    ('stop-the-countdown', 1, 'Someone knocked on the door many, many times before it opened. Read the logs.'),
    ('stop-the-countdown', 2, 'One of these programs doesn''t belong on a Linux machine. Look at when it started.'),
    ('stop-the-countdown', 3, 'Something restarts it every minute. Linux has a schedule for that.'),
    ('stop-the-countdown', 4, 'The answer is in this room. Think about what the hacker loves.')
) AS v(slug, tier, text) ON v.slug = p.slug
ON CONFLICT (puzzle_id, tier) DO NOTHING;
