"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { errorMessage, isSessionLost } from "../api/client";
import { getPuzzle, submitBreachTrail } from "../api/endpoints";
import type { AttemptResult, PuzzleHint } from "../api/schemas";
import { Button, LinkButton } from "../components/Button";
import { HintPanel } from "../components/HintPanel";
import { Feedback, Pill } from "../components/Feedback";
import { Field } from "../components/Field";
import { GuardScreen } from "../components/GuardScreen";
import { Icon } from "../components/Icon";
import { LogViewer } from "../components/LogViewer";
import { MissionHero } from "../components/MissionHero";
import {
  BackLink,
  HeaderDivider,
  SystemFooter,
  SystemHeader,
} from "../components/SystemHeader";
import { useSessionGuard } from "../state/useSessionGuard";
import common from "../styles/common.module.css";
import styles from "../styles/mission.module.css";
import ui from "../styles/ui.module.css";

export function BreachTrailScreen() {
  const guard = useSessionGuard();
  const router = useRouter();
  const [evidence, setEvidence] = useState<string | null>(null);
  const [hints, setHints] = useState<PuzzleHint[]>([]);
  const [clearedOnLoad, setClearedOnLoad] = useState(false);
  const [evidenceError, setEvidenceError] = useState<string | null>(null);
  const [loadingEvidence, setLoadingEvidence] = useState(true);
  const [retryNonce, setRetryNonce] = useState(0);

  const [markedLines, setMarkedLines] = useState<number[]>([]);
  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const [attackerIp, setAttackerIp] = useState("");
  const [account, setAccount] = useState("");
  const [accessLine, setAccessLine] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [formNotice, setFormNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingEvidence(true);
    setEvidenceError(null);

    getPuzzle("breach-trail")
      .then((puzzle) => {
        if (active) {
          setEvidence(puzzle.evidence);
          setHints(puzzle.hints);
          setClearedOnLoad(puzzle.solved);
          setLoadingEvidence(false);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setEvidenceError(errorMessage(cause));
          setLoadingEvidence(false);
        }
      });

    return () => {
      active = false;
    };
  }, [retryNonce]);

  function selectLine(line: number) {
    setSelectedLine(line);
    setMarkedLines((current) =>
      current.includes(line)
        ? current.filter((entry) => entry !== line)
        : [...current, line].sort((a, b) => a - b),
    );
    setFormNotice(null);
  }

  function removeMark(line: number) {
    setMarkedLines((current) => current.filter((entry) => entry !== line));
  }

  function useSelectedLine() {
    if (selectedLine === null) {
      setFormNotice("No log line is selected. Click a row in the evidence stream first.");
      return;
    }
    setAccessLine(String(selectedLine));
    setFormNotice(null);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    setFormNotice(null);

    const lineNumber = Number(accessLine);
    if (!attackerIp.trim() || !account.trim()) {
      setFormNotice("All three findings are required before transmission.");
      return;
    }
    if (!Number.isInteger(lineNumber) || lineNumber < 1) {
      setFormNotice("First access line must be a positive line number from the log.");
      return;
    }

    setSubmitting(true);
    try {
      const attempt = await submitBreachTrail({
        attacker_ip: attackerIp.trim(),
        compromised_account: account.trim(),
        first_access_line: lineNumber,
      });
      setResult(attempt);
      if (attempt.correct) {
        setClearedOnLoad(true);
      }
    } catch (cause) {
      if (isSessionLost(cause)) {
        router.replace("/cyber-escape?session=missing");
        return;
      }
      setSubmitError(errorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  }

  if (guard.phase !== "ready") {
    return <GuardScreen state={guard}>{null}</GuardScreen>;
  }

  const cleared = result?.correct || clearedOnLoad;
  const status = cleared
    ? "CLEARED"
    : result
      ? "INCONSISTENT"
      : "IN PROGRESS";

  return (
    <div className={common.room}>
      <SystemHeader
        left={
          <>
            <BackLink />
            <HeaderDivider />
            <span className={common.eyebrowGreen}>MISSION 01 // BREACH TRAIL</span>
          </>
        }
        right={
          <>
            <Pill>DISCIPLINE: DIGITAL FORENSICS</Pill>
            <Pill tone={cleared ? "green" : result ? "red" : "amber"}>
              STATUS: {status}
            </Pill>
          </>
        }
      />

      <main className={styles.main}>
        <MissionHero
          src="/assets/mission-01-forensics.jpg"
          alt="Forensic workstation with a green CRT log terminal, printed server logs and drives"
          code="CRT-01 // BASTION-01 FORENSIC WORKSTATION"
          title="BREACH TRAIL"
          copy="A bastion gateway was forced open in the early hours. Work the authentication log, isolate the external source, and pin the first successful access before Command accepts the finding."
          tone="green"
          meta={[
            { label: "DISCIPLINE", value: "DIGITAL FORENSICS" },
            { label: "EVIDENCE", value: "AUTH TELEMETRY" },
            { label: "STATUS", value: cleared ? "CLEARED" : "IN PROGRESS" },
          ]}
        />

        {loadingEvidence ? (
          <section
            className={`${common.panelDim} ${styles.logColumn}`}
            style={{ minHeight: 320 }}
          >
            <span className={common.eyebrowGreen}>RETRIEVING AUTH TELEMETRY</span>
            <p className={common.copy} style={{ marginTop: 12 }}>
              Reading bastion-01 log archive from the command service.
              <span className="ce-cursor" aria-hidden="true" />
            </p>
          </section>
        ) : evidenceError ? (
          <section className={`${common.panelDim} ${styles.logColumn}`}>
            <Feedback tone="error" title="EVIDENCE UPLINK FAILED">
              {evidenceError}
            </Feedback>
            <div className={styles.actionRow} style={{ marginTop: 12 }}>
              <Button
                variant="olive"
                icon="replay"
                onClick={() => setRetryNonce((value) => value + 1)}
              >
                RETRY EVIDENCE REQUEST
              </Button>
            </div>
          </section>
        ) : evidence ? (
          <LogViewer
            evidence={evidence}
            selectedLine={selectedLine}
            markedLines={markedLines}
            onSelectLine={selectLine}
          />
        ) : null}

        <aside className={`${styles.sideColumn} ${styles.span4}`}>
          <section className={common.panel}>
            <div className={styles.markerTitleRow}>
              <h2 className={common.titleMd}>EVIDENCE MARKERS</h2>
              <span className={styles.markerCount}>
                {markedLines.length} MARKED
              </span>
            </div>

            {markedLines.length === 0 ? (
              <p className={common.copyMuted} style={{ marginTop: 8 }}>
                Select suspicious rows from the gateway log stream to pin them
                here. Each pin becomes a node on the incident timeline and can be
                transmitted as the access point.
              </p>
            ) : (
              <ul className={styles.markerList} style={{ marginTop: 8 }}>
                {markedLines.map((line) => (
                  <li key={line} className={styles.markerItem}>
                    <span className={styles.markerLine}>L{line}</span>
                    <span className={styles.markerText}>
                      {evidence?.split("\n")[line - 1] ?? ""}
                    </span>
                    <button
                      type="button"
                      className={styles.markerRemove}
                      aria-label={`Remove line ${line} marker`}
                      onClick={() => removeMark(line)}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className={styles.selectedBox} style={{ marginTop: 12 }}>
              <span>
                {selectedLine === null
                  ? "NO LINE SELECTED"
                  : `SELECTED: LINE ${selectedLine}`}
              </span>
              <Button
                variant="bare"
                onClick={useSelectedLine}
                disabled={selectedLine === null}
              >
                USE SELECTED LINE
              </Button>
            </div>
          </section>

          <form className={`${common.panel} ${styles.formPanel}`} onSubmit={submit}>
            <div className={styles.formHeader}>
              <h2 className={common.titleMd}>TRANSMIT FINDING</h2>
              <p className={common.copyMuted}>
                Report the external source, the compromised service account, and
                the first successful access line.
              </p>
            </div>

            <div className={styles.fieldRow}>
              <Field label="SUSPECT SOURCE IP (IPV4)" htmlFor="attacker-ip">
                <input
                  id="attacker-ip"
                  className={ui.input}
                  value={attackerIp}
                  onChange={(event) => setAttackerIp(event.target.value)}
                  placeholder="000.000.000.000"
                  autoComplete="off"
                  spellCheck={false}
                  required
                />
              </Field>

              <Field label="COMPROMISED ACCOUNT" htmlFor="compromised-account">
                <input
                  id="compromised-account"
                  className={ui.input}
                  value={account}
                  onChange={(event) => setAccount(event.target.value)}
                  placeholder="service account"
                  autoComplete="off"
                  spellCheck={false}
                  required
                />
              </Field>

              <div style={{ gridColumn: "1 / -1" }}>
                <Field
                  label="FIRST SUCCESSFUL ACCESS LINE"
                  htmlFor="access-line"
                  hint="The ordinal shown beside the accepted login line."
                >
                  <input
                    id="access-line"
                    className={ui.input}
                    type="number"
                    min={1}
                    value={accessLine}
                    onChange={(event) => setAccessLine(event.target.value)}
                    placeholder="12"
                    required
                  />
                </Field>
              </div>
            </div>

            <div className={styles.actionRow}>
              <Button
                type="submit"
                icon="send"
                disabled={submitting || loadingEvidence}
                wide
              >
                {submitting ? "TRANSMITTING FINDING..." : "TRANSMIT FINDING"}
              </Button>
            </div>

            {formNotice ? (
              <Feedback tone="notice" title="INCOMPLETE FINDING">
                {formNotice}
              </Feedback>
            ) : null}

            {submitError ? (
              <Feedback tone="error" title="COMMAND UPLINK FAILED">
                {submitError}
              </Feedback>
            ) : null}

            {result && !result.correct ? (
              <Feedback
                tone="error"
                title="ACCESS DENIED — TELEMETRY MISMATCH"
                meta={`${result.matched} OF ${result.total} FINDINGS FIT THE EVIDENCE`}
              >
                Submitted signature rejected by Command. Re-examine the raw log
                before retrying.
              </Feedback>
            ) : null}

            {result?.correct ? (
              <div className={`${styles.verified} ce-stamp`}>
                <span className={styles.verifiedTitle}>INTEL VERIFIED</span>
                <span className={styles.verifiedMeta}>
                  {result.matched} OF {result.total} FINDINGS CONFIRMED — VECTOR
                  01 ISOLATED.
                  {result.points_awarded !== undefined
                    ? ` ${result.points_awarded} POINTS AWARDED.`
                    : " NO ADDITIONAL POINTS — VECTOR ALREADY CLEARED."}
                </span>
                <LinkButton href="/cyber-escape/mission/intercepted-note" icon="arrow-right">
                  PROCEED TO VECTOR 02
                </LinkButton>
              </div>
            ) : null}

            {clearedOnLoad && !result ? (
              <Feedback tone="success" title="VECTOR ALREADY CLEARED">
                Command has this vector on record. A new correct transmission
                will not award points again.
              </Feedback>
            ) : null}
          </form>

          <HintPanel slug="breach-trail" hints={hints} solved={cleared} />
        </aside>
      </main>

      <SystemFooter
        left="CRT-01 // BASTION-01 TELEMETRY"
        right="BACKEND VALIDATION: SERVER-AUTHORITATIVE"
      />
    </div>
  );
}
