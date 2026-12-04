"use client";

import { useState } from "react";
import styles from "../styles/mission.module.css";

export function SourceInspector({
  lines,
  transcript,
  selectedLines,
  onToggleLine,
}: {
  lines: string[];
  transcript: string;
  selectedLines: number[];
  onToggleLine: (line: number) => void;
}) {
  const [tab, setTab] = useState<"source" | "http">("source");

  return (
    <section className={styles.evidenceShell}>
      <div className={styles.tabsBar}>
        <div className={styles.tabs} role="tablist" aria-label="Evidence view">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "source"}
            className={`${styles.tab} ${tab === "source" ? styles.tabActive : ""}`}
            onClick={() => setTab("source")}
          >
            AUTH_HANDLER.JS
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "http"}
            className={`${styles.tab} ${tab === "http" ? styles.tabActive : ""}`}
            onClick={() => setTab("http")}
          >
            CAPTURED HTTP
          </button>
        </div>
        <span className={styles.readonly}>READ-ONLY EVIDENCE</span>
      </div>

      {tab === "source" ? (
        <div className={styles.sourceScroll} role="tabpanel">
          {lines.map((line, index) => {
            const number = index + 1;
            const selected = selectedLines.includes(number);
            return (
              <button
                key={number}
                type="button"
                aria-pressed={selected}
                onClick={() => onToggleLine(number)}
                className={`${styles.sourceLine} ${selected ? styles.sourceSelected : ""}`}
              >
                <span className={styles.sourceNo}>{number}</span>
                <span className={styles.sourceCode}>{line || "\u00A0"}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <pre className={styles.transcript} role="tabpanel">
          {transcript}
        </pre>
      )}
    </section>
  );
}
