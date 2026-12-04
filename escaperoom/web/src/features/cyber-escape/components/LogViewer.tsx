"use client";

import { useMemo, useState } from "react";
import { Icon } from "./Icon";
import styles from "../styles/mission.module.css";

const HIGHLIGHT = /(Failed password|Accepted password|Invalid user|session opened|pam_unix)/g;

function HighlightedLine({ line }: { line: string }) {
  const parts = line.split(HIGHLIGHT);
  return (
    <>
      {parts.map((part, index) => {
        if (!part) {
          return null;
        }
        let className: string | undefined;
        if (part === "Failed password" || part === "Invalid user") {
          className = styles.fail;
        } else if (part === "Accepted password") {
          className = styles.accept;
        } else if (part === "session opened" || part === "pam_unix") {
          className = styles.warn;
        }
        return (
          <span key={`${index}-${part}`} className={className}>
            {part}
          </span>
        );
      })}
    </>
  );
}

export function LogViewer({
  evidence,
  selectedLine,
  markedLines,
  onSelectLine,
}: {
  evidence: string;
  selectedLine: number | null;
  markedLines: number[];
  onSelectLine: (line: number) => void;
}) {
  const [filter, setFilter] = useState("");

  const lines = useMemo(() => {
    const split = evidence.split("\n");
    if (split.length > 0 && split[split.length - 1] === "") {
      split.pop();
    }
    return split;
  }, [evidence]);

  const visible = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    return lines
      .map((line, index) => ({ line, number: index + 1 }))
      .filter(({ line }) => !needle || line.toLowerCase().includes(needle));
  }, [filter, lines]);

  return (
    <section className={`${styles.logPanel} ${styles.logColumn}`}>
      <div className={styles.toolbar}>
        <div>
          <h1
            className={styles.toolbarTitle}
            style={{
              fontFamily: "var(--ce-font-display)",
              fontSize: 24,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            BASTION-01 // SYSTEM LOGS
          </h1>
          <p className={styles.toolbarHint}>
            Click any log entry to mark as forensic evidence.
          </p>
        </div>
        <div className={styles.filterWrap}>
          <Icon name="search" size={15} className={styles.filterIcon} />
          <input
            id="log-filter"
            type="text"
            aria-label="Filter authentication log"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Filter IP, user, or status..."
            className={styles.filterInput}
          />
        </div>
      </div>

      <div className={styles.logStream}>
        {visible.length === 0 ? (
          <p className={styles.toolbarHint}>No log entries match this filter.</p>
        ) : (
          visible.map(({ line, number }) => {
            const marked = markedLines.includes(number);
            const selected = selectedLine === number;
            return (
              <button
                key={number}
                type="button"
                aria-pressed={marked}
                onClick={() => onSelectLine(number)}
                className={[
                  styles.logRow,
                  marked ? styles.logRowMarked : "",
                  selected ? styles.logRowSelected : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <span className={styles.lineNo}>{number}</span>
                <span className={styles.lineText}>
                  {line ? <HighlightedLine line={line} /> : "\u00A0"}
                </span>
              </button>
            );
          })
        )}
      </div>

      <div className={styles.logFooter}>
        <span>
          {visible.length} OF {lines.length} LINES
        </span>
        <span>READ-ONLY TELEMETRY // AUTH-GATEWAY SOURCE</span>
      </div>
    </section>
  );
}
