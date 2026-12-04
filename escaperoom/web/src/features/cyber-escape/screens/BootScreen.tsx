"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { errorMessage, isSessionLost } from "../api/client";
import { createSession, getSession } from "../api/endpoints";
import { Button } from "../components/Button";
import { Feedback } from "../components/Feedback";
import {
  BackLink,
  Classification,
  HeaderDivider,
  SystemFooter,
  SystemHeader,
} from "../components/SystemHeader";
import common from "../styles/common.module.css";
import styles from "../styles/boot.module.css";

type SessionProbe = "checking" | "none" | "existing";

export function BootScreen({ sessionMissing }: { sessionMissing: boolean }) {
  const router = useRouter();
  const [probe, setProbe] = useState<SessionProbe>("checking");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [skipBoot, setSkipBoot] = useState(false);

  useEffect(() => {
    let active = true;
    getSession()
      .then(() => {
        if (active) {
          setProbe("existing");
        }
      })
      .catch((cause: unknown) => {
        if (!active) {
          return;
        }
        setProbe("none");
        if (!isSessionLost(cause)) {
          setError(errorMessage(cause));
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function enter() {
    setBusy(true);
    setError(null);
    try {
      if (probe !== "existing") {
        await createSession();
      }
      router.push("/cyber-escape/briefing");
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
    }
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.backdrop} aria-hidden="true">
        <Image
          src="/assets/boot.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
        />
        <div className={styles.overlay} />
        <div className="ce-scanlines" />
      </div>

      <SystemHeader
        sticky={false}
        left={
          <div className={styles.barGroup}>
            <BackLink href="/" label="MUSEUM" />
            <HeaderDivider />
            <span className={styles.alertDot} aria-hidden="true" />
            <Classification>CLASSIFICATION: TOP SECRET</Classification>
            <HeaderDivider />
            <span className={common.eyebrowAmber}>STATUS: ACTIVE INCIDENT</span>
          </div>
        }
        right={
          <div className={styles.barGroup}>
            <span className={common.eyebrow}>ORG: VERIDIAN MARITIME LOGISTICS</span>
            <HeaderDivider />
            <span className={`${common.eyebrow} ${common.tabular}`}>
              NODE: BUNKER-TERM-01
            </span>
          </div>
        }
      />

      <main className={styles.main}>
        <div className={styles.grid}>
          <section className={`${styles.terminal} ce-enter`}>
            <div className={common.stackMd}>
              <div className={styles.kernelRow}>
                <span className={styles.kernel}>VML-OS // KERNEL v4.19-SEC</span>
                <span className={styles.clock}>2026-03-14T01:12:03Z</span>
              </div>

              <div className={`${styles.bootLines} ${skipBoot ? styles.bootSkipped : ""}`}>
                <p>
                  &gt; MOUNTING ENCRYPTED VOLUME /dev/sda3 ...{" "}
                  <span className={styles.ok}>OK</span>
                </p>
                <p>
                  &gt; ESTABLISHING AIR-GAPPED UPLINK ...{" "}
                  <span className={styles.ok}>OK</span>
                </p>
                <p>
                  &gt; ALERT: PERIMETER ANOMALY ON{" "}
                  <span className={styles.alert}>bastion-01</span>
                </p>
                <p>
                  &gt; LOADING INCIDENT DOSSIER #VML-0314 ...{" "}
                  <span className={styles.ok}>OK</span>
                </p>
                <p>
                  &gt; AUTHORIZING FOR ANALYST J.FORENSICS-04 ...{" "}
                  <span className={styles.ok}>GRANTED</span>
                </p>
              </div>

              <button
                type="button"
                className={styles.skipBoot}
                onClick={() => setSkipBoot(true)}
                aria-label="Skip diagnostic animation"
              >
                {skipBoot ? "DIAGNOSTIC COMPLETE" : "SKIP DIAGNOSTIC >>"}
              </button>

              <div className={styles.bootJump}>
                <p className={styles.directive}>
                  DIRECTIVE // SINGLE-PLAYER CAMPAIGN
                </p>
                <h1 className={`${common.display} ${styles.title}`}>
                  OPERATION: BLACKOUT
                </h1>
                <p className={styles.copy}>
                  Suspicious outbound activity has compromised a Veridian
                  Maritime Logistics scheduling node. You are assigned as{" "}
                  <strong>Junior Digital-Forensics Analyst</strong>. Trace the
                  breach, decrypt the intercepted transmission, and stop the
                  NEXA-OS self-destruct before lockdown.
                </p>
              </div>
            </div>

            <div className={styles.readyRow}>
              <span className={styles.ready}>
                {probe === "existing"
                  ? "EXISTING SESSION DETECTED"
                  : probe === "checking"
                    ? "QUERYING SESSION..."
                    : "READY FOR ASSIGNMENT"}
                <span className="ce-cursor" aria-hidden="true" />
              </span>
              <Button
                icon="power"
                onClick={enter}
                disabled={busy || probe === "checking"}
              >
                {busy
                  ? "AUTHENTICATING ANALYST..."
                  : probe === "existing"
                    ? "RESUME OPERATION"
                    : "ENTER MISSION"}
              </Button>
            </div>

            {sessionMissing ? (
              <Feedback tone="notice" title="SESSION LOST">
                The previous investigation expired or was closed. Entering the
                mission will create a new guest session.
              </Feedback>
            ) : null}

            {error ? (
              <div className={styles.errorWrap}>
                <Feedback tone="error" title="UPLINK REFUSED">
                  {error}
                </Feedback>
                <span className={common.monoSmall}>
                  The Rust command service must be running and the guest session
                  store must be configured.
                </span>
              </div>
            ) : null}
          </section>

          <aside className={`${styles.slip} ${common.paper} ce-enter`}>
            <div className={common.stackMd}>
              <div className={styles.slipTop}>
                <span className={common.eyebrowPaper}>TOP SECRET // NOFORN</span>
                <span className={styles.slipRef}>REF: OB-00</span>
              </div>

              <div>
                <h2 className={common.titleLg}>
                  INCIDENT BRIEFING SLIP
                </h2>
                <p className={common.paperCopy}>
                  Facility Sector 04 has entered restricted containment. Three
                  interconnected security vectors require immediate forensic
                  verification.
                </p>
              </div>

              <dl className={common.metaList}>
                <div className={common.metaRow}>
                  <dt>ROLE:</dt>
                  <dd>JR. FORENSICS ANALYST</dd>
                </div>
                <div className={common.metaRow}>
                  <dt>CLEARANCE:</dt>
                  <dd>LEVEL 02 (PROVISIONAL)</dd>
                </div>
                <div className={common.metaRow}>
                  <dt>VECTORS:</dt>
                  <dd>03 ACTIVE MISSIONS</dd>
                </div>
              </dl>
            </div>

            <div className={styles.slipFooter}>
              <span>VML // INTERNAL SEC</span>
              <span>AUTH: REQUIRED</span>
            </div>
          </aside>
        </div>
      </main>

      <SystemFooter
        left="SYSTEM: SECURE ENCLAVE // CRT-00 STANDBY"
        right="PRESS [ENTER MISSION] TO INITIALIZE OPERATIONS BRIEFING"
      />
    </div>
  );
}
