"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { ApiError, errorMessage, isSessionLost } from "../api/client";
import {
  getCountdownTerminal,
  restartSession,
  sendCountdownCommand,
} from "../api/endpoints";
import type { CountdownState } from "../api/schemas";
import { BombDevice } from "../components/BombDevice";
import { Button, LinkButton } from "../components/Button";
import { CrtMonitor } from "../components/CrtMonitor";
import { Icon, type IconName } from "../components/Icon";
import { Feedback, Pill } from "../components/Feedback";
import { GuardScreen } from "../components/GuardScreen";
import {
  BackLink,
  HeaderDivider,
  SystemFooter,
  SystemHeader,
} from "../components/SystemHeader";
import { sfx } from "../lib/sfx";
import { useSessionGuard } from "../state/useSessionGuard";
import common from "../styles/common.module.css";
import styles from "../styles/countdown.module.css";

type Line = { id: number; text: string; tone?: "echo" | "alarm" | "ok" | "dim" };

const INTRO: Line[] = [
  { id: 1, text: "NEXA-OS v1.987", tone: "dim" },
  { id: 2, text: "SELF-DESTRUCT SEQUENCE ACTIVE.", tone: "alarm" },
  { id: 3, text: "ALL DATA WILL BE ERASED WHEN THE TIMER REACHES 00:00." },
  { id: 4, text: 'Type "help" to see available commands.' },
];

const QUICK_COMMANDS: { command: string; label: string; icon: IconName }[] = [
  { command: "help", label: "HELP", icon: "file" },
  { command: "ls -a /tmp", label: "TMP", icon: "folder" },
  { command: "ps", label: "PS", icon: "terminal" },
  { command: "crontab -l", label: "CRON", icon: "key" },
  { command: "hint", label: "HINT", icon: "alert" },
];

const STAGES = [
  { number: 1, label: "IDENTIFY ATTACKER", code: "CONTAIN" },
  { number: 2, label: "LOCATE PAYLOAD", code: "TERMINATE" },
  { number: 3, label: "REMOVE PERSISTENCE", code: "PURGE" },
  { number: 4, label: "DISARM LAST LOCK", code: "SAVE" },
];

const EMBERS = Array.from({ length: 18 }, (_, index) => {
  const angle = (index / 18) * Math.PI * 2;
  const distance = 140 + (index % 5) * 52;
  return {
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance,
    delay: (index % 6) * 45,
    size: 2 + (index % 3),
  };
});

function clock(total: number) {
  const safe = Math.max(0, total);
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}

