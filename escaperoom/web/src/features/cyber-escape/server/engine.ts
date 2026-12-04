import { createHmac, timingSafeEqual } from "node:crypto";

export const COOKIE_NAME = "ce_session";
const SESSION_TTL_SECONDS = 7200;
const INITIAL_COUNTDOWN_SECONDS = 720;

const BREACH_TRAIL_LOG = [
  "Mar 14 01:12:03 bastion sshd[101]: Failed password for invalid user root from 203.0.113.9 port 51001 ssh2",
  "Mar 14 01:12:04 bastion sshd[102]: Failed password for invalid user admin from 203.0.113.9 port 51002 ssh2",
  "Mar 14 01:18:10 bastion sshd[103]: Accepted password for svc-berth from 10.20.2.30 port 49100 ssh2",
  "Mar 14 01:41:07 bastion sshd[104]: Failed password for svc-berth from 185.220.101.42 port 52110 ssh2",
  "Mar 14 01:43:12 bastion sshd[105]: Failed password for svc-berth from 185.220.101.42 port 52111 ssh2",
  "Mar 14 01:45:09 bastion sshd[106]: Failed password for svc-berth from 185.220.101.42 port 52112 ssh2",
  "Mar 14 01:47:33 bastion sshd[107]: Failed password for svc-berth from 185.220.101.42 port 52113 ssh2",
  "Mar 14 01:49:11 bastion sshd[108]: Failed password for svc-berth from 185.220.101.42 port 52114 ssh2",
  "Mar 14 01:51:42 bastion sshd[109]: Failed password for svc-berth from 185.220.101.42 port 52115 ssh2",
  "Mar 14 01:53:08 bastion sshd[110]: Failed password for svc-berth from 185.220.101.42 port 52116 ssh2",
  "Mar 14 01:55:27 bastion sshd[111]: Failed password for svc-berth from 185.220.101.42 port 52117 ssh2",
  "Mar 14 01:57:44 bastion sshd[112]: Accepted password for svc-berth from 185.220.101.42 port 52118 ssh2",
  "Mar 14 02:05:19 bastion sshd[113]: pam_unix(sshd:session): session opened for user svc-berth by (uid=0)",
].join("\n");

const INTERCEPTED_NOTE_EVIDENCE = `=== EVIDENCE EXHIBIT 02-A ===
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
-----END RECOVERED FILE-----`;

const STOP_THE_COUNTDOWN_EVIDENCE = `=== INCIDENT DIRECTIVE 03 ===
System: NEXA-OS v1.987
Threat actor: Z3R0
Status: SELF-DESTRUCT ARMED

An obsolete NEXA-OS machine is still powered on inside the facility.
Z3R0 has planted a time-delayed payload and left a terminal connection open.

You have twelve minutes to enter the machine, identify the intrusion,
remove persistence, and recover the disarm code.

Terminal access is live. The clock is authoritative.`;

const HINTS: Record<string, Record<number, string>> = {
  "breach-trail": {
    1: "Read the failed logins. Which external address kept trying the same account?",
    2: "The successful login after the failures came from the same external address.",
    3: "Set the attacker IP and the compromised account together. The first accepted login line is 12.",
  },
  "intercepted-note": {
    1: "The wrapper says the file was encoded, then transformed with a keyed alphabet run.",
    2: "The key is the compromised service account name, without punctuation: BERTH.",
    3: "Decode Base64, then reverse the Vigenere shift. The directive ends with the passphrase.",
  },
};

const COUNTDOWN_AUTH_LOG = [
  "02:55:12  SUCCESS  login  sarra   from 192.168.1.14",
  "03:02:40  FAILED   login  karim   from 192.168.1.21",
  "03:02:51  SUCCESS  login  karim   from 192.168.1.21",
  "03:10:01  FAILED   login  admin   from 203.0.113.66",
  "03:10:02  FAILED   login  admin   from 203.0.113.66",
  "03:10:02  FAILED   login  admin   from 203.0.113.66",
  "03:10:03  FAILED   login  admin   from 203.0.113.66",
  "03:10:03  FAILED   login  admin   from 203.0.113.66",
  "03:10:04  FAILED   login  admin   from 203.0.113.66",
  "03:10:04  FAILED   login  admin   from 203.0.113.66",
  "03:10:05  FAILED   login  admin   from 203.0.113.66",
  "03:13:58  SUCCESS  login  admin   from 203.0.113.66",
];

