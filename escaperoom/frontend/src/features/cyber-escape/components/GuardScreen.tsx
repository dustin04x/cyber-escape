"use client";

import type { ReactNode } from "react";
import { Button } from "./Button";
import { Feedback } from "./Feedback";
import { BrandMark, HeaderDivider, SystemFooter, SystemHeader } from "./SystemHeader";
import type { SessionGuardState } from "../state/useSessionGuard";
import styles from "../styles/guard.module.css";

export function GuardScreen({
  state,
  children,
}: {
  state: SessionGuardState;
  children: ReactNode;
}) {
  if (state.phase === "ready") {
    return <>{children}</>;
  }

  const title =
    state.phase === "loading"
      ? "RESOLVING GUEST SESSION"
      : state.phase === "redirecting"
        ? "SESSION LOST"
        : "UPLINK ERROR";

  return (
    <div className={styles.root}>
      <SystemHeader
        sticky={false}
        left={
          <>
            <BrandMark>OPERATION: BLACKOUT</BrandMark>
            <HeaderDivider />
            <span className={styles.barLabel}>SECURE ENCLAVE // STANDBY</span>
          </>
        }
      />
      <main className={styles.main}>
        <div className={`${styles.panel} ce-enter`}>
          <span className={styles.code}>AUTH // GUEST SESSION</span>
          <h1 className={styles.title}>{title}</h1>
          {state.phase === "loading" ? (
            <p className={styles.copy}>
              Verifying the HttpOnly session cookie against the command
              service.
              <span className="ce-cursor" aria-hidden="true" />
            </p>
          ) : null}
          {state.phase === "redirecting" ? (
            <p className={styles.copy}>
              The session is missing, expired, or no longer valid. Returning to
              the operations boot screen.
            </p>
          ) : null}
          {state.phase === "error" ? (
            <>
              <Feedback tone="error" title="SESSION CHECK FAILED">
                {state.message}
              </Feedback>
              <Button
                variant="olive"
                icon="replay"
                onClick={() => window.location.reload()}
              >
                RETRY UPLINK
              </Button>
            </>
          ) : null}
        </div>
      </main>
      <SystemFooter
        left="VERIDIAN MARITIME LOGISTICS // INTERNAL SECURITY"
        right="NO CLIENT-SIDE VALIDATION"
      />
    </div>
  );
}
