use std::net::IpAddr;

pub const BREACH_TRAIL_LOG: &str = r#"Mar 14 01:12:03 bastion sshd[101]: Failed password for invalid user root from 203.0.113.9 port 51001 ssh2
Mar 14 01:12:04 bastion sshd[102]: Failed password for invalid user admin from 203.0.113.9 port 51002 ssh2
Mar 14 01:18:10 bastion sshd[103]: Accepted password for svc-berth from 10.20.2.30 port 49100 ssh2
Mar 14 01:41:07 bastion sshd[104]: Failed password for svc-berth from 185.220.101.42 port 52110 ssh2
Mar 14 01:43:12 bastion sshd[105]: Failed password for svc-berth from 185.220.101.42 port 52111 ssh2
Mar 14 01:45:09 bastion sshd[106]: Failed password for svc-berth from 185.220.101.42 port 52112 ssh2
Mar 14 01:47:33 bastion sshd[107]: Failed password for svc-berth from 185.220.101.42 port 52113 ssh2
Mar 14 01:49:11 bastion sshd[108]: Failed password for svc-berth from 185.220.101.42 port 52114 ssh2
Mar 14 01:51:42 bastion sshd[109]: Failed password for svc-berth from 185.220.101.42 port 52115 ssh2
Mar 14 01:53:08 bastion sshd[110]: Failed password for svc-berth from 185.220.101.42 port 52116 ssh2
Mar 14 01:55:27 bastion sshd[111]: Failed password for svc-berth from 185.220.101.42 port 52117 ssh2
Mar 14 01:57:44 bastion sshd[112]: Accepted password for svc-berth from 185.220.101.42 port 52118 ssh2
Mar 14 02:05:19 bastion sshd[113]: pam_unix(sshd:session): session opened for user svc-berth by (uid=0)
"#;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BreachTrailAnswer {
    pub attacker_ip: String,
    pub compromised_account: String,
    pub first_access_line: i64,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BreachTrailSubmission {
    pub attacker_ip: String,
    pub compromised_account: String,
    pub first_access_line: i64,
}

pub fn normalize_ip(input: &str) -> Option<String> {
    input.trim().parse::<IpAddr>().ok().map(|ip| ip.to_string())
}

pub fn validate_breach_trail(
    submitted: &BreachTrailSubmission,
    expected: &BreachTrailAnswer,
) -> (bool, u8) {
    let mut matched = 0u8;
    if normalize_ip(&submitted.attacker_ip) == Some(expected.attacker_ip.clone()) {
        matched += 1;
    }
    if submitted
        .compromised_account
        .trim()
        .eq_ignore_ascii_case(&expected.compromised_account)
    {
        matched += 1;
    }
    if submitted.first_access_line == expected.first_access_line {
        matched += 1;
    }
    (matched == 3, matched)
}

// ===========================================================================
// Puzzle 02 — The Intercepted Note
// ===========================================================================

/// Player-facing evidence for puzzle 02.
///
/// The recovered file has two layers, both defined here so the challenge is
/// solvable without external tooling:
///
/// 1. The file body is Base64 using the RFC 4648 standard alphabet.
/// 2. The decoded body is a keyed polyalphabetic substitution over `A`–`Z`.
///    The key repeats across letters only; case is not represented and every
///    non-letter character (spaces, digits, punctuation) is preserved exactly.
///
/// Neither the cipher name nor the key appears in this evidence.
pub const INTERCEPTED_NOTE_EVIDENCE: &str = r#"=== EVIDENCE EXHIBIT 02-A ===
Case: VML-0314
Recovered from: /home/svc-berth/.cache/.vml/cutover.enc
Owner: svc-berth (uid 998)  |  Size: 280 bytes  |  Modified: 14 Mar 01:58:44 UTC
Recovery note: the file was written during the compromised session, 17 minutes
after the attacker's first successful login. No other artefacts in the cache.
Tooling note left in the wrapper: "base64, then the usual keyed alphabet run.
Key as agreed. Punctuation untouched."

