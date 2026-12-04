use chrono::{DateTime, Duration, Utc};

pub const DISARM_CODE: &str = "moxie1987";
pub const DISARM_SHA256: &str = "7755b74663b6eac257375d095282e9f91fe9121a1a8c185ecb3f2ae96d3c7c35";
pub const INITIAL_SECONDS: i64 = 12 * 60;
pub const ATTACKER_IP: &str = "203.0.113.66";
pub const MALWARE_PID: i32 = 337;
pub const RESTART_PID: i32 = 338;
pub const PENALTY_WRONG_IP: i32 = 30;
pub const PENALTY_WRONG_PROCESS: i32 = 60;
pub const PENALTY_WRONG_DISARM: i32 = 30;
pub const PENALTY_HINT: i32 = 30;

pub const AUTH_LOG: &str = r#"02:55:12  SUCCESS  login  sarra   from 192.168.1.14
03:02:40  FAILED   login  karim   from 192.168.1.21
03:02:51  SUCCESS  login  karim   from 192.168.1.21
03:10:01  FAILED   login  admin   from 203.0.113.66
03:10:02  FAILED   login  admin   from 203.0.113.66
03:10:02  FAILED   login  admin   from 203.0.113.66
03:10:03  FAILED   login  admin   from 203.0.113.66
03:10:03  FAILED   login  admin   from 203.0.113.66
03:10:04  FAILED   login  admin   from 203.0.113.66
03:10:04  FAILED   login  admin   from 203.0.113.66
03:10:05  FAILED   login  admin   from 203.0.113.66
03:13:58  SUCCESS  login  admin   from 203.0.113.66"#;

pub const PROCESSES: &str = r#"PID   USER    STARTED   NAME
101   root    08:00     system_clock
205   root    08:00     network
337   admin   03:14     windows_update
412   sarra   09:30     music_player"#;

pub const CRON: &str = "* * * * * /tmp/.hidden/windows_update";
pub const CONFIG: &str = "owner: z3r0\ndisarm_hash: 7755b74663b6eac257375d095282e9f91fe9121a1a8c185ecb3f2ae96d3c7c35\nnote: my dog's name + the year I was born.\nI'll never forget it.";

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct RunState {
    pub stage: i32,
    pub status: String,
    pub started_at: DateTime<Utc>,
    pub deadline_at: DateTime<Utc>,
    pub attacker_blocked: bool,
    pub process_alive: bool,
    pub cron_removed: bool,
    pub restart_at: Option<DateTime<Utc>>,
    pub penalties_seconds: i32,
    pub penalty_count: i32,
    pub hint_mask: i32,
}

impl RunState {
    pub fn new(now: DateTime<Utc>) -> Self {
        Self {
            stage: 1,
            status: "running".to_string(),
            started_at: now,
            deadline_at: now + Duration::seconds(INITIAL_SECONDS),
            attacker_blocked: false,
            process_alive: true,
            cron_removed: false,
            restart_at: None,
            penalties_seconds: 0,
            penalty_count: 0,
            hint_mask: 0,
        }
    }

    pub fn remaining_seconds(&self, now: DateTime<Utc>) -> i64 {
        if self.status == "saved" {
            return (self.deadline_at - now).num_seconds().max(0);
        }
        (self.deadline_at - now).num_seconds().max(0)
    }

    pub fn apply_penalty(&mut self, seconds: i32) {
        self.penalties_seconds += seconds;
        self.penalty_count += 1;
        self.deadline_at -= Duration::seconds(i64::from(seconds));
    }

    pub fn current_hint(&self) -> (i32, &'static str) {
        match self.stage {
            1 => (
                1,
                "Someone knocked on the door many, many times before it opened. Read the logs.",
            ),
            2 => (
                2,
                "One of these programs doesn't belong on a Linux machine. Look at when it started.",
            ),
            3 => (
                3,
                "Something restarts it every minute. Linux has a schedule for that.",
            ),
            _ => (
                4,
                "The answer is in this room. Think about what the hacker loves.",
            ),
        }
    }
}

#[derive(Clone, Debug, Default)]
pub struct Step {
    pub accepted: bool,
    pub output: Vec<String>,
    pub z3r0: Option<String>,
    pub lesson: Option<String>,
    pub penalty_seconds: i32,
    pub solved: bool,
    pub destroyed: bool,
    pub clear: bool,
}

fn lines(text: &str) -> Vec<String> {
    text.lines().map(ToString::to_string).collect()
}

