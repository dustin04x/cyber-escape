"use client";

import { useState } from "react";
import { errorMessage } from "../api/client";
import { revealHint } from "../api/endpoints";
import type { PuzzleHint } from "../api/schemas";
import { Button } from "./Button";
import { Feedback } from "./Feedback";
import common from "../styles/common.module.css";
import styles from "../styles/mission.module.css";

export function HintPanel({
  slug,
  hints,
  solved,
}: {
  slug: string;
  hints: PuzzleHint[];
  solved: boolean;
}) {
  const [meta, setMeta] = useState(hints);
  const [texts, setTexts] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (solved) {
    return null;
  }

  const nextTier =
    meta.find((hint) => !hint.revealed)?.tier ?? null;

  async function reveal(tier: number) {
    setBusy(tier);
    setError(null);
    try {
      const result = await revealHint(slug, tier);
      setTexts((current) => ({ ...current, [tier]: result.text }));
      setMeta((current) =>
        current.map((hint) =>
          hint.tier === tier ? { ...hint, revealed: true } : hint,
        ),
      );
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className={common.panel} aria-live="polite">
      <div className={styles.markerTitleRow}>
        <h2 className={common.titleMd}>HINT CHANNEL</h2>
        <span className={styles.markerCount}>
          {meta.filter((hint) => hint.revealed).length} / 3 REVEALED
        </span>
      </div>
      <p className={common.copyMuted} style={{ marginTop: 8 }}>
        Hints are served by Command and deducted from this vector&apos;s score.
        Tiers unlock in order.
      </p>

      <div className={styles.hintList}>
        {meta.map((hint) => {
          const available = hint.revealed || hint.tier === nextTier;
          const text = texts[hint.tier];
          return (
            <div key={hint.tier} className={styles.hintRow}>
              <div className={styles.hintTop}>
                <span className={styles.benchNote}>
                  TIER {hint.tier} // −{hint.cost} PTS
                </span>
                <Button
                  variant={hint.revealed ? "bare" : "olive"}
                  disabled={!available || busy !== null}
                  onClick={() => reveal(hint.tier)}
                >
                  {busy === hint.tier
                    ? "REQUESTING..."
                    : hint.revealed
                      ? text
                        ? "HINT RECEIVED"
                        : "VIEW HINT"
                      : available
                        ? "REVEAL HINT"
                        : "LOCKED"}
                </Button>
              </div>
              {text ? <p className={styles.hintText}>{text}</p> : null}
            </div>
          );
        })}
      </div>

      {error ? (
        <Feedback tone="error" title="HINT UPLINK FAILED">
          {error}
        </Feedback>
      ) : null}
    </section>
  );
}