-----BEGIN RECOVERED FILE-----
UUVJTVVGVjogVE5BUFpWSyBUUFpWTCBBUCAwMzAwLiBYWVggVUZCUi1IWiBD
U08gQlogVFhaRVMgU1lFR1BPSyBLQUwgUFBVIFVCSlBVIFRVRSBYWVggWkZQVy1X
TFRYSU5KVSBNSiBUWU5JVS4gQVZNSCBLQUwgRFZSR0wgVEdZWEtWUFZLIFhWTVZN
IEJPWFpFIDAzMTIsIEFJSUUgUFBRSSBLQUwgS1lESSBJUEIuIEdUWlRUWUtIVEkg
WkwgU1BBS0JLRi4gTFpMIFdTU1dCU0YgTUogQlUgVUxWIExMRFNFVyBMWUxaVVBV
LiBMViBHTFdJSSBLVlVFS1haIFhMUk0gT0YgR1JHVVBYIFdIWUhJSy4=
-----END RECOVERED FILE-----
"#;

/// Plaintext recovered from the exhibit. Kept server-side and revealed only
/// after a confirmed answer. It redirects the player to the NEXA-OS incident
/// and to the supplementary profile exhibit that seeds the final twist.
pub const INTERCEPTED_NOTE_PLAINTEXT: &str = "PARTNER: CUTOVER MOVES TO 0300. THE NEXA-OS BOX IS STILL RUNNING THE OLD BUILD AND THE SELF-DESTRUCT IS ARMED. HOLD THE CRANE SCHEDULER QUIET UNTIL 0312, THEN WIPE THE JUMP BOX. PASSPHRASE IS LOWTIDE. HIS PROFILE IS IN THE SECOND EXHIBIT. HE NEVER ROTATES WHAT HE CANNOT FORGET.";

/// Supplementary recovered intelligence for the Puzzle 03 clue chain. It is
/// intentionally delivered in the same evidence response as exhibit 02-A:
/// players get the companion name and birth year, never the combined code.
pub const INTERCEPTED_NOTE_SUPPLEMENT: &str = r#"=== EVIDENCE EXHIBIT 02-B ===
Case: VML-0314
Recovered from: NEXA-OS operator cache // profile fragment
Subject: Z3R0
Birth year: 1987
Companion registry: MOXIE // canine // adopted 2019
Profile note: "Two things I never forget. The one waiting at home, and the
year I arrived."
Recovery note: profile cache was written by the same account that staged the
NEXA-OS self-destruct payload. The companion registry and birth year are the
only personal fields that survived the wipe.
"#;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct InterceptedNoteAnswer {
    pub cipher_aliases: Vec<String>,
    pub passphrase: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct InterceptedNoteSubmission {
    pub cipher: String,
    pub passphrase: String,
}

pub fn intercepted_note_answer() -> InterceptedNoteAnswer {
    InterceptedNoteAnswer {
        cipher_aliases: vec![
            "vigenere".to_string(),
            "vigenère".to_string(),
            "vigenere cipher".to_string(),
            "vigenère cipher".to_string(),
        ],
        passphrase: "LOWTIDE".to_string(),
    }
}

// ===========================================================================
// Puzzle 03 — Stop the Countdown
// ===========================================================================

/// Public framing for the terminal mission. The live environment is delivered
/// by `GET /v1/puzzles/stop-the-countdown/terminal`; the answer digest and the
/// expected code remain private backend state.
pub const STOP_THE_COUNTDOWN_EVIDENCE: &str = r#"=== INCIDENT DIRECTIVE 03 ===
System: NEXA-OS v1.987
Threat actor: Z3R0
Status: SELF-DESTRUCT ARMED

An obsolete NEXA-OS machine is still powered on inside the facility.
Z3R0 has planted a time-delayed payload and left a terminal connection open.

You have twelve minutes to enter the machine, identify the intrusion,
remove persistence, and recover the disarm code.

Terminal access is live. The clock is authoritative.
"#;

