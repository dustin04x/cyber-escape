"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { errorMessage, isSessionLost } from "../api/client";
import { getCountdownTerminal, getDebrief, restartSession } from "../api/endpoints";
import type { CountdownState, Debrief } from "../api/schemas";
import { Button, LinkButton } from "../components/Button";
import { Feedback } from "../components/Feedback";
import { GuardScreen } from "../components/GuardScreen";
import {
  BrandMark,
  HeaderDivider,
  SystemFooter,
  SystemHeader,
} from "../components/SystemHeader";
import { MISSIONS } from "../content/missions";
import { useSessionGuard } from "../state/useSessionGuard";
import common from "../styles/common.module.css";
import styles from "../styles/debrief.module.css";

function formatTimestamp(value: string | null): string {
  if (!value) {
    return "—";
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return parsed.toISOString().replace("T", " ").slice(0, 19) + "Z";
}

export function DebriefScreen() {
  const guard = useSessionGuard();
  const router = useRouter();

  const [debrief, setDebrief] = useState<Debrief | null>(null);
  const [countdown, setCountdown] = useState<CountdownState | null>(null);
  const [debriefError, setDebriefError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [restarting, setRestarting] = useState(false);
  const [restartError, setRestartError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getDebrief()
      .then((data) => {
        if (active) {
          setDebrief(data);
          setLoading(false);
          getCountdownTerminal()
            .then((run) => {
              if (active) setCountdown(run);
            })
            .catch(() => undefined);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setDebriefError(errorMessage(cause));
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function restart() {
    setRestarting(true);
    setRestartError(null);
    try {
      await restartSession();
      router.push("/cyber-escape/briefing");
    } catch (cause) {
      if (isSessionLost(cause)) {
        router.replace("/cyber-escape?session=missing");
        return;
      }
      setRestartError(errorMessage(cause));
      setRestarting(false);
    }
  }

  if (guard.phase !== "ready") {
    return <GuardScreen state={guard}>{null}</GuardScreen>;
  }

  const session = guard.session;

  return (
    <div className={common.room}>
      <SystemHeader
        left={
          <>
            <span
              aria-hidden="true"
              style={{
                display: "inline-block",
                width: 10,
                height: 10,
                background: debrief ? "var(--color-accent-secondary)" : "var(--color-border)",
              }}
            />
            <BrandMark>OPERATION: BLACKOUT // DEBRIEF</BrandMark>
          </>
        }
        right={
          <>
            <HeaderDivider />
            <span className={common.eyebrow}>
              CONTAINMENT STATUS:{" "}
              {debrief ? "SECURED" : loading ? "AWAITING TELEMETRY" : "SEALED"}
            </span>
          </>
        }
      />

      <main className={`${styles.main} ${debrief ? styles.mainResolved : ""}`}>
        <div className={styles.shutdownSweep} aria-hidden="true" />
        <section className={`${common.panel} ${styles.summary} ce-enter`}>
          <div className={styles.intro}>
            <span className={`${common.eyebrow} ${common.eyebrowGreen}`}>
              AFTER-ACTION INTELLIGENCE DEBRIEF
            </span>
            <h1 className={`${common.display} ${styles.title}`}>
              {debrief ? "INCIDENT CONTAINED" : "DEBRIEF SEALED"}
            </h1>
            <p className={common.copy} style={{ marginTop: 12 }}>
              {debrief
                ? "Final scoring and the verified resolution timeline were produced by the Rust command service from the persisted guest session."
                : loading
                  ? "Reading the verified resolution timeline from Command."
                  : "Command has not released a debrief for this session. Complete all three vectors to unlock the final record."}
            </p>
          </div>

          <div className={styles.timeline}>
            <h2 className={`${common.titleMd}`} style={{ color: "var(--color-accent-primary)" }}>
              RESOLUTION TIMELINE
            </h2>
            {MISSIONS.map((mission) => {
              const record = debrief?.puzzles.find(
                (puzzle) => puzzle.slug === mission.slug,
              );
              return (
                <div key={mission.slug} className={styles.timelineRow}>
                  <div>
                    <span className={`${common.eyebrow} ${common.eyebrowGreen}`}>
                      MISSION {mission.number} // {mission.discipline}
                    </span>
                    <p className={`${common.titleMd} ${styles.timelineTitle}`}>
                      {mission.title}
                    </p>
                    {record ? (
                      <span className={styles.sealed}>
                        {record.awarded_points} PTS · {record.wrong_attempts} WRONG
                        · {record.hints_used.length} HINTS
                      </span>
                    ) : null}
                  </div>
                  <span
                    className={styles.sealed}
                    style={
                      record?.state === "solved"
                        ? { color: "var(--color-accent-secondary)" }
                        : undefined
                    }
                  >
                    {record?.state === "solved"
                      ? `CLEARED ${formatTimestamp(record.solved_at)}`
                      : loading
                        ? "AWAITING TELEMETRY"
                        : "NOT CLEARED"}
                  </span>
                </div>
              );
            })}
          </div>

          {debriefError ? (
            <Feedback tone="notice" title="DEBRIEF RECORD SEALED">
              {debriefError}
            </Feedback>
          ) : null}

          {debrief ? (
            <Feedback tone="success" title="DEBRIEF RECEIVED">
              Verified records loaded from Command. Completed{" "}
              {formatTimestamp(debrief.completed_at)}.
            </Feedback>
          ) : null}
        </section>

        <aside className={`${common.paper} ${styles.dossier} ce-enter`}>
          <div className={common.stackMd}>
            <div className={common.paperHeaderRow}>
              <span className={common.eyebrowPaper}>DEBRIEF RECORD // OB-99</span>
              <span className={common.monoSmall}>
                {debrief ? "FILED" : "UNVERIFIED UNTIL FILED"}
              </span>
            </div>

            <div>
              <h2 className={common.headlineMd}>OPERATIVE COMMENDATION</h2>
              <p className={common.paperCopy} style={{ marginTop: 4 }}>
                {debrief
                  ? "The kill chain is closed and the final score is recorded against this guest session."
                  : "Final commendation and rating are released only after all three vectors are validated."}
              </p>
            </div>

            <dl className={styles.stats}>
              <div className={styles.statRow}>
                <dt>MISSIONS CLEARED:</dt>
                <dd>{debrief ? `${debrief.completed_puzzles} / 3` : "— / 3"}</dd>
              </div>
              <div className={styles.statRow}>
                <dt>TOTAL SCORE:</dt>
                <dd>{debrief?.total ?? "—"}</dd>
              </div>
              <div className={styles.statRow}>
                <dt>TIME BONUS:</dt>
                <dd>{debrief?.time_bonus ?? "—"}</dd>
              </div>
              <div className={styles.statRow}>
                <dt>WRONG ATTEMPTS:</dt>
                <dd>{debrief?.wrong_attempts ?? "—"}</dd>
              </div>
              <div className={styles.statRow}>
                <dt>NEXA-OS DISARM TIME:</dt>
                <dd>
                  {countdown
                    ? `${Math.floor(countdown.elapsed_seconds / 60)}m ${countdown.elapsed_seconds % 60}s`
                    : "—"}
                </dd>
              </div>
              <div className={styles.statRow}>
                <dt>COUNTDOWN PENALTIES:</dt>
                <dd>
                  {countdown
                    ? `${countdown.penalty_count} ACTIONS / ${countdown.penalties_seconds}s`
                    : "—"}
                </dd>
              </div>
              <div className={styles.statRow}>
                <dt>TERMINAL STATE:</dt>
                <dd>{countdown?.status === "saved" ? "SYSTEM SAVED" : "—"}</dd>
              </div>
              <div className={styles.statRow}>
                <dt>HINT PENALTY:</dt>
                <dd>{debrief?.hint_penalty ?? "—"}</dd>
              </div>
              <div className={styles.statRow}>
                <dt>RATING:</dt>
                <dd>{debrief?.rating ?? "PENDING"}</dd>
              </div>
              <div className={styles.statRow}>
                <dt>SESSION STATUS:</dt>
                <dd>{session.status.toUpperCase()}</dd>
              </div>
              <div className={styles.statRow}>
                <dt>COMPLETED:</dt>
                <dd>{formatTimestamp(debrief?.completed_at ?? null)}</dd>
              </div>
            </dl>
          </div>

          <div className={styles.actions}>
            <LinkButton
              href="/cyber-escape/mission"
              variant="olive"
              icon="arrow-left"
              wide
            >
              RETURN TO OPS ROOM
            </LinkButton>
            <Button icon="replay" onClick={restart} disabled={restarting} wide>
              {restarting ? "REINITIALIZING..." : "REINITIALIZE SIMULATION"}
            </Button>
            {restartError ? (
              <Feedback tone="error" title="RESTART FAILED">
                {restartError}
              </Feedback>
            ) : null}
          </div>
        </aside>
      </main>

      <SystemFooter
        left="VERIDIAN MARITIME LOGISTICS // OPERATION: BLACKOUT ARCHIVED"
        right={`SESSION: ${session.status.toUpperCase()}`}
      />
    </div>
  );
}
