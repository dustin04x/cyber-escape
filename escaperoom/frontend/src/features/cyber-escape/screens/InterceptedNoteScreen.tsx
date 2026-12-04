"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, errorMessage, isSessionLost } from "../api/client";
import { getPuzzle, submitInterceptedNote } from "../api/endpoints";
import type { AttemptResult, Puzzle, PuzzleHint } from "../api/schemas";
import { interceptedFileBody } from "../content/evidence";
import { Button, LinkButton } from "../components/Button";
import { CipherBench } from "../components/CipherBench";
import { MissionHero } from "../components/MissionHero";
import { Feedback, Pill } from "../components/Feedback";
import { Field } from "../components/Field";
import { GuardScreen } from "../components/GuardScreen";
import { HintPanel } from "../components/HintPanel";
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

export function InterceptedNoteScreen() {
  const guard = useSessionGuard();
  const router = useRouter();
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [evidenceError, setEvidenceError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [retryNonce, setRetryNonce] = useState(0);

  const [cipher, setCipher] = useState("");
  const [passphrase, setPassphrase] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [formNotice, setFormNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setEvidenceError(null);
    setLocked(false);

    getPuzzle("intercepted-note")
      .then((next) => {
        if (active) {
          setPuzzle(next);
          setLoading(false);
        }
      })
      .catch((cause: unknown) => {
        if (!active) {
          return;
        }
        if (cause instanceof ApiError && cause.status === 403) {
          setLocked(true);
        } else {
          setEvidenceError(errorMessage(cause));
        }
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [retryNonce]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    setFormNotice(null);

    if (!cipher.trim() || !passphrase.trim()) {
      setFormNotice(
        "Both the cipher classification and the recovered passphrase are required.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const attempt = await submitInterceptedNote({
        cipher: cipher.trim(),
        passphrase: passphrase.trim(),
      });
      setResult(attempt);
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

  const status = result?.correct
    ? "DECODED"
    : result
      ? "MISMATCH"
      : puzzle?.solved
        ? "CLEARED"
        : "SIGNAL CAPTURED";

  if (locked) {
    return (
      <LockedScreen message="The intercepted note remains sealed until the bastion audit is verified." />
    );
  }

  const body = puzzle ? interceptedFileBody(puzzle.evidence) : "";
  const hints: PuzzleHint[] = puzzle?.hints ?? [];

  return (
    <div className={common.room}>
      <SystemHeader
        left={
          <>
            <BackLink />
            <HeaderDivider />
            <span className={common.eyebrowAmber}>
              MISSION 02 // THE INTERCEPTED NOTE
            </span>
          </>
        }
        right={
          <>
            <Pill>DISCIPLINE: CRYPTOGRAPHY</Pill>
            <Pill tone={puzzle ? "green" : "amber"}>
              {puzzle ? "LIVE EVIDENCE" : loading ? "RETRIEVING" : "UPLINK FAILED"}
            </Pill>
            <Pill
              tone={
                result?.correct || puzzle?.solved
                  ? "green"
                  : result
                    ? "red"
                    : "amber"
              }
            >
              {status}
            </Pill>
          </>
        }
      />

      <main className={styles.main}>
        <MissionHero
          src="/assets/mission-02-signals.jpg"
          alt="Vintage radio interception station with a tape recorder, cipher wheel and oscilloscope"
          code="CRT-02 // SIGNAL INTELLIGENCE DECODER"
          title="THE INTERCEPTED NOTE"
          copy="A keyed transmission was pulled out of the compromised cache. Read the carrier, recover the passphrase, and confirm the cipher before Command will accept the intel."
          tone="amber"
          meta={[
            { label: "OUTER LAYER", value: "BASE64" },
            { label: "INNER LAYER", value: "KEYED POLYALPHABETIC" },
            { label: "STATUS", value: puzzle?.solved ? "CLEARED" : "SIGNAL CAPTURED" },
          ]}
        />

        {loading ? (
          <section className={`${common.panelDim} ${styles.span5}`}>
            <span className={common.eyebrowGreen}>DECRYPTING EXHIBIT 02-A</span>
            <p className={common.copy} style={{ marginTop: 12 }}>
              Retrieving the recovered file from the command service.
              <span className="ce-cursor" aria-hidden="true" />
            </p>
          </section>
        ) : evidenceError ? (
          <section className={`${common.panelDim} ${styles.span5}`}>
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
              <LinkButton href="/cyber-escape/mission" variant="bare" icon="arrow-left">
                RETURN TO OPS ROOM
              </LinkButton>
            </div>
          </section>
        ) : puzzle ? (
          <section className={`${common.paper} ${styles.paperExhibit} ${styles.span5}`}>
            <div className={common.paperHeaderRow}>
              <div>
                <span className={common.eyebrowPaper}>
                  INTERCEPTED TRANSMISSION // RX-09
                </span>
                <h1 className={`${common.headlineMd} ${styles.toolbarTitle}`}>
                  CLASSIFIED COMMUNIQUE
                </h1>
              </div>
              <span
                className={common.eyebrow}
                style={{ color: "var(--color-text-muted)" }}
              >
                01:58:44Z
              </span>
            </div>

            <p className={common.paperCopy}>
              Recovered from the compromised service account&apos;s cache
              immediately after the bastion-01 breach. The wrapper note claims
              the file was encoded, then transformed with a keyed alphabet run.
            </p>

            <pre className={styles.evidenceScroll}>{puzzle.evidence}</pre>

            <aside className={styles.profileCard} aria-label="Supplementary profile exhibit">
              <div className={styles.profileStamp}>PERSONAL // CROSS-REFERENCE</div>
              <div>
                <span className={common.eyebrowPaper}>EXHIBIT 02-B // RECOVERED PROFILE</span>
                <h2 className={styles.profileTitle}>Z3R0 // PERSONAL FRAGMENT</h2>
                <p className={common.paperCopy}>
                  Companion registry and birth year survived the wipe. Mission 03
                  will ask you to combine this fragment with the final lock.
                </p>
              </div>
              <dl className={styles.profileGrid}>
                <div><dt>COMPANION</dt><dd>MOXIE // CANINE</dd></div>
                <div><dt>BIRTH YEAR</dt><dd>1987</dd></div>
                <div><dt>NOTE</dt><dd>&ldquo;The one waiting at home, and the year I arrived.&rdquo;</dd></div>
              </dl>
            </aside>

            <dl className={common.metaList}>
              <div className={common.metaRow}>
                <dt>OUTER LAYER:</dt>
                <dd>BASE64 // STANDARD ALPHABET</dd>
              </div>
              <div className={common.metaRow}>
                <dt>INNER LAYER:</dt>
                <dd>KEYED POLYALPHABETIC</dd>
              </div>
              <div className={common.metaRow}>
                <dt>ANALYST NOTE:</dt>
                <dd>KEY IS DERIVABLE FROM THE CASE</dd>
              </div>
            </dl>
          </section>
        ) : null}

        {!locked && !loading && !evidenceError && puzzle ? (
          <section className={`${styles.sideColumn} ${styles.span7}`}>
            <div className={common.panelDim}>
              <CipherBench key={body} initialText={body} />
            </div>

            <form className={`${common.panel} ${styles.formPanel}`} onSubmit={submit}>
              <div className={styles.formHeader}>
                <h2 className={common.titleMd}>TRANSMIT RECOVERED INTELLIGENCE</h2>
                <p className={common.copyMuted}>
                  Identify the cipher method and submit the passphrase recovered
                  from the decrypted directive.
                </p>
              </div>

              <div className={styles.fieldRow}>
                <Field label="CIPHER METHOD" htmlFor="cipher-method">
                  <input
                    id="cipher-method"
                    className={ui.input}
                    value={cipher}
                    onChange={(event) => setCipher(event.target.value)}
                    placeholder="e.g. VIGENERE"
                    autoComplete="off"
                    spellCheck={false}
                    maxLength={64}
                    required
                  />
                </Field>

                <Field label="RECOVERED PASSPHRASE" htmlFor="passphrase">
                  <input
                    id="passphrase"
                    className={ui.input}
                    value={passphrase}
                    onChange={(event) => setPassphrase(event.target.value)}
                    placeholder="ENTER PASSPHRASE"
                    autoComplete="off"
                    spellCheck={false}
                    maxLength={128}
                    required
                  />
                </Field>
              </div>

              <Button
                type="submit"
                icon="lock"
                disabled={submitting || puzzle.solved}
                wide
              >
                {puzzle.solved
                  ? "VECTOR ALREADY CLEARED"
                  : submitting
                    ? "TRANSMITTING..."
                    : "SUBMIT INTEL"}
              </Button>

              {puzzle.solved && !result ? (
                <Feedback tone="success" title="VECTOR ALREADY CLEARED">
                  Command has this transmission on record. Replaying a correct
                  answer will not award points again.
                </Feedback>
              ) : null}

              {formNotice ? (
                <Feedback tone="notice" title="INCOMPLETE INTELLIGENCE">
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
                  title="ACCESS DENIED — CRYPTOGRAPHIC MISMATCH"
                  meta={`${result.matched} OF ${result.total} FINDINGS FIT THE TRANSMISSION`}
                >
                  Re-examine the wrapper and the transformed text before retrying.
                </Feedback>
              ) : null}

              {result?.correct ? (
                <div className={`${styles.verified} ce-stamp`}>
                  <span className={styles.verifiedTitle}>TRANSMISSION DECODED</span>
                  <span className={styles.verifiedMeta}>
                    {result.matched} OF {result.total} FINDINGS CONFIRMED.
                    {result.points_awarded !== undefined
                      ? ` ${result.points_awarded} POINTS AWARDED.`
                      : " NO ADDITIONAL POINTS — VECTOR ALREADY CLEARED."}
                  </span>
                  <LinkButton
                    href="/cyber-escape/mission/stop-the-countdown"
                    icon="arrow-right"
                  >
                    PROCEED TO NEXA-OS
                  </LinkButton>
                </div>
              ) : null}
            </form>

            <HintPanel slug="intercepted-note" hints={hints} solved={puzzle.solved} />
          </section>
        ) : null}
      </main>

      <SystemFooter
        left="CRT-02 // SIGNAL INTELLIGENCE DECODER"
        right="BACKEND VALIDATION: SERVER-AUTHORITATIVE"
      />
    </div>
  );
}

function LockedScreen({ message }: { message: string }) {
  return (
    <div className={common.room}>
      <SystemHeader
        left={
          <>
            <BackLink />
            <HeaderDivider />
            <span className={common.eyebrowAmber}>
              MISSION 02 // THE INTERCEPTED NOTE
            </span>
          </>
        }
        right={<Pill tone="red">VECTOR LOCKED</Pill>}
      />
      <main className={styles.main}>
        <section className={`${common.panel} ${styles.span7}`}>
          <Feedback tone="error" title="EVIDENCE SEALED">
            {message}
          </Feedback>
          <p className={common.copyMuted} style={{ marginTop: 12 }}>
            Command withholds locked exhibits. Return to the operations room and
            clear the active vector.
          </p>
          <div style={{ marginTop: 16 }}>
            <LinkButton href="/cyber-escape/mission" icon="arrow-left">
              RETURN TO OPS ROOM
            </LinkButton>
          </div>
        </section>
      </main>
      <SystemFooter left="CRT-02 // ACCESS DENIED" right="PUZZLE_LOCKED" />
    </div>
  );
}