// ===========================================================================
// Shared answer normalisation
// ===========================================================================

/// Trim, case-fold and collapse runs of whitespace. This mirrors the answer
/// normalisation documented for the mission (without an extra dependency for
/// full Unicode NFKC normalisation).
fn normalize_text(input: &str) -> String {
    input
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .to_lowercase()
}

fn normalize_alphanumeric(input: &str) -> String {
    input
        .chars()
        .filter(|c| c.is_alphanumeric())
        .flat_map(|c| c.to_lowercase())
        .collect()
}

/// Lowercase and treat punctuation as a word separator. Hyphens and slashes
/// in an alias (`sql-injection`) therefore match the spaced form, while words
/// that were split by the player (`vig enere`) do not become the alias.
fn normalize_words(input: &str) -> String {
    input
        .chars()
        .map(|c| if c.is_alphanumeric() { c } else { ' ' })
        .collect::<String>()
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .to_lowercase()
}

/// Matches a free-text answer against an authored alias set. Comparison is
/// equality after normalisation, so prose that merely mentions the answer is
/// rejected.
fn matches_alias_set(submitted: &str, aliases: &[String]) -> bool {
    let submitted = normalize_words(submitted);
    if submitted.is_empty() {
        return false;
    }
    aliases
        .iter()
        .any(|alias| !alias.is_empty() && submitted == normalize_words(alias))
}

fn passphrase_matches(submitted: &str, expected: &str) -> bool {
    let submitted = normalize_alphanumeric(submitted);
    let expected = normalize_alphanumeric(expected);
    !expected.is_empty() && submitted == expected
}

/// True when `phrase` appears as a whole word/phrase. This stops
/// "unparameterized" or "non-parameterized" from matching "parameterized"
/// just because the letters occur inside a longer word.
fn contains_bounded_phrase(haystack: &str, phrase: &str) -> bool {
    haystack.match_indices(phrase).any(|(start, _)| {
        let before = haystack[..start].chars().next_back();
        let after = haystack[start + phrase.len()..].chars().next();
        before.is_none_or(|c| !c.is_alphanumeric()) && after.is_none_or(|c| !c.is_alphanumeric())
    })
}

/// Remediation is accepted when at least one authored concept term is present.
/// Escaping/sanitising alone therefore fails, because no concept term matches.
fn contains_concept_term(submitted: &str, terms: &[String]) -> bool {
    let haystack = normalize_text(submitted);
    if haystack.is_empty() {
        return false;
    }
    terms.iter().any(|term| {
        let term = normalize_text(term);
        !term.is_empty() && contains_bounded_phrase(&haystack, &term)
    })
}

fn normalize_line_set(mut lines: Vec<i64>) -> Vec<i64> {
    lines.sort_unstable();
    lines.dedup();
    lines
}

pub fn validate_intercepted_note(
    submitted: &InterceptedNoteSubmission,
    expected: &InterceptedNoteAnswer,
) -> (bool, u8) {
    let mut matched = 0u8;
    if matches_alias_set(&submitted.cipher, &expected.cipher_aliases) {
        matched += 1;
    }
    if passphrase_matches(&submitted.passphrase, &expected.passphrase) {
        matched += 1;
    }
    (matched == 2, matched)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn expected() -> BreachTrailAnswer {
        BreachTrailAnswer {
            attacker_ip: "185.220.101.42".to_string(),
            compromised_account: "svc-berth".to_string(),
            first_access_line: 12,
        }
    }

    #[test]
    fn correct_answer() {
        let submission = BreachTrailSubmission {
            attacker_ip: " 185.220.101.42 ".to_string(),
            compromised_account: "SVC-BERTH".to_string(),
            first_access_line: 12,
        };
        let (correct, matched) = validate_breach_trail(&submission, &expected());
        assert!(correct);
        assert_eq!(matched, 3);
    }

    #[test]
    fn incorrect_ip() {
        let submission = BreachTrailSubmission {
            attacker_ip: "203.0.113.9".to_string(),
            compromised_account: "svc-berth".to_string(),
            first_access_line: 12,
        };
        let (correct, matched) = validate_breach_trail(&submission, &expected());
        assert!(!correct);
        assert_eq!(matched, 2);
    }

    #[test]
    fn empty_and_malformed() {
        let submission = BreachTrailSubmission {
            attacker_ip: "not-an-ip".to_string(),
            compromised_account: "".to_string(),
            first_access_line: 0,
        };
        let (correct, matched) = validate_breach_trail(&submission, &expected());
        assert!(!correct);
        assert_eq!(matched, 0);
    }
}

