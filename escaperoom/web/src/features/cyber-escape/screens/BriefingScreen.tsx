"use client";

import Link from "next/link";
import { MISSIONS } from "../content/missions";
import { progressFor, useSessionGuard } from "../state/useSessionGuard";
import { LinkButton } from "../components/Button";
import { Feedback, Pill } from "../components/Feedback";
import { GuardScreen } from "../components/GuardScreen";
import {
  BrandMark,
  Classification,
  HeaderDivider,
  SystemFooter,
  SystemHeader,
} from "../components/SystemHeader";
import common from "../styles/common.module.css";
import styles from "../styles/briefing.module.css";

export function BriefingScreen() {
  const guard = useSessionGuard();

  if (guard.phase !== "ready") {
    return <GuardScreen state={guard}>{null}</GuardScreen>;
  }

  const session = guard.session;
  const cleared = session.progress.filter((entry) => entry.state === "solved").length;

  return (
    <div style={{ display: "flex", minHeight: "100vh", flexDirection: "column" }}>
      <SystemHeader
        left={
          <>
            <BrandMark>OPERATION: BLACKOUT</BrandMark>
            <HeaderDivider />
            <Classification>TOP SECRET // ACTIVE INCIDENT</Classification>
          </>
        }
        right={
          <>
            <span className={common.monoSmall}>
              ANALYST: <strong>J.FORENSICS-04</strong>
            </span>
            <Pill tone="amber">BRIEFING STAGE</Pill>
          </>
        }
      />

      <main className={styles.main}>
        <section className={`${common.paper} ${styles.dossier} ce-enter`}>
          <div className={common.paperHeaderRow}>
            <div>
              <span className={common.eyebrowPaper}>
                VERIDIAN MARITIME LOGISTICS // INTERNAL INTELLIGENCE
              </span>
              <h1 className={`${common.headlineLg} ${styles.dossierTitle}`}>
                INCIDENT DOSSIER: BLACKOUT
              </h1>
            </div>
            <span className={common.stamp}>CLASSIFIED</span>
          </div>
          <hr className={common.rule} />

          <div className={common.stackMd}>
            <span className={common.stamp}>CLASSIFIED // NOFORN</span>
            <h2 className={`${common.titleMd} ${styles.sectionTitle}`}>
              01. SITUATION SUMMARY
            </h2>
            <p className={common.paperCopy}>
              At{" "}
              <span className={`${common.mono} ${common.tabular}`}>
                <strong>03:12:00 UTC</strong>
              </span>
              , the berth-scheduling system went dark: cranes idle, containers
              misrouted. The bastion host recorded a credential relay across{" "}
              <span className={common.mono}>
                <strong>bastion-01</strong>
              </span>
              . Shortly after, the forensic image of the compromised service
              account yielded an encoded note, and anomalous requests were logged
              against the NEXA-OS incident terminal.
            </p>
            <p className={common.paperCopy}>
              Senior analysts are locked in containment sector 01. You have been
              granted provisional terminal access inside the underground
              operations room to investigate all three vectors and transmit
              verified findings to Command.
            </p>
            <span className={common.redacted} style={{ padding: "2px 8px" }} />
            <span className={common.redacted} style={{ padding: "2px 16px" }} />
            <span className={common.redacted} style={{ padding: "2px 24px" }} />
            <p className={common.paperCopy} style={{ marginTop: 8 }}>
              Source attribution remains provisional pending vector 02
              confirmation.
            </p>
          </div>

          <div className={common.stackSm}>
            <h2 className={`${common.titleMd} ${styles.sectionTitle}`}>
              02. RULES OF ENGAGEMENT
            </h2>
            <ul className={styles.rules}>
              <li>[1] Inspect raw evidence directly — do not rely on unverified telemetry summaries.</li>
              <li>[2] All findings are validated server-side against live incident records.</li>
              <li>[3] Complete the available vectors before requesting the final containment debrief.</li>
            </ul>
          </div>
        </section>

        <aside className={`${common.panel} ${styles.chain} ce-enter`}>
          <div className={common.headerRow}>
            <h2 className={`${common.headlineMd}`} style={{ color: "var(--color-accent-primary)" }}>
              ASSIGNED INVESTIGATIONS
            </h2>
            <span className={`${common.monoSmall} ${common.eyebrowGreen}`}>
              {cleared} / {MISSIONS.length} CLEARED
            </span>
          </div>

          <div className={styles.missionList}>
            {MISSIONS.map((mission) => {
              const progress = progressFor(session, mission.slug);
              const locked = progress?.state === "locked" || !progress;
              const solved = progress?.state === "solved";
              const body = (
                <>
                  <div className={styles.missionTop}>
                    <span className={styles.missionDiscipline}>
                      MISSION {mission.number} // {mission.discipline}
                    </span>
                    <Pill
                      tone={
                        locked
                          ? "default"
                          : solved
                            ? "green"
                            : mission.tone === "green"
                              ? "green"
                              : mission.tone === "amber"
                                ? "amber"
                                : "red"
                      }
                    >
                      {locked ? "LOCKED" : solved ? "CLEARED" : "ACTIVE"}
                    </Pill>
                  </div>
                  <h3 className={common.titleMd}>{mission.title}</h3>
                  <p className={styles.missionBlurb}>
                    {locked
                      ? "Clear the preceding vector to release this exhibit."
                      : mission.blurb}
                  </p>
                </>
              );
              return locked ? (
                <div
                  key={mission.slug}
                  className={`${styles.mission} ${styles[mission.tone]}`}
                  aria-disabled="true"
                  style={{ opacity: 0.55 }}
                >
                  {body}
                </div>
              ) : (
                <Link
                  key={mission.slug}
                  href={mission.href}
                  className={`${styles.mission} ${styles[mission.tone]}`}
                >
                  {body}
                </Link>
              );
            })}
          </div>

          <div className={styles.chainFooter}>
            <span className={common.monoSmall}>CLEARANCE ACKNOWLEDGED</span>
            <LinkButton href="/cyber-escape/mission" icon="arrow-right">
              ENTER OPS ROOM
            </LinkButton>
          </div>

          <Feedback tone="notice" title="SERVER-AUTHORITATIVE VALIDATION">
            Answers and scoring are handled by the Rust command service. Mission
            progress is never inferred from browser state.
          </Feedback>
        </aside>
      </main>

      <SystemFooter
        left="BRIEFING COMPLETE // PROCEED TO OPERATIONS ROOM"
        right={`SESSION: ${session.status.toUpperCase()} // GUEST CLEARANCE`}
      />
    </div>
  );
}
