"use client";

import Image from "next/image";
import Link from "next/link";
import { MISSIONS } from "../content/missions";
import { progressFor, useSessionGuard } from "../state/useSessionGuard";
import { Pill } from "../components/Feedback";
import { GuardScreen } from "../components/GuardScreen";
import { SurveillanceHero } from "../components/SurveillanceHero";
import { Icon } from "../components/Icon";
import {
  BrandMark,
  HeaderDivider,
  SystemFooter,
  SystemHeader,
} from "../components/SystemHeader";
import common from "../styles/common.module.css";
import styles from "../styles/ops.module.css";

function toneClasses(tone: "green" | "amber" | "red") {
  const terminalAccent =
    tone === "amber"
      ? styles.cardTerminalAmber
      : tone === "red"
        ? styles.cardTerminalRed
        : "";
  const dotAccent =
    tone === "amber"
      ? styles.statusDotAmber
      : tone === "red"
        ? styles.statusDotRed
        : "";
  const footerAccent =
    tone === "amber"
      ? styles.cardFooterAmber
      : tone === "red"
        ? styles.cardFooterRed
        : "";

  return {
    card: tone === "green" ? styles.cardGreen : tone === "amber" ? styles.cardAmber : styles.cardRed,
    terminal: `${styles.cardTerminal} ${terminalAccent}`,
    dot: `${styles.statusDot} ${dotAccent}`,
    footer: `${styles.cardFooter} ${footerAccent}`,
  };
}

export function OpsRoomScreen() {
  const guard = useSessionGuard();

  if (guard.phase !== "ready") {
    return <GuardScreen state={guard}>{null}</GuardScreen>;
  }

  const session = guard.session;
  const cleared = session.progress.filter((entry) => entry.state === "solved").length;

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
                background: "var(--color-status-error)",
              }}
            />
            <BrandMark>SECTOR 04 // OPERATIONS ROOM</BrandMark>
            <HeaderDivider />
            <span className={common.eyebrowGreen}>
              TERMINALS: {cleared}/03 CLEARED
            </span>
          </>
        }
        right={
          <nav aria-label="Mission quick-jump" className={styles.nav}>
            <span className={`${styles.navItem} ${styles.navActive}`}>OPS ROOM</span>
            {MISSIONS.map((mission) => {
              const progress = progressFor(session, mission.slug);
              if (!progress || progress.state === "locked") {
                return (
                  <span
                    key={mission.slug}
                    className={styles.navItem}
                    aria-disabled="true"
                    style={{ opacity: 0.45 }}
                  >
                    M{mission.number}: LOCKED
                  </span>
                );
              }
              return (
                <Link key={mission.slug} href={mission.href} className={styles.navItem}>
                  M{mission.number}: {mission.shortDiscipline}
                </Link>
              );
            })}
          </nav>
        }
      />

      <main className={styles.main}>
        <div className="ce-enter">
          <SurveillanceHero />
        </div>

        <section className={styles.stations}>
          <div className={styles.stationColumn}>
            {MISSIONS.map((mission) => {
              const tone = toneClasses(mission.tone);
              const progress = progressFor(session, mission.slug);
              const locked = progress?.state === "locked" || !progress;
              const solved = progress?.state === "solved";
              const body = (
                <>
                  <div>
                    <div className={styles.cardTop}>
                      <span className={tone.terminal}>
                        {mission.terminal} // {mission.shortDiscipline}
                      </span>
                      <span className={tone.dot} aria-hidden="true" />
                    </div>
                    <h2 className={`${common.titleLg} ${styles.cardTitle}`}>
                      {mission.title}
                    </h2>
                    <p className={styles.cardBlurb}>
                      {locked
                        ? "Terminal sealed until the preceding vector is verified."
                        : mission.blurb}
                    </p>
                  </div>
                  <div className={tone.footer}>
                    <span>
                      {locked
                        ? "ACCESS LOCKED"
                        : solved
                          ? "REVIEW EVIDENCE"
                          : "ACCESS TERMINAL"}
                    </span>
                    <Icon name={locked ? "lock" : "arrow-right"} size={15} />
                  </div>
                </>
              );
              return locked ? (
                <div
                  key={mission.slug}
                  className={`${styles.card} ${tone.card}`}
                  aria-disabled="true"
                  style={{ opacity: 0.55 }}
                >
                  {body}
                </div>
              ) : (
                <Link
                  key={mission.slug}
                  href={mission.href}
                  className={`${styles.card} ${tone.card}`}
                >
                  {body}
                </Link>
              );
            })}
          </div>

          <aside className={styles.aside}>
            <div className={styles.cctv}>
              <div className={styles.cctvTop}>
                <span className={styles.cctvLabel}>
                  CCTV-02 // SERVER CORRIDOR
                </span>
                <span className={styles.rec}>REC</span>
              </div>
              <div className={styles.cctvFrame}>
                <Image
                  src="/assets/corridor.jpg"
                  alt="Monochrome security feed of an underground server corridor"
                  fill
                  sizes="(max-width: 1100px) 100vw, 400px"
                />
                <div className="ce-scanlines" />
              </div>
              <p className={styles.cctvNote}>
                Motion sensors nominal. Blast door sealed.
              </p>
            </div>

            <Link
              href="/cyber-escape/briefing"
              className={`${common.paper} ${styles.dossier}`}
            >
              <div>
                <span className={common.eyebrowPaper}>PHYSICAL DOSSIER</span>
                <p className={styles.dossierTitle}>INCIDENT BRIEFING #VML-00</p>
              </div>
              <Icon name="folder" size={24} />
            </Link>

            <div className={styles.cctvTop}>
              <span className={common.monoSmall}>
                SESSION: {session.status.toUpperCase()} · {cleared}/3 CLEARED
              </span>
              <Pill tone="green">COOKIE SESSION</Pill>
            </div>
          </aside>
        </section>
      </main>

      <SystemFooter
        left="PROGRESS: SERVER-AUTHORITATIVE // NO LOCAL GUESSING"
        right="TRANSPORT: SAME-ORIGIN PROXY // VML-INT"
      />
    </div>
  );
}