#[cfg(test)]
mod intercepted_note_tests {
    use super::*;
    use base64::engine::general_purpose::STANDARD;
    use base64::Engine;

    /// The authoring key. It is intentionally not exposed to players; the
    /// hint chain points back to the compromised account name instead.
    const AUTHORING_KEY: &str = "BERTH";

    fn decrypt(ciphertext: &str, key: &str) -> String {
        let shifts: Vec<u8> = key
            .bytes()
            .map(|byte| byte.to_ascii_uppercase() - b'A')
            .collect();
        let mut letter_index = 0usize;
        ciphertext
            .chars()
            .map(|ch| {
                if ch.is_ascii_alphabetic() {
                    let shift = shifts[letter_index % shifts.len()];
                    letter_index += 1;
                    let base = if ch.is_ascii_uppercase() { b'A' } else { b'a' };
                    ((ch as u8 - base + 26 - shift) % 26 + base) as char
                } else {
                    ch
                }
            })
            .collect()
    }

    fn recovered_file_body() -> String {
        INTERCEPTED_NOTE_EVIDENCE
            .lines()
            .skip_while(|line| !line.starts_with("-----BEGIN"))
            .skip(1)
            .take_while(|line| !line.starts_with("-----END"))
            .collect::<Vec<_>>()
            .join("")
    }

    fn correct_submission() -> InterceptedNoteSubmission {
        InterceptedNoteSubmission {
            cipher: "Vigenère".to_string(),
            passphrase: "lowtide".to_string(),
        }
    }

    #[test]
    fn base64_payload_round_trips_to_the_authored_plaintext() {
        let body = recovered_file_body();
        let ciphertext = STANDARD.decode(body.as_bytes()).unwrap();
        let ciphertext = String::from_utf8(ciphertext).unwrap();
        let plaintext = decrypt(&ciphertext, AUTHORING_KEY);

        assert_eq!(plaintext, INTERCEPTED_NOTE_PLAINTEXT);
        assert!(plaintext.contains("NEXA-OS"));
        assert!(plaintext.contains("PASSPHRASE IS LOWTIDE."));
        assert!(plaintext.ends_with("HE NEVER ROTATES WHAT HE CANNOT FORGET."));
    }

    #[test]
    fn ciphertext_preserves_punctuation_and_uses_uppercase_letters_only() {
        let body = recovered_file_body();
        let ciphertext = String::from_utf8(STANDARD.decode(body.as_bytes()).unwrap()).unwrap();

        assert!(ciphertext
            .chars()
            .filter(|ch| ch.is_alphabetic())
            .all(|ch| ch.is_ascii_uppercase()));
        let ciphertext_structure: String = ciphertext
            .chars()
            .filter(|ch| !ch.is_alphabetic())
            .collect();
        let plaintext_structure: String = INTERCEPTED_NOTE_PLAINTEXT
            .chars()
            .filter(|ch| !ch.is_alphabetic())
            .collect();
        assert_eq!(ciphertext_structure, plaintext_structure);
    }

    #[test]
    fn evidence_does_not_leak_the_plaintext_or_cipher_name() {
        let evidence = INTERCEPTED_NOTE_EVIDENCE.to_lowercase();
        assert!(!evidence.contains("lowtide"));
        assert!(!evidence.contains("vigen"));
        assert!(!INTERCEPTED_NOTE_EVIDENCE.contains(INTERCEPTED_NOTE_PLAINTEXT));
    }