fn accepted(output: impl IntoIterator<Item = String>) -> Step {
    Step {
        accepted: true,
        output: output.into_iter().collect(),
        ..Step::default()
    }
}

fn lesson(step: &mut Step, text: &str) {
    step.lesson = Some(text.to_string());
}

fn penalty(state: &mut RunState, step: &mut Step, seconds: i32) {
    state.apply_penalty(seconds);
    step.penalty_seconds += seconds;
}

/// Reconcile time-based transitions. Called before every state read or command.
pub fn reconcile(state: &mut RunState, now: DateTime<Utc>) {
    if state.status != "running" {
        return;
    }
    if now >= state.deadline_at {
        state.status = "destroyed".to_string();
        return;
    }
    if state.stage == 3 && !state.process_alive {
        if let Some(restart_at) = state.restart_at {
            if now >= restart_at {
                state.process_alive = true;
                state.restart_at = None;
            }
        }
    }
}

pub fn incident_report(state: &RunState, now: DateTime<Utc>) -> Vec<String> {
    if state.status != "saved" {
        return Vec::new();
    }
    let elapsed = (now - state.started_at).num_seconds().max(0);
    vec![
        "============ INCIDENT REPORT ============".to_string(),
        format!("Team time:       {:02}:{:02}", elapsed / 60, elapsed % 60),
        format!(
            "Penalties:       {} actions / {}s",
            state.penalty_count, state.penalties_seconds
        ),
        String::new(),
        "Entry point:     Brute force on admin account".to_string(),
        format!("Attacker IP:     {ATTACKER_IP}"),
        String::new(),
        "Malware:         windows_update".to_string(),
        "Persistence:     Scheduled task (cron)".to_string(),
        "Final lock:      Weak code built from personal information".to_string(),
        String::new(),
        "How to prevent this:".to_string(),
        "- Use long, unique passwords.".to_string(),
        "- Lock accounts after repeated failed logins.".to_string(),
        "- Inspect running processes and scheduled tasks.".to_string(),
        "- Never build passwords from personal details.".to_string(),
        String::new(),
        "=========================================".to_string(),
    ]
}

pub fn timeout_step(state: &RunState) -> Step {
    Step {
        accepted: false,
        output: vec![
            "SIGNAL LOST.".to_string(),
            "SELF-DESTRUCT COMPLETE. ALL DATA ERASED.".to_string(),
        ],
        z3r0: Some("Too slow. I almost miss the challenge.".to_string()),
        destroyed: state.status == "destroyed",
        ..Step::default()
    }
}