const COUNTDOWN_PROCESSES = [
  "PID   USER    STARTED   NAME",
  "101   root    08:00     system_clock",
  "205   root    08:00     network",
  "337   admin   03:14     windows_update",
  "412   sarra   09:30     music_player",
];

const COUNTDOWN_CONFIG = [
  "owner: z3r0",
  "disarm_hash: 7755b74663b6eac257375d095282e9f91fe9121a1a8c185ecb3f2ae96d3c7c35",
  "note: my dog's name + the year I was born.",
  "I'll never forget it.",
];

export type PuzzleState = "locked" | "active" | "solved";

export interface StoredPuzzle {
  slug: string;
  position: number;
  category: string;
  state: PuzzleState;
  wrong_attempts: number;
  awarded_points: number;
  hint_mask: number;
  solved_at: string | null;
}

export interface StoredCountdown {
  stage: number;
  status: "running" | "saved" | "destroyed";
  started_at_ms: number;
  deadline_at_ms: number;
  ended_at_ms: number | null;
  attacker_blocked: boolean;
  process_alive: boolean;
  cron_removed: boolean;
  restart_at_ms: number | null;
  penalties_seconds: number;
  penalty_count: number;
  hint_mask: number;
}

export interface StoredSession {
  status: "active" | "completed";
  started_at: string;
  completed_at: string | null;
  expires_at_ms: number;
  puzzles: StoredPuzzle[];
  countdown: StoredCountdown | null;
}

function secretKey(): string {
  return (
    process.env.CYBER_SESSION_SECRET ||
    process.env.SESSION_SECRET ||
    "operation-blackout-wakanda-session-secret-v1"
  );
}

function signPayload(encoded: string): string {
  return createHmac("sha256", secretKey()).update(encoded).digest("base64url");
}

export function encodeSessionCookie(session: StoredSession): string {
  const encoded = Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}

