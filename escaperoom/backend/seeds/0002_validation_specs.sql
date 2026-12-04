-- seeds/0002_validation_specs.sql
-- Private validation specifications. These files are backend-only.

INSERT INTO cyber_private.validation_specs (puzzle_id, spec_json)
SELECT p.id,
       CASE p.slug
         WHEN 'breach-trail' THEN
           '{"attacker_ip":"185.220.101.42","compromised_account":"svc-berth","first_access_line":12}'::jsonb
         WHEN 'intercepted-note' THEN
           '{"cipher_aliases":["vigenere","vigenère","vigenere cipher","vigenère cipher"],"passphrase":"LOWTIDE"}'::jsonb
         WHEN 'stop-the-countdown' THEN
           '{"disarm_code":"moxie1987","disarm_sha256":"7755b74663b6eac257375d095282e9f91fe9121a1a8c185ecb3f2ae96d3c7c35","attacker_ip":"203.0.113.66","malware_pid":337,"restart_pid":338,"initial_seconds":720,"hint_count":4}'::jsonb
       END
FROM cyber.puzzles p
WHERE p.slug IN ('breach-trail', 'intercepted-note', 'stop-the-countdown')
ON CONFLICT (puzzle_id) DO NOTHING;