export function StopTheCountdownScreen() {
  const guard = useSessionGuard();
  const router = useRouter();
  const [terminal, setTerminal] = useState<CountdownState | null>(null);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [soundOn, setSoundOn] = useState(false);
  const [lines, setLines] = useState<Line[]>(INTRO);
  const [command, setCommand] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [z3r0, setZ3r0] = useState("You're late. The machine is already mine.");
  const [lesson, setLesson] = useState<string | null>(null);
  const [impact, setImpact] = useState(false);
  const [broken, setBroken] = useState(false);
  const timeoutHandled = useRef(false);
  const lastBeep = useRef<number | null>(null);
  const [glitch, setGlitch] = useState(false);
  const [blast, setBlast] = useState(false);
  const [savedPulse, setSavedPulse] = useState(false);
  const [savedKey, setSavedKey] = useState(0);
  const [blastKey, setBlastKey] = useState(0);
  const [notice, setNotice] = useState<{ key: number; seconds: number } | null>(null);
  const nextId = useRef(10);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const terminalRef = useRef<CountdownState | null>(null);
  const impactTimer = useRef<number | null>(null);
  const brokenTimer = useRef<number | null>(null);
  const glitchTimer = useRef<number | null>(null);
  const blastTimer = useRef<number | null>(null);
  const savedTimer = useRef<number | null>(null);
  const noticeTimer = useRef<number | null>(null);

  const focusTerminal = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  const fireImpact = useCallback((seconds: number) => {
    sfx.error();
    setImpact(false);
    window.requestAnimationFrame(() => setImpact(true));
    if (impactTimer.current) window.clearTimeout(impactTimer.current);
    impactTimer.current = window.setTimeout(() => setImpact(false), 950);
    setBroken(false);
    window.requestAnimationFrame(() => setBroken(true));
    if (brokenTimer.current) window.clearTimeout(brokenTimer.current);
    brokenTimer.current = window.setTimeout(() => setBroken(false), 1500);

    if (seconds > 0) {
      setNotice({ key: Date.now(), seconds });
      if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
      noticeTimer.current = window.setTimeout(() => setNotice(null), 1900);
    }
  }, []);

  const fireGlitch = useCallback(() => {
    sfx.glitch();
    setGlitch(false);
    window.requestAnimationFrame(() => setGlitch(true));
    if (glitchTimer.current) window.clearTimeout(glitchTimer.current);
    glitchTimer.current = window.setTimeout(() => setGlitch(false), 620);
  }, []);

  const fireBlast = useCallback(() => {
    sfx.blast();
    setBlastKey((key) => key + 1);
    setBlast(true);
    if (blastTimer.current) window.clearTimeout(blastTimer.current);
    blastTimer.current = window.setTimeout(() => setBlast(false), 3600);
  }, []);

  const accept = useCallback(
    (next: CountdownState) => {
      const previous = terminalRef.current;
      terminalRef.current = next;

      setTerminal(next);
      setDeadline(Date.now() + next.remaining_seconds * 1000);
      setNow(Date.now());
      if (next.z3r0) setZ3r0(next.z3r0);
      if (next.lesson) setLesson(next.lesson);

      if (previous && next.penalty_count > previous.penalty_count) {
        fireImpact(next.penalties_seconds - previous.penalties_seconds);
      } else if (previous && !next.accepted && !next.solved && !next.destroyed) {
        fireGlitch();
      }

      if (next.destroyed && !previous?.destroyed) {
        fireBlast();
      }

      if (next.solved && !previous?.solved) {
        sfx.success();
        setSavedKey((key) => key + 1);
        setSavedPulse(true);
        if (savedTimer.current) window.clearTimeout(savedTimer.current);
        savedTimer.current = window.setTimeout(() => setSavedPulse(false), 2600);
      }

      if (next.clear) {
        setLines([]);
        return;
      }

      if (next.output.length) {
        const stamp = next.accepted ? "ok" : "alarm";
        setLines((current) =>
          [
            ...current,
            ...next.output.map((text) => ({
              id: nextId.current++,
              text,
              tone: stamp as Line["tone"],
            })),
          ].slice(-240),
        );
      }
    },
    [fireBlast, fireGlitch, fireImpact],
  );

  useEffect(() => {
    let active = true;
    getCountdownTerminal()
      .then((next) => {
        if (active) {
          accept(next);
          setLoading(false);
        }
      })
      .catch((cause: unknown) => {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 403) {
          setLocked(true);
        } else if (isSessionLost(cause)) {
          router.replace("/cyber-escape?session=missing");
          return;
        } else {
          setError(errorMessage(cause));
        }
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accept, router]);

  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(tick);
  }, []);

  useEffect(() => {
    sfx.setMuted(!soundOn);
  }, [soundOn]);

  // Sound stays off until the player interacts, and never opens an AudioContext
  // before a real gesture (which is what triggers autoplay warnings).
  useEffect(() => {
    const unlock = () => sfx.unlock();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    if (terminal?.status !== "running") return;
    const poll = window.setInterval(() => {
      getCountdownTerminal()
        .then(accept)
        .catch((cause) => {
          if (isSessionLost(cause)) {
            router.replace("/cyber-escape?session=missing");
          }
        });
    }, 10_000);
    return () => window.clearInterval(poll);
  }, [accept, router, terminal?.status]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [lines]);

  // Typing should work as soon as the channel is live. Desktops get the caret
  // for free; touch devices keep their keyboard closed until the screen is tapped.
  useEffect(() => {
    if (loading || locked) return;
    if (window.matchMedia("(pointer: fine)").matches) {
      inputRef.current?.focus();
    }
  }, [loading, locked]);

  useEffect(() => {
    return () => {
      [impactTimer, glitchTimer, blastTimer, noticeTimer, brokenTimer, savedTimer].forEach((timer) => {
        if (timer.current) window.clearTimeout(timer.current);
      });
    };
  }, []);

  // Local clock is derived from the server's absolute remaining time, so polls
  // and penalties snap to the authoritative deadline instead of accumulating drift.
  const remaining =
    terminal?.status === "running" && deadline !== null
      ? Math.max(0, Math.ceil((deadline - now) / 1000))
      : (terminal?.remaining_seconds ?? 0);
  const critical = terminal?.status === "running" && remaining <= 120;

  // Do not wait for the 10s reconciliation poll when the clock hits zero: ask
  // PostgreSQL for the verdict as soon as the visual timer expires.
  useEffect(() => {
    if (terminal?.status !== "running") {
      timeoutHandled.current = false;
      return;
    }
    if (remaining > 0 || timeoutHandled.current) return;
    timeoutHandled.current = true;

    let cancelled = false;
    let retry: number | null = null;

    const check = () => {
      getCountdownTerminal()
        .then((next) => {
          if (cancelled) return;
          accept(next);
          // The authoritative deadline has up to one second of truncation left,
          // so the first read at 00:00 can still say "running". Keep asking.
          if (next.status === "running") {
            retry = window.setTimeout(check, 650);
          } else {
            timeoutHandled.current = false;
          }
        })
        .catch(() => {
          if (!cancelled) timeoutHandled.current = false;
        });
    };

    check();
    return () => {
      cancelled = true;
      if (retry) window.clearTimeout(retry);
    };
  }, [accept, remaining, terminal?.status]);

  useEffect(() => {
    if (terminal?.status !== "running" || remaining > 60 || remaining <= 0) {
      lastBeep.current = null;
      return;
    }
    if (lastBeep.current === remaining) return;
    lastBeep.current = remaining;
    sfx.beep(remaining <= 10);
  }, [remaining, terminal?.status]);

  async function run(raw: string) {
    const value = raw.trim();
    if (!value || busy || terminal?.solved || terminal?.destroyed) return;
    setError(null);
    setBusy(true);
    setLines((current) => [
      ...current,
      { id: nextId.current++, text: `analyst@nexa:~$ ${value}`, tone: "echo" },
    ]);
    if (value === "clear") {
      setLines([]);
      setCommand("");
      setBusy(false);
      return;
    }
    setHistory((current) => [value, ...current].slice(0, 40));
    setHistoryIndex(-1);
    try {
      const next = await sendCountdownCommand(value);
      setCommand("");
      accept(next);
      if (next.solved) {
        setZ3r0("...how did you know about Moxie?");
      }
    } catch (cause) {
      if (isSessionLost(cause)) {
        router.replace("/cyber-escape?session=missing");
        return;
      }
      setError(errorMessage(cause));
      setLines((current) => [
        ...current,
        { id: nextId.current++, text: `uplink: ${errorMessage(cause)}`, tone: "alarm" },
      ]);
    } finally {
      setBusy(false);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }

  async function restart() {
    setBusy(true);
    try {
      await restartSession();
      setLines(INTRO);
      setTerminal(null);
      terminalRef.current = null;
      setZ3r0("New session. Same ending.");
      setLesson(null);
      setError(null);
      const next = await getCountdownTerminal();
      accept(next);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  function onScreenPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement;
    if (target.closest("input, button, a, select, textarea, label")) return;
    // Pointer-down defaults would move focus back to <body> after we focus the
    // prompt, so the terminal would accept the click but swallow the typing.
    event.preventDefault();
    focusTerminal();
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      const next = Math.min(historyIndex + 1, history.length - 1);
      const entry = history[next];
      if (next >= 0 && entry !== undefined) {
        setHistoryIndex(next);
        setCommand(entry);
      }
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = historyIndex - 1;
      setHistoryIndex(next);
      setCommand(next >= 0 ? (history[next] ?? "") : "");
    }
  }

  if (guard.phase !== "ready") {
    return <GuardScreen state={guard}>{null}</GuardScreen>;
  }

  if (locked) {
    return (
      <div className={styles.page}>
        <SystemHeader
          left={
            <>
              <BackLink />
              <HeaderDivider />
              <span className={common.eyebrowAmber}>MISSION 03 // STOP THE COUNTDOWN</span>
            </>
          }
          right={<Pill tone="red">NEXA-OS SEALED</Pill>}
        />
        <main className={styles.lockedMain}>
          <section className={`${common.panel} ${styles.lockedPanel}`}>
            <Feedback tone="error" title="TERMINAL ACCESS DENIED">
              The NEXA-OS incident channel remains sealed until the intercepted
              note and its supplementary exhibit are verified.
            </Feedback>
            <p className={common.copyMuted}>
              Backend progression controls this lock. Return to the Operations
              Room and finish Mission 02.
            </p>
            <LinkButton href="/cyber-escape/mission" icon="arrow-left">
              RETURN TO OPS ROOM
            </LinkButton>
          </section>
        </main>
        <SystemFooter left="NEXA-03 // ACCESS DENIED" right="PUZZLE_LOCKED" />
      </div>
    );
  }

  return (
    <div
      className={`${styles.page} ${critical ? styles.pageCritical : ""} ${
        impact ? styles.pageImpact : ""
      }`}
    >
      <div className={styles.alarmWash} aria-hidden="true" />

      {blast ? (
        <div key={blastKey} className={styles.blast} role="presentation" aria-hidden="true">
          <span className={styles.blastFlash} />
          <span className={styles.blastFire} />
          <span className={styles.blastRing} />
          <span className={styles.blastSmoke} />
          <span className={styles.blastCut} />
          <div className={styles.embers}>
            {EMBERS.map((ember, index) => (
              <span
                key={index}
                style={
                  {
                    "--tx": `${ember.x}px`,
                    "--ty": `${ember.y}px`,
                    "--delay": `${ember.delay}ms`,
                    "--size": `${ember.size}px`,
                  } as CSSProperties
                }
              />
            ))}
          </div>
        </div>
      ) : null}

      <SystemHeader
        left={
          <>
            <BackLink />
            <HeaderDivider />
            <span className={common.eyebrowAmber}>MISSION 03 // STOP THE COUNTDOWN</span>
          </>
        }
        right={
          <>
            <Pill tone={terminal?.status === "saved" ? "green" : "red"}>
              {terminal?.status === "saved"
                ? "SYSTEM SAVED"
                : terminal?.status === "destroyed"
                  ? "SYSTEM DESTROYED"
                  : "SELF-DESTRUCT ARMED"}
            </Pill>
          </>
        }
      />

      {savedPulse ? (
        <div key={savedKey} className={styles.saved} aria-hidden="true">
          <span className={styles.savedWash} />
          <span className={styles.savedStamp}>SEQUENCE HALTED</span>
        </div>
      ) : null}

      {notice ? (
        <div key={notice.key} className={styles.penaltyNotice} role="status">
          <strong>−{notice.seconds}s</strong>
          <span>TIME PENALTY</span>
        </div>
      ) : null}

      <main className={styles.main}>
        <section
          className={`${styles.clockBar} ${critical ? styles.clockBarCritical : ""}`}
          aria-label="Self-destruct countdown"
        >
          <div className={styles.clockLabel}>
            <span>SELF-DESTRUCT</span>
            <em>
              {terminal?.status === "saved"
                ? "SEQUENCE HALTED"
                : terminal?.status === "destroyed"
                  ? "DETONATED"
                  : critical
                    ? "FINAL WINDOW"
                    : "NEXA-OS // 12 MINUTE WINDOW"}
            </em>
          </div>

          <div className={styles.clockDigits} role="timer" aria-live="off">
            {clock(remaining)
              .split("")
              .map((character, index) =>
                character === ":" ? (
                  <span key={`colon-${index}`} className={styles.colon}>
                    :
                  </span>
                ) : (
                  <span key={`${index}-${character}`} className={styles.digit}>
                    {character}
                  </span>
                ),
              )}
          </div>

          <div className={styles.clockMeter}>
            <span style={{ width: `${Math.max(0, Math.min(100, (remaining / 720) * 100))}%` }} />
          </div>

          <button
            type="button"
            className={styles.soundToggle}
            onClick={() => setSoundOn((value) => !value)}
            aria-pressed={soundOn}
            title={soundOn ? "Mute sound" : "Enable sound"}
          >
            <Icon name={soundOn ? "radio" : "power"} size={13} />
            <span>{soundOn ? "SND" : "MUTE"}</span>
          </button>
        </section>

        <div className={styles.workspace}>
          <div className={styles.crtColumn}>
            <CrtMonitor
              topLeft="NEXA-OS v1.987 // ROOT SHELL"
              topRight="TTY0 // 80x24"
              critical={critical}
              broken={broken}
              solved={terminal?.solved}
              destroyed={terminal?.destroyed}
              onScreenPointerDown={onScreenPointerDown}
              footer={
                <div className={styles.quickBar} aria-label="Command shortcuts">
                  {QUICK_COMMANDS.map((quick) => (
                    <button
                      key={quick.command}
                      type="button"
                      className={styles.key}
                      onClick={() => void run(quick.command)}
                      disabled={busy || terminal?.solved || terminal?.destroyed}
                      title={`Run ${quick.command}`}
                    >
                      <Icon name={quick.icon} size={12} />
                      <span>{quick.label}</span>
                    </button>
                  ))}
                </div>
              }
            >
              {loading ? (
                <div className={styles.bootScreen}>
                  <span className={styles.bootCursor} aria-hidden="true" />
                  <p className={styles.dim}>ESTABLISHING CHANNEL...</p>
                </div>
              ) : (
                <>
                  <div
                    className={`${styles.terminalBody} ${glitch ? styles.terminalGlitch : ""}`}
                    ref={scrollRef}
                    aria-live="polite"
                  >
                    {lines.map((line) => (
                      <p key={line.id} className={styles[line.tone ?? "dim"]}>
                        {line.text}
                      </p>
                    ))}
                    {terminal?.status === "running" ? (
                      <form
                        className={styles.inlinePrompt}
                        onSubmit={(event) => {
                          event.preventDefault();
                          void run(command);
                        }}
                      >
                        <label htmlFor="nexa-command" className={styles.srOnly}>
                          Terminal command
                        </label>
                        <span className={styles.prompt} aria-hidden="true">
                          analyst@nexa:~$
                        </span>
                        <input
                          id="nexa-command"
                          ref={inputRef}
                          value={command}
                          onChange={(event) => setCommand(event.target.value)}
                          onKeyDown={onKeyDown}
                          className={styles.inlineInput}
                          style={{ width: `${Math.max(10, command.length + 1)}ch` }}
                          autoComplete="off"
                          autoCapitalize="off"
                          spellCheck={false}
                          maxLength={200}
                          placeholder={busy ? "transmitting..." : "type help"}
                        />
                        {command.length === 0 ? (
                          <span className={styles.terminalCursor} aria-hidden="true" />
                        ) : null}
                        <kbd className={styles.enterKey} aria-hidden="true">
                          ↵
                        </kbd>
                      </form>
                    ) : null}
                  </div>
                </>
              )}
            </CrtMonitor>
            <p className={styles.tip}>
              CLICK THE SCREEN AND TYPE — <kbd>HELP</kbd> LISTS COMMANDS
            </p>
          </div>

          <aside className={styles.side}>
            <BombDevice
              remaining={remaining}
              status={terminal?.status ?? "running"}
              stage={terminal?.stage ?? 1}
              penaltyCount={terminal?.penalty_count ?? 0}
              penaltiesSeconds={terminal?.penalties_seconds ?? 0}
              hintsUsed={terminal?.hints_used.length ?? 0}
              hintsTotal={4}
            />

            <section className={styles.stageCard} aria-label="Incident stages">
              <h2 className={styles.cardTitle}>CONTAINMENT SEQUENCE</h2>
              <ol className={styles.stageList}>
                {STAGES.map((stage) => {
                  const finished = (terminal?.stage ?? 1) > stage.number || terminal?.solved;
                  const active = (terminal?.stage ?? 1) === stage.number && !terminal?.solved;
                  return (
                    <li
                      key={stage.number}
                      className={`${styles.stageItem} ${finished ? styles.stageDone : ""} ${
                        active ? styles.stageActive : ""
                      }`}
                    >
                      <span className={styles.stageNum}>0{stage.number}</span>
                      <span className={styles.stageLabel}>{stage.label}</span>
                      <span className={styles.stageCode}>
                        {finished ? "VERIFIED" : active ? "ACTIVE" : "PENDING"}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </section>

            <section className={styles.comms}>
              <div className={styles.commsTop}>
                <span>Z3R0 // UNAUTHORIZED CHANNEL</span>
                <span className={styles.liveDot} aria-hidden="true" />
              </div>
              <div className={styles.z3r0}>
                <span className={styles.z3r0Avatar} aria-hidden="true">
                  Z3
                </span>
                <p>{z3r0}</p>
              </div>
              <div className={styles.commsMeta}>
                <span>THREAT: ACTIVE</span>
                <span>HOST: NEXA-OS</span>
              </div>
            </section>

            <section className={styles.telemetry}>
              <h2>LIVE TELEMETRY</h2>
              <dl>
                <div>
                  <dt>ATTACKER IP</dt>
                  <dd>{terminal?.attacker_blocked ? "CONTAINED" : "203.0.113.66"}</dd>
                </div>
                <div>
                  <dt>PAYLOAD</dt>
                  <dd>{terminal?.process_alive ? "RUNNING" : "TERMINATED"}</dd>
                </div>
                <div>
                  <dt>PERSISTENCE</dt>
                  <dd>{terminal?.cron_removed ? "REMOVED" : "CRON ACTIVE"}</dd>
                </div>
                <div>
                  <dt>DISARM LOCK</dt>
                  <dd>{terminal?.stage === 4 || terminal?.solved ? "EXPOSED" : "SEALED"}</dd>
                </div>
              </dl>
              {terminal?.restart_seconds !== null && terminal?.restart_seconds !== undefined ? (
                <p className={styles.restart}>
                  RESTART WINDOW: {terminal.restart_seconds}s
                </p>
              ) : null}
            </section>

            {lesson ? (
              <section className={styles.lesson}>
                <span>FIELD LESSON</span>
                <p>{lesson}</p>
              </section>
            ) : null}

            {error ? (
              <Feedback tone="error" title="COMMAND UPLINK FAILED">
                {error}
              </Feedback>
            ) : null}
          </aside>
        </div>

        {terminal?.solved ? (
          <section className={`${styles.report} ce-stamp`}>
            <div className={styles.reportHead}>
              <div>
                <span className={common.eyebrowGreen}>NEXA-OS // INCIDENT CLOSED</span>
                <h2 className={common.headlineLg}>SYSTEM SAVED</h2>
              </div>
              <div className={styles.scoreBlock}>
                <span>FINAL SCORE</span>
                <strong>{terminal.total_score ?? "—"}</strong>
              </div>
            </div>
            <pre className={styles.reportBody}>{terminal.incident_report.join("\n")}</pre>
            <div className={styles.reportActions}>
              <LinkButton href="/cyber-escape/debrief" icon="arrow-right">
                GENERATE FINAL DEBRIEF
              </LinkButton>
              <span className={styles.reportMeta}>
                AWARDED {terminal.points_awarded ?? 0} POINTS // SERVER CONFIRMED
              </span>
            </div>
          </section>
        ) : null}

        {terminal?.destroyed ? (
          <section className={`${styles.destroyed} ce-stamp`} role="alert">
            <span className={styles.glitchTitle} data-text="SYSTEM DESTROYED">
              SYSTEM DESTROYED
            </span>
            <p>
              The countdown reached zero. This run is permanently recorded as a
              failure. No points were awarded.
            </p>
            <Button icon="replay" onClick={() => void restart()} disabled={busy}>
              {busy ? "REINITIALIZING..." : "START A NEW RUN"}
            </Button>
          </section>
        ) : null}
      </main>

      <SystemFooter
        left="NEXA-03 // AUTHORITATIVE CLOCK: POSTGRESQL"
        right="TERMINAL IS A SIMULATION // NO HOST COMMANDS EXECUTED"
      />
    </div>
  );
}