export function decodeSessionCookie(token: string | undefined): StoredSession | null {
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const encoded = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = signPayload(encoded);
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as StoredSession;
    if (!parsed || !Array.isArray(parsed.puzzles)) return null;
    if (Date.now() > parsed.expires_at_ms) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function freshSession(nowMs = Date.now()): StoredSession {
  return {
    status: "active",
    started_at: new Date(nowMs).toISOString(),
    completed_at: null,
    expires_at_ms: nowMs + SESSION_TTL_SECONDS * 1000,
    puzzles: [
      {
        slug: "breach-trail",
        position: 1,
        category: "forensics",
        state: "active",
        wrong_attempts: 0,
        awarded_points: 0,
        hint_mask: 0,
        solved_at: null,
      },
      {
        slug: "intercepted-note",
        position: 2,
        category: "cryptography",
        state: "locked",
        wrong_attempts: 0,
        awarded_points: 0,
        hint_mask: 0,
        solved_at: null,
      },
      {
        slug: "stop-the-countdown",
        position: 3,
        category: "incident_response",
        state: "locked",
        wrong_attempts: 0,
        awarded_points: 0,
        hint_mask: 0,
        solved_at: null,
      },
    ],
    countdown: null,
  };
}

function hintCost(tier: number): number {
  if (tier === 1) return 15;
  if (tier === 2) return 30;
  if (tier === 3) return 60;
  return 0;
}

function hintsUsed(mask: number, maxTier = 3): number[] {
  const out: number[] = [];
  for (let tier = 1; tier <= maxTier; tier += 1) {
    if ((mask & (1 << (tier - 1))) !== 0) out.push(tier);
  }
  return out;
}

function hintPenalty(mask: number): number {
  return hintsUsed(mask, 3).reduce((sum, tier) => sum + hintCost(tier), 0);
}

function puzzlePoints(wrongAttempts: number, mask: number): number {
  const attemptPenalty = Math.min(wrongAttempts, 10) * 10;
  return Math.max(0, 300 - attemptPenalty - hintPenalty(mask));
}

function timeBonus(elapsedSeconds: number): number {
  const full = 900;
  const zero = 3600;
  if (elapsedSeconds <= full) return 100;
  if (elapsedSeconds >= zero) return 0;
  return Math.floor((100 * (zero - elapsedSeconds)) / (zero - full));
}

function rating(total: number): string {
  if (total >= 850) return "Lead Investigator";
  if (total >= 650) return "Senior Analyst";
  if (total >= 450) return "Analyst";
  return "Trainee";
}

export function sessionDto(session: StoredSession) {
  return {
    status: session.status,
    mission: {
      slug: "operation-blackout",
      title: "OPERATION: BLACKOUT",
    },
    progress: session.puzzles.map((p) => ({
      slug: p.slug,
      position: p.position,
      category: p.category,
      state: p.state,
      wrong_attempts: p.wrong_attempts,
      awarded_points: p.awarded_points,
      hints_used: hintsUsed(p.hint_mask, 3),
      hint_penalty: hintPenalty(p.hint_mask),
    })),
    started_at: session.started_at,
    completed_at: session.completed_at,
  };
}

export function puzzleDto(puzzle: StoredPuzzle) {
  const evidence =
    puzzle.slug === "breach-trail"
      ? BREACH_TRAIL_LOG
      : puzzle.slug === "intercepted-note"
        ? INTERCEPTED_NOTE_EVIDENCE
        : STOP_THE_COUNTDOWN_EVIDENCE;
  const used = hintsUsed(puzzle.hint_mask, 3);
  return {
    slug: puzzle.slug,
    state: puzzle.state,
    solved: puzzle.state === "solved",
    wrong_attempts: puzzle.wrong_attempts,
    evidence,
    hints: [1, 2, 3].map((tier) => ({
      tier,
      cost: hintCost(tier),
      revealed: used.includes(tier),
    })),
  };
}

export function submitBreachTrail(
  session: StoredSession,
  payload: { attacker_ip?: unknown; compromised_account?: unknown; first_access_line?: unknown },
) {
  const puzzle = session.puzzles.find((p) => p.slug === "breach-trail");
  if (!puzzle) return { status: 404, body: { error: { code: "not_found", message: "Puzzle not found." } } };

  const ip = typeof payload.attacker_ip === "string" ? payload.attacker_ip.trim() : "";
  const acct = typeof payload.compromised_account === "string" ? payload.compromised_account.trim() : "";
  const line = typeof payload.first_access_line === "number" ? payload.first_access_line : Number(payload.first_access_line);

  let matched = 0;
  if (ip === "185.220.101.42") matched += 1;
  if (acct.toLowerCase() === "svc-berth") matched += 1;
  if (Number.isInteger(line) && line === 12) matched += 1;

  const correct = matched === 3;
  let pointsAwarded: number | undefined;
  if (correct) {
    if (puzzle.state !== "solved") {
      pointsAwarded = puzzlePoints(puzzle.wrong_attempts, puzzle.hint_mask);
      puzzle.awarded_points = pointsAwarded;
      puzzle.state = "solved";
      puzzle.solved_at = new Date().toISOString();
      const next = session.puzzles.find((p) => p.slug === "intercepted-note");
      if (next && next.state === "locked") next.state = "active";
    }
  } else if (puzzle.state !== "solved") {
    puzzle.wrong_attempts += 1;
  }

  return {
    status: 200,
    body: {
      correct,
      matched,
      total: 3,
      ...(pointsAwarded !== undefined ? { points_awarded: pointsAwarded } : {}),
      state: puzzle.state,
      ...(correct ? { next_puzzle: "intercepted-note" } : {}),
      mission_completed: session.status === "completed",
    },
  };
}

function normalizeWords(input: string): string {
  return input
    .replace(/[^a-zA-Z0-9\u00C0-\u024F]+/g, " ")
    .trim()
    .toLowerCase();
}

export function submitInterceptedNote(
  session: StoredSession,
  payload: { cipher?: unknown; passphrase?: unknown },
) {
  const puzzle = session.puzzles.find((p) => p.slug === "intercepted-note");
  if (!puzzle) return { status: 404, body: { error: { code: "not_found", message: "Puzzle not found." } } };
  if (puzzle.state === "locked") {
    return { status: 403, body: { error: { code: "puzzle_locked", message: "Puzzle is locked." } } };
  }

  const cipher = typeof payload.cipher === "string" ? normalizeWords(payload.cipher) : "";
  const passphrase =
    typeof payload.passphrase === "string"
      ? payload.passphrase.replace(/[^a-zA-Z0-9]/g, "").toLowerCase()
      : "";

  const aliases = ["vigenere", "vigenère", "vigenere cipher", "vigenère cipher"];
  let matched = 0;
  if (aliases.includes(cipher)) matched += 1;
  if (passphrase === "lowtide") matched += 1;

  const correct = matched === 2;
  let pointsAwarded: number | undefined;
  if (correct) {
    if (puzzle.state !== "solved") {
      pointsAwarded = puzzlePoints(puzzle.wrong_attempts, puzzle.hint_mask);
      puzzle.awarded_points = pointsAwarded;
      puzzle.state = "solved";
      puzzle.solved_at = new Date().toISOString();
      const next = session.puzzles.find((p) => p.slug === "stop-the-countdown");
      if (next && next.state === "locked") next.state = "active";
    }
  } else if (puzzle.state !== "solved") {
    puzzle.wrong_attempts += 1;
  }

  return {
    status: 200,
    body: {
      correct,
      matched,
      total: 2,
      ...(pointsAwarded !== undefined ? { points_awarded: pointsAwarded } : {}),
      state: puzzle.state,
      ...(correct ? { next_puzzle: "stop-the-countdown" } : {}),
      mission_completed: session.status === "completed",
    },
  };
}

export function revealHint(session: StoredSession, slug: string, tier: number) {
  const puzzle = session.puzzles.find((p) => p.slug === slug);
  if (!puzzle) return { status: 404, body: { error: { code: "not_found", message: "Puzzle not found." } } };
  if (puzzle.state === "locked") {
    return { status: 403, body: { error: { code: "puzzle_locked", message: "Puzzle is locked." } } };
  }
  if (puzzle.state === "solved") {
    return { status: 409, body: { error: { code: "already_solved", message: "Puzzle already solved." } } };
  }
  const text = HINTS[slug]?.[tier];
  if (!text) {
    return { status: 404, body: { error: { code: "not_found", message: "Hint not found." } } };
  }
  const already = (puzzle.hint_mask & (1 << (tier - 1))) !== 0;
  if (!already && tier > 1 && (puzzle.hint_mask & (1 << (tier - 2))) === 0) {
    return { status: 400, body: { error: { code: "hint_sequence", message: "Reveal earlier hint tier first." } } };
  }
  puzzle.hint_mask |= 1 << (tier - 1);
  return {
    status: 200,
    body: {
      tier,
      cost: hintCost(tier),
      text,
      charged: !already,
      hints_used: hintsUsed(puzzle.hint_mask, 3),
    },
  };
}

function ensureCountdown(session: StoredSession, nowMs: number): StoredCountdown {
  if (!session.countdown) {
    session.countdown = {
      stage: 1,
      status: "running",
      started_at_ms: nowMs,
      deadline_at_ms: nowMs + INITIAL_COUNTDOWN_SECONDS * 1000,
      ended_at_ms: null,
      attacker_blocked: false,
      process_alive: true,
      cron_removed: false,
      restart_at_ms: null,
      penalties_seconds: 0,
      penalty_count: 0,
      hint_mask: 0,
    };
  }
  return session.countdown;
}

function reconcileCountdown(cd: StoredCountdown, nowMs: number) {
  if (cd.status !== "running") return;
  if (nowMs >= cd.deadline_at_ms) {
    cd.status = "destroyed";
    cd.ended_at_ms = cd.deadline_at_ms;
    return;
  }
  if (cd.stage === 3 && !cd.process_alive && cd.restart_at_ms !== null && nowMs >= cd.restart_at_ms) {
    cd.process_alive = true;
    cd.restart_at_ms = null;
  }
}

function incidentReport(cd: StoredCountdown, nowMs: number): string[] {
  if (cd.status !== "saved") return [];
  const end = cd.ended_at_ms ?? nowMs;
  const elapsed = Math.max(0, Math.floor((end - cd.started_at_ms) / 1000));
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");
  return [
    "============ INCIDENT REPORT ============",
    `Team time:       ${mm}:${ss}`,
    `Penalties:       ${cd.penalty_count} actions / ${cd.penalties_seconds}s`,
    "",
    "Entry point:     Brute force on admin account",
    "Attacker IP:     203.0.113.66",
    "",
    "Malware:         windows_update",
    "Persistence:     Scheduled task (cron)",
    "Final lock:      Weak code built from personal information",
    "",
    "How to prevent this:",
    "- Use long, unique passwords.",
    "- Lock accounts after repeated failed logins.",
    "- Inspect running processes and scheduled tasks.",
    "- Never build passwords from personal details.",
    "",
    "=========================================",
  ];
}

function countdownSnapshot(
  _session: StoredSession,
  cd: StoredCountdown,
  nowMs: number,
  step: {
    accepted: boolean;
    output: string[];
    z3r0: string | null;
    lesson: string | null;
    clear: boolean;
    points_awarded: number | null;
    total_score: number | null;
  },
) {
  const end = cd.ended_at_ms ?? nowMs;
  const remaining = cd.status === "destroyed" ? 0 : Math.max(0, Math.ceil((cd.deadline_at_ms - end) / 1000));
  const elapsed = Math.max(0, Math.floor((end - cd.started_at_ms) / 1000));
  const restartSeconds =
    cd.stage === 3 && !cd.process_alive && cd.restart_at_ms !== null
      ? Math.max(0, Math.ceil((cd.restart_at_ms - nowMs) / 1000))
      : null;
  return {
    stage: cd.stage,
    status: cd.status,
    remaining_seconds: remaining,
    elapsed_seconds: elapsed,
    started_at: new Date(cd.started_at_ms).toISOString(),
    penalties_seconds: cd.penalties_seconds,
    penalty_count: cd.penalty_count,
    attacker_blocked: cd.attacker_blocked,
    process_alive: cd.process_alive,
    cron_removed: cd.cron_removed,
    restart_seconds: restartSeconds,
    hints_used: hintsUsed(cd.hint_mask, 4),
    accepted: step.accepted,
    output: step.output,
    z3r0: step.z3r0,
    lesson: step.lesson,
    clear: step.clear,
    solved: cd.status === "saved",
    destroyed: cd.status === "destroyed",
    points_awarded: step.points_awarded,
    total_score: step.total_score,
    incident_report: incidentReport(cd, nowMs),
  };
}

export function getCountdownState(session: StoredSession, nowMs = Date.now()) {
  const puzzle = session.puzzles.find((p) => p.slug === "stop-the-countdown");
  if (!puzzle || puzzle.state === "locked") {
    return { status: 403, body: { error: { code: "puzzle_locked", message: "Terminal access denied." } } };
  }
  const cd = ensureCountdown(session, nowMs);
  reconcileCountdown(cd, nowMs);
  return {
    status: 200,
    body: countdownSnapshot(session, cd, nowMs, {
      accepted: true,
      output: [],
      z3r0: null,
      lesson: null,
      clear: false,
      points_awarded: cd.status === "saved" ? puzzle.awarded_points : null,
      total_score: session.status === "completed" ? totalScore(session) : null,
    }),
  };
}

function totalScore(session: StoredSession): number {
  const puzzleSum = session.puzzles.reduce((sum, p) => sum + p.awarded_points, 0);
  const startMs = Date.parse(session.started_at);
  const endMs = session.completed_at ? Date.parse(session.completed_at) : Date.now();
  const elapsed = Math.max(0, Math.floor((endMs - startMs) / 1000));
  return puzzleSum + timeBonus(elapsed);
}

export function runCountdownCommand(session: StoredSession, raw: string, nowMs = Date.now()) {
  const puzzle = session.puzzles.find((p) => p.slug === "stop-the-countdown");
  if (!puzzle || puzzle.state === "locked") {
    return { status: 403, body: { error: { code: "puzzle_locked", message: "Terminal access denied." } } };
  }
  const cd = ensureCountdown(session, nowMs);
  reconcileCountdown(cd, nowMs);

  if (cd.status === "destroyed") {
    return {
      status: 200,
      body: countdownSnapshot(session, cd, nowMs, {
        accepted: false,
        output: ["SIGNAL LOST.", "SELF-DESTRUCT COMPLETE. ALL DATA ERASED."],
        z3r0: "Too slow. I almost miss the challenge.",
        lesson: null,
        clear: false,
        points_awarded: null,
        total_score: null,
      }),
    };
  }
  if (cd.status === "saved") {
    return {
      status: 200,
      body: countdownSnapshot(session, cd, nowMs, {
        accepted: false,
        output: ["SYSTEM SAVED. Terminal is read-only."],
        z3r0: null,
        lesson: null,
        clear: false,
        points_awarded: puzzle.awarded_points,
        total_score: session.status === "completed" ? totalScore(session) : null,
      }),
    };
  }

  const command = raw.trim().replace(/\s+/g, " ");
  const lower = command.toLowerCase();

  let accepted = false;
  let output: string[] = [];
  let z3r0: string | null = null;
  let lesson: string | null = null;
  let clear = false;
  let pointsAwarded: number | null = null;
  let total: number | null = null;

  const applyPenalty = (seconds: number) => {
    cd.penalties_seconds += seconds;
    cd.penalty_count += 1;
    cd.deadline_at_ms -= seconds * 1000;
  };

  if (lower === "help") {
    accepted = true;
    output = [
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
    ];
  } else if (lower === "clear") {
    accepted = true;
    clear = true;
  } else if (lower === "ls") {
    accepted = true;
    output = ["logs/", "README", "bin/"];
  } else if (lower === "ls /tmp") {
    accepted = true;
  } else if (lower === "ls -a /tmp") {
    accepted = true;
    output = [".", "..", ".hidden/"];
  } else if (lower === "ls -a /tmp/.hidden") {
    accepted = true;
    output = cd.stage < 4 ? ["ls: cannot open '/tmp/.hidden': Permission denied"] : ["windows_update", "config"];
  } else if (lower === "cat logs/auth.log") {
    accepted = true;
    output = [...COUNTDOWN_AUTH_LOG];
  } else if (lower === "cat /tmp/.hidden/config") {
    accepted = true;
    output = cd.stage < 4 ? ["cat: permission denied"] : [...COUNTDOWN_CONFIG];
  } else if (lower === "cat readme") {
    accepted = true;
    output = [
      "NEXA-OS v1.987 // incident shell",
      "Do not trust process names. Do not trust a single kill.",
      "The operator left a personal note in /tmp/.hidden/config.",
    ];
  } else if (lower === "ps") {
    accepted = true;
    output = [...COUNTDOWN_PROCESSES];
    if (cd.stage >= 3 && cd.process_alive) {
      output = output.filter((line) => !line.startsWith("337 "));
      output.push("338   admin   03:16     windows_update");
    }
  } else if (lower === "crontab -l") {
    accepted = true;
    output = cd.stage < 3 || cd.cron_removed ? ["no crontab for admin"] : ["* * * * * /tmp/.hidden/windows_update"];
  } else if (lower === "crontab -r") {
    if (cd.stage < 3) {
      output = ["no crontab for admin"];
    } else if (cd.cron_removed) {
      accepted = true;
      output = ["crontab: no scheduled tasks to remove"];
    } else {
      accepted = true;
      cd.cron_removed = true;
      output = ["crontab removed."];
      lesson = "Persistence = the attacker makes sure his malware survives being killed or a reboot. Always check scheduled tasks.";
      if (!cd.process_alive) z3r0 = "You found the schedule. Now finish the job.";
    }
  } else if (lower === "sudo") {
    output = ["Nice try."];
  } else if (lower === "whoami") {
    accepted = true;
    output = ["You're not Z3R0."];
  } else if (lower === "rm -rf /") {
    output = ["PURGING / ...", "PURGING /home ...", "PURGING /etc ...", "Just kidding."];
  } else if (lower === "hint") {
    const stageHints: Record<number, string> = {
      1: "Someone knocked on the door many, many times before it opened. Read the logs.",
      2: "One of these programs doesn't belong on a Linux machine. Look at when it started.",
      3: "Something restarts it every minute. Linux has a schedule for that.",
      4: "The answer is in this room. Think about what the hacker loves.",
    };
    const tier = Math.min(4, Math.max(1, cd.stage));
    const text = stageHints[tier] ?? stageHints[4]!;
    const bit = 1 << (tier - 1);
    accepted = true;
    if ((cd.hint_mask & bit) !== 0) {
      output = [`HINT ${tier}: ${text}`];
    } else {
      cd.hint_mask |= bit;
      applyPenalty(30);
      output = [`HINT ${tier}: ${text}`, "[-30s] hint cost applied"];
    }
  } else if (lower.startsWith("block ")) {
    const ip = command.slice(6).trim();
    if (cd.stage > 1) {
      accepted = true;
      output = ["Network source already contained."];
    } else if (ip === "203.0.113.66") {
      accepted = true;
      cd.attacker_blocked = true;
      cd.stage = 2;
      output = ["Connection from 203.0.113.66 closed."];
      z3r0 = "...you found me. Doesn't matter. The bomb is already on your machine.";
      lesson = "Brute force = trying many passwords until one works. The first move in a real incident is to cut the attacker's access.";
    } else {
      accepted = true;
      applyPenalty(30);
      output = [`Blocked ${ip}.`, "Wrong person. The brute-force source is still active.", "[-30s] wrong target penalty"];
    }
  } else if (lower.startsWith("iptables ")) {
    if (lower.replace(/\s+/g, "") === "-ainput-s203.0.113.66-jdrop") {
      accepted = true;
      if (cd.attacker_blocked) {
        output = ["Rule already present."];
      } else {
        cd.attacker_blocked = true;
        cd.stage = 2;
        output = ["Connection from 203.0.113.66 closed."];
        z3r0 = "...you found me. Doesn't matter. The bomb is already on your machine.";
        lesson = "Brute force = trying many passwords until one works. The first move in a real incident is to cut the attacker's access.";
      }
    } else {
      output = ["iptables: invalid rule. This is a simulation."];
      lesson = "Accepted form: iptables -A INPUT -s 203.0.113.66 -j DROP";
    }
  } else if (lower.startsWith("kill ")) {
    const pid = Number.parseInt(lower.slice(5).trim(), 10);
    if (!Number.isFinite(pid) || String(pid) !== lower.slice(5).trim()) {
      output = ["kill: usage: kill <pid>"];
    } else if (pid === 337) {
      if (!cd.attacker_blocked) {
        output = ["Process 337 terminated.", "cron: restarting /tmp/.hidden/windows_update (PID 338)"];
        z3r0 = "Still here. You didn't cut the connection.";
        lesson = "The attacker still has access. Cut the network source before killing the payload.";
      } else if (cd.stage >= 3) {
        accepted = true;
        output = ["Process 337 is already gone."];
      } else {
        accepted = true;
        cd.process_alive = false;
        cd.stage = 3;
        cd.restart_at_ms = nowMs + 20_000;
        cd.deadline_at_ms += 20_000;
        output = ["Process 337 terminated.", "SELF-DESTRUCT PAUSED // persistence check pending."];
        z3r0 = "Cute.";
        lesson = "Malware hides behind normal-looking names. Check what started, when, and under which account.";
      }
    } else if (pid === 338) {
      if (cd.stage < 3 || !cd.process_alive) {
        output = [`kill: (${pid}) - No such process`];
      } else if (!cd.cron_removed) {
        output = ["Process 338 terminated.", "cron: starting /tmp/.hidden/windows_update (PID 339)"];
        z3r0 = "YOU CAN'T KILL ME.";
        lesson = "Killing the process is not enough while the scheduled task remains.";
      } else {
        accepted = true;
        cd.process_alive = false;
        cd.stage = 4;
        const accelerated = nowMs + 180_000;
        if (accelerated < cd.deadline_at_ms) cd.deadline_at_ms = accelerated;
        output = ["Process 338 terminated.", "Persistence removed.", "Last resort mode activated."];
        z3r0 = "No. No, no, no.";
      }
    } else {
      accepted = true;
      applyPenalty(60);
      output = [`You killed process ${pid}. That wasn't the bomb.`, "The payload is still running.", "[-60s] wrong process penalty"];
      lesson = "Check what started immediately after the intrusion and which account owns it.";
    }
  } else if (lower.startsWith("disarm ")) {
    if (cd.stage < 4) {
      output = ["disarm: last-resort lock is not exposed yet"];
    } else {
      const code = lower.slice(7).replace(/[^a-z0-9]/g, "");
      if (code === "moxie1987") {
        accepted = true;
        cd.status = "saved";
        cd.ended_at_ms = nowMs;
        output = ["DISARM CODE ACCEPTED.", "SELF-DESTRUCT FROZEN.", "SYSTEM SAVED."];
        z3r0 = "...how did you know about Moxie?";
        lesson = "Systems store password hashes, not passwords. But a code built from personal information can be guessed by someone who knows you.";
        if (puzzle.state !== "solved") {
          const hintPen = hintsUsed(cd.hint_mask, 4).length * 25;
          pointsAwarded = Math.max(50, 300 - cd.penalty_count * 15 - hintPen);
          puzzle.awarded_points = pointsAwarded;
          puzzle.hint_mask = cd.hint_mask;
          puzzle.state = "solved";
          puzzle.solved_at = new Date(nowMs).toISOString();
          session.status = "completed";
          session.completed_at = new Date(nowMs).toISOString();
        } else {
          pointsAwarded = puzzle.awarded_points;
        }
        total = totalScore(session);
      } else {
        accepted = true;
        applyPenalty(30);
        output = ["DISARM CODE REJECTED.", "Hash mismatch. Try again.", "[-30s] failed disarm penalty"];
        z3r0 = "Wrong. Keep guessing. I have time.";
        lesson = "The config stores a hash. Reconstruct the input from the personal clue, then submit the code.";
      }
    }
  } else {
    output = [`command not found: ${command}`, 'Type "help" for the available commands.'];
  }

  reconcileCountdown(cd, nowMs);
  return {
    status: 200,
    body: countdownSnapshot(session, cd, nowMs, {
      accepted,
      output,
      z3r0,
      lesson,
      clear,
      points_awarded: pointsAwarded,
      total_score: total,
    }),
  };
}

export function getDebrief(session: StoredSession) {
  if (session.status !== "completed") {
    return {
      status: 403,
      body: { error: { code: "debrief_locked", message: "Complete all three missions to unlock the final debrief." } },
    };
  }
  const startMs = Date.parse(session.started_at);
  const endMs = session.completed_at ? Date.parse(session.completed_at) : Date.now();
  const elapsed = Math.max(0, Math.floor((endMs - startMs) / 1000));
  const bonus = timeBonus(elapsed);
  const total = session.puzzles.reduce((sum, p) => sum + p.awarded_points, 0) + bonus;
  const wrongAttempts = session.puzzles.reduce((sum, p) => sum + p.wrong_attempts, 0);
  const totalHintPenalty = session.puzzles.reduce((sum, p) => sum + hintPenalty(p.hint_mask), 0);

  return {
    status: 200,
    body: {
      status: session.status,
      started_at: session.started_at,
      completed_at: session.completed_at,
      total,
      rating: rating(total),
      time_bonus: bonus,
      wrong_attempts: wrongAttempts,
      hint_penalty: totalHintPenalty,
      completed_puzzles: session.puzzles.filter((p) => p.state === "solved").length,
      puzzles: session.puzzles.map((p) => ({
        slug: p.slug,
        position: p.position,
        category: p.category,
        state: p.state,
        wrong_attempts: p.wrong_attempts,
        awarded_points: p.awarded_points,
        hints_used: p.slug === "stop-the-countdown" ? hintsUsed(p.hint_mask, 4) : hintsUsed(p.hint_mask, 3),
        hint_penalty: hintPenalty(p.hint_mask),
        solved_at: p.solved_at,
      })),
    },
  };
}