pub fn execute(state: &mut RunState, raw: &str, now: DateTime<Utc>) -> Step {
    reconcile(state, now);
    if state.status == "destroyed" {
        return timeout_step(state);
    }
    if state.status == "saved" {
        return Step {
            accepted: false,
            output: vec!["SYSTEM SAVED. Terminal is read-only.".to_string()],
            ..Step::default()
        };
    }

    let command = raw.split_whitespace().collect::<Vec<_>>().join(" ");
    let lower = command.to_ascii_lowercase();
    if command.is_empty() {
        return Step::default();
    }
    if command.len() > 200 {
        return Step {
            output: vec!["command rejected: too long".to_string()],
            ..Step::default()
        };
    }

    match lower.as_str() {
        "help" => accepted(
            [
                "Available commands:",
                "  ls                 list visible files",
                "  ls -a              include hidden files",
                "  cat <file>         read an evidence file",
                "  ps                 list processes",
                "  block <ip>         cut off a network source",
                "  kill <pid>         terminate a process",
                "  crontab -l         list scheduled tasks",
                "  crontab -r         remove scheduled tasks",
                "  disarm <code>      submit the disarm code",
                "  hint               request the current stage hint",
                "  clear              clear the screen",
                "",
                "Start with the authentication log: cat logs/auth.log",
            ]
            .iter()
            .map(ToString::to_string),
        ),
        "clear" => Step {
            accepted: true,
            clear: true,
            ..Step::default()
        },
        "ls" => accepted(["logs/", "README", "bin/"].iter().map(ToString::to_string)),
        "ls /tmp" => accepted(Vec::<String>::new()),
        "ls -a /tmp" => accepted([".", "..", ".hidden/"].iter().map(ToString::to_string)),
        "ls -a /tmp/.hidden" => {
            if state.stage < 4 {
                accepted(vec![
                    "ls: cannot open '/tmp/.hidden': Permission denied".to_string()
                ])
            } else {
                accepted(["windows_update", "config"].iter().map(ToString::to_string))
            }
        }
        "cat logs/auth.log" => accepted(lines(AUTH_LOG)),
        "cat /tmp/.hidden/config" => {
            if state.stage < 4 {
                accepted(vec!["cat: permission denied".to_string()])
            } else {
                accepted(lines(CONFIG))
            }
        }
        "cat readme" => accepted(
            [
                "NEXA-OS v1.987 // incident shell",
                "Do not trust process names. Do not trust a single kill.",
                "The operator left a personal note in /tmp/.hidden/config.",
            ]
            .iter()
            .map(ToString::to_string),
        ),
        "ps" => {
            let mut out = lines(PROCESSES);
            if state.stage >= 3 && state.process_alive {
                out.retain(|line| !line.starts_with("337 "));
                out.push("338   admin   03:16     windows_update".to_string());
            }
            accepted(out)
        }
        "crontab -l" => {
            if state.stage < 3 || state.cron_removed {
                accepted(vec!["no crontab for admin".to_string()])
            } else {
                accepted(vec![CRON.to_string()])
            }
        }
        "crontab -r" => {
            if state.stage < 3 {
                return Step {
                    output: vec!["no crontab for admin".to_string()],
                    ..Step::default()
                };
            }
            if state.cron_removed {
                return Step {
                    accepted: true,
                    output: vec!["crontab: no scheduled tasks to remove".to_string()],
                    ..Step::default()
                };
            }
            state.cron_removed = true;
            let mut step = accepted(vec!["crontab removed.".to_string()]);
            lesson(
                &mut step,
                "Persistence = the attacker makes sure his malware survives being killed or a reboot. Always check scheduled tasks.",
            );
            if !state.process_alive {
                step.z3r0 = Some("You found the schedule. Now finish the job.".to_string());
            }
            step
        }
        "sudo" => Step {
            accepted: false,
            output: vec!["Nice try.".to_string()],
            ..Step::default()
        },
        "whoami" => Step {
            accepted: true,
            output: vec!["You're not Z3R0.".to_string()],
            ..Step::default()
        },
        "rm -rf /" => Step {
            accepted: false,
            output: vec![
                "PURGING / ...".to_string(),
                "PURGING /home ...".to_string(),
                "PURGING /etc ...".to_string(),
                "Just kidding.".to_string(),
            ],
            ..Step::default()
        },
        "hint" => {
            let (tier, text) = state.current_hint();
            let bit = 1i32 << (tier - 1);
            if state.hint_mask & bit != 0 {
                return Step {
                    accepted: true,
                    output: vec![format!("HINT {}: {text}", tier)],
                    ..Step::default()
                };
            }
            state.hint_mask |= bit;
            let mut step = accepted(vec![format!("HINT {}: {text}", tier)]);
            penalty(state, &mut step, PENALTY_HINT);
            step.output
                .push(format!("[-{}s] hint cost applied", PENALTY_HINT));
            step
        }
        _ if lower.starts_with("block ") => {
            let ip = command[6..].trim();
            if state.stage > 1 {
                return Step {
                    accepted: true,
                    output: vec!["Network source already contained.".to_string()],
                    ..Step::default()
                };
            }
            if ip == ATTACKER_IP {
                state.attacker_blocked = true;
                state.stage = 2;
                let mut step = accepted(vec![format!("Connection from {ATTACKER_IP} closed.")]);
                step.z3r0 = Some(
                    "...you found me. Doesn't matter. The bomb is already on your machine."
                        .to_string(),
                );
                lesson(
                    &mut step,
                    "Brute force = trying many passwords until one works. The first move in a real incident is to cut the attacker's access.",
                );
                step
            } else {
                let mut step = accepted(vec![
                    format!("Blocked {ip}."),
                    "Wrong person. The brute-force source is still active.".to_string(),
                ]);
                penalty(state, &mut step, PENALTY_WRONG_IP);
                step.output
                    .push(format!("[-{PENALTY_WRONG_IP}s] wrong target penalty"));
                step
            }
        }
        _ if lower.starts_with("iptables ") => {
            let normalized = lower.replace(' ', "");
            if normalized == "-ainput-s203.0.113.66-jdrop" {
                // Reuse the documented block action exactly once.
                if state.attacker_blocked {
                    accepted(vec!["Rule already present.".to_string()])
                } else {
                    state.attacker_blocked = true;
                    state.stage = 2;
                    let mut step = accepted(vec![format!("Connection from {ATTACKER_IP} closed.")]);
                    step.z3r0 = Some(
                        "...you found me. Doesn't matter. The bomb is already on your machine."
                            .to_string(),
                    );
                    lesson(
                        &mut step,
                        "Brute force = trying many passwords until one works. The first move in a real incident is to cut the attacker's access.",
                    );
                    step
                }
            } else {
                let mut step = Step {
                    accepted: false,
                    output: vec!["iptables: invalid rule. This is a simulation.".to_string()],
                    ..Step::default()
                };
                lesson(
                    &mut step,
                    "Accepted form: iptables -A INPUT -s 203.0.113.66 -j DROP",
                );
                step
            }
        }
        _ if lower.starts_with("kill ") => {
            let Some(pid) = lower[5..].trim().parse::<i32>().ok() else {
                return Step {
                    accepted: false,
                    output: vec!["kill: usage: kill <pid>".to_string()],
                    ..Step::default()
                };
            };
            if pid == MALWARE_PID {
                if !state.attacker_blocked {
                    let mut step = Step {
                        accepted: false,
                        output: vec![
                            "Process 337 terminated.".to_string(),
                            "cron: restarting /tmp/.hidden/windows_update (PID 338)".to_string(),
                        ],
                        z3r0: Some("Still here. You didn't cut the connection.".to_string()),
                        ..Step::default()
                    };
                    lesson(
                        &mut step,
                        "The attacker still has access. Cut the network source before killing the payload.",
                    );
                    step
                } else if state.stage >= 3 {
                    Step {
                        accepted: true,
                        output: vec!["Process 337 is already gone.".to_string()],
                        ..Step::default()
                    }
                } else {
                    state.process_alive = false;
                    state.stage = 3;
                    state.restart_at = Some(now + Duration::seconds(20));
                    state.deadline_at += Duration::seconds(20);
                    let mut step = accepted(vec![
                        "Process 337 terminated.".to_string(),
                        "SELF-DESTRUCT PAUSED // persistence check pending.".to_string(),
                    ]);
                    step.z3r0 = Some("Cute.".to_string());
                    lesson(
                        &mut step,
                        "Malware hides behind normal-looking names. Check what started, when, and under which account.",
                    );
                    step
                }
            } else if pid == RESTART_PID {
                if state.stage < 3 {
                    return Step {
                        accepted: false,
                        output: vec![format!("kill: ({pid}) - No such process")],
                        ..Step::default()
                    };
                }
                if !state.process_alive {
                    return Step {
                        accepted: false,
                        output: vec![format!("kill: ({pid}) - No such process")],
                        ..Step::default()
                    };
                }
                if !state.cron_removed {
                    let mut step = Step {
                        accepted: false,
                        output: vec![
                            "Process 338 terminated.".to_string(),
                            "cron: starting /tmp/.hidden/windows_update (PID 339)".to_string(),
                        ],
                        z3r0: Some("YOU CAN'T KILL ME.".to_string()),
                        ..Step::default()
                    };
                    lesson(
                        &mut step,
                        "Killing the process is not enough while the scheduled task remains.",
                    );
                    step
                } else {
                    state.process_alive = false;
                    state.stage = 4;
                    let accelerated = now + Duration::seconds(180);
                    if accelerated < state.deadline_at {
                        state.deadline_at = accelerated;
                    }
                    let mut step = accepted(vec![
                        "Process 338 terminated.".to_string(),
                        "Persistence removed.".to_string(),
                        "Last resort mode activated.".to_string(),
                    ]);
                    step.z3r0 = Some("No. No, no, no.".to_string());
                    step
                }
            } else {
                let mut step = accepted(vec![
                    format!("You killed process {pid}. That wasn't the bomb."),
                    "The payload is still running.".to_string(),
                ]);
                penalty(state, &mut step, PENALTY_WRONG_PROCESS);
                step.output
                    .push(format!("[-{PENALTY_WRONG_PROCESS}s] wrong process penalty"));
                lesson(
                    &mut step,
                    "Check what started immediately after the intrusion and which account owns it.",
                );
                step
            }
        }
        _ if lower.starts_with("disarm ") => {
            if state.stage < 4 {
                return Step {
                    accepted: false,
                    output: vec!["disarm: last-resort lock is not exposed yet".to_string()],
                    ..Step::default()
                };
            }
            let code = lower[7..].trim();
            let normalized: String = code
                .chars()
                .filter(|ch| ch.is_ascii_alphanumeric())
                .collect();
            if normalized == DISARM_CODE {
                state.status = "saved".to_string();
                Step {
                    accepted: true,
                    solved: true,
                    output: vec![
                        "DISARM CODE ACCEPTED.".to_string(),
                        "SELF-DESTRUCT FROZEN.".to_string(),
                        "SYSTEM SAVED.".to_string(),
                    ],
                    z3r0: Some("...how did you know about Moxie?".to_string()),
                    lesson: Some(
                        "Systems store password hashes, not passwords. But a code built from personal information can be guessed by someone who knows you."
                            .to_string(),
                    ),
                    ..Step::default()
                }
            } else {
                let mut step = accepted(vec![
                    "DISARM CODE REJECTED.".to_string(),
                    "Hash mismatch. Try again.".to_string(),
                ]);
                penalty(state, &mut step, PENALTY_WRONG_DISARM);
                step.output
                    .push(format!("[-{PENALTY_WRONG_DISARM}s] failed disarm penalty"));
                step.z3r0 = Some("Wrong. Keep guessing. I have time.".to_string());
                lesson(
                    &mut step,
                    "The config stores a hash. Reconstruct the input from the personal clue, then submit the code.",
                );
                step
            }
        }
        _ => Step {
            accepted: false,
            output: vec![
                format!("command not found: {command}"),
                "Type \"help\" for the available commands.".to_string(),
            ],
            ..Step::default()
        },
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use chrono::TimeZone;

    fn now() -> DateTime<Utc> {
        Utc.with_ymd_and_hms(2026, 12, 4, 12, 0, 0).unwrap()
    }

    fn run(command: &str, state: &mut RunState) -> Step {
        execute(state, command, now())
    }

    #[test]
    fn full_path_saves_system() {
        let mut state = RunState::new(now());
        assert!(run("cat logs/auth.log", &mut state)
            .output
            .join("\n")
            .contains(ATTACKER_IP));
        assert!(run("block 203.0.113.66", &mut state).accepted);
        assert_eq!(state.stage, 2);
        assert!(run("kill 337", &mut state).accepted);
        assert_eq!(state.stage, 3);
        // The 20-second restart window is reconciled on the next command.
        let later = now() + Duration::seconds(21);
        execute(&mut state, "ps", later);
        assert!(state.process_alive);
        assert!(run("crontab -r", &mut state).accepted);
        assert!(run("kill 338", &mut state).accepted);
        assert_eq!(state.stage, 4);
        let step = run("disarm moxie1987", &mut state);
        assert!(step.solved);
        assert_eq!(state.status, "saved");
    }

    #[test]
    fn wrong_targets_apply_penalties_once_per_command() {
        let mut state = RunState::new(now());
        let step = run("block 192.168.1.21", &mut state);
        assert_eq!(step.penalty_seconds, 30);
        assert_eq!(state.penalties_seconds, 30);
        assert_eq!(state.stage, 1);

        let step = run("kill 101", &mut state);
        assert_eq!(step.penalty_seconds, 60);
        assert_eq!(state.penalties_seconds, 90);
    }

    #[test]
    fn process_restores_without_cron_removal() {
        let mut state = RunState::new(now());
        run("block 203.0.113.66", &mut state);
        run("kill 337", &mut state);
        execute(&mut state, "ps", now() + Duration::seconds(21));
        assert!(state.process_alive);
        let step = run("kill 338", &mut state);
        assert!(!step.accepted);
        assert!(state.process_alive);
    }

    #[test]
    fn hints_are_stage_scoped_and_charged_once() {
        let mut state = RunState::new(now());
        let first = run("hint", &mut state);
        assert_eq!(first.penalty_seconds, 30);
        let second = run("hint", &mut state);
        assert_eq!(second.penalty_seconds, 0);
        assert!(state.hint_mask & 1 != 0);
    }

    #[test]
    fn timeout_destroys_and_blocks_further_commands() {
        let mut state = RunState::new(now());
        let step = execute(&mut state, "ls", now() + Duration::seconds(INITIAL_SECONDS));
        assert!(step.destroyed);
        assert_eq!(state.status, "destroyed");
        assert!(run("help", &mut state)
            .output
            .join(" ")
            .contains("SIGNAL LOST"));
    }

    #[test]
    fn hash_matches_authored_code() {
        use sha2::{Digest, Sha256};
        let digest = Sha256::digest(DISARM_CODE.as_bytes());
        assert_eq!(format!("{digest:x}"), DISARM_SHA256);
        assert!(CONFIG.contains(DISARM_SHA256));
    }
}