    #[test]
    fn correct_submission_accepts_case_and_spacing_variants() {
        let expected = intercepted_note_answer();
        for cipher in [
            "vigenere",
            "Vigenère",
            " vigenere cipher ",
            "VIGENERE-CIPHER",
        ] {
            let submission = InterceptedNoteSubmission {
                cipher: cipher.to_string(),
                passphrase: "Low Tide".to_string(),
            };
            let (correct, matched) = validate_intercepted_note(&submission, &expected);
            assert!(correct, "cipher variant {cipher:?} should be accepted");
            assert_eq!(matched, 2);
        }
    }

    #[test]
    fn passphrase_accepts_punctuation_and_spacing_but_not_a_different_word() {
        let expected = intercepted_note_answer();
        let submission = InterceptedNoteSubmission {
            cipher: "vigenere".to_string(),
            passphrase: "  LOW-TIDE. ".to_string(),
        };
        assert_eq!(validate_intercepted_note(&submission, &expected), (true, 2));

        let wrong = InterceptedNoteSubmission {
            cipher: "vigenere".to_string(),
            passphrase: "LOW TIDES".to_string(),
        };
        assert_eq!(validate_intercepted_note(&wrong, &expected), (false, 1));
    }

    #[test]
    fn partial_answers_report_the_matching_field_count() {
        let expected = intercepted_note_answer();
        let cipher_only = InterceptedNoteSubmission {
            cipher: "vigenere".to_string(),
            passphrase: "".to_string(),
        };
        assert_eq!(
            validate_intercepted_note(&cipher_only, &expected),
            (false, 1)
        );

        let passphrase_only = InterceptedNoteSubmission {
            cipher: "caesar".to_string(),
            passphrase: "LOWTIDE".to_string(),
        };
        assert_eq!(
            validate_intercepted_note(&passphrase_only, &expected),
            (false, 1)
        );
    }

    #[test]
    fn empty_submission_is_rejected_without_matching_anything() {
        let expected = intercepted_note_answer();
        let submission = InterceptedNoteSubmission {
            cipher: "".to_string(),
            passphrase: "".to_string(),
        };
        assert_eq!(
            validate_intercepted_note(&submission, &expected),
            (false, 0)
        );
    }

    #[test]
    fn malformed_and_oversized_submissions_are_rejected_safely() {
        let expected = intercepted_note_answer();
        let submission = InterceptedNoteSubmission {
            cipher: "\u{0}\u{feff}".to_string(),
            passphrase: "\u{0}\u{feff}".to_string(),
        };
        assert_eq!(
            validate_intercepted_note(&submission, &expected),
            (false, 0)
        );

        let huge = InterceptedNoteSubmission {
            cipher: "a".repeat(100_000),
            passphrase: "b".repeat(100_000),
        };
        assert_eq!(validate_intercepted_note(&huge, &expected), (false, 0));
    }

    #[test]
    fn near_miss_answers_are_all_rejected() {
        let expected = intercepted_note_answer();
        let near_misses = [
            ("caesar", "LOWTIDE"),
            ("substitution", "LOWTIDE"),
            ("base64", "LOWTIDE"),
            ("rot13", "LOWTIDE"),
            ("vigenere cipher text", "LOWTIDE"),
            ("not vigenere", "LOWTIDE"),
            ("vig enere", "LOWTIDE"),
            ("vigenere", "LOWTID"),
            ("vigenere", "HIGHTIDE"),
            ("vigenere", "LOW TIDE 2"),
            ("", "LOWTIDE"),
            ("vigenere", ""),
        ];
        for (cipher, passphrase) in near_misses {
            let submission = InterceptedNoteSubmission {
                cipher: cipher.to_string(),
                passphrase: passphrase.to_string(),
            };
            let (correct, _) = validate_intercepted_note(&submission, &expected);
            assert!(!correct, "near miss {cipher:?}/{passphrase:?} was accepted");
        }
    }
}
