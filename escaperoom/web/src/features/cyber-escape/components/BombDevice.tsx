"use client";

import Image from "next/image";
import { useRef, type PointerEvent } from "react";
import styles from "./bomb-device.module.css";

const INITIAL_SECONDS = 720;

const STAGE_LABELS = [
  "IDENTIFY ATTACKER",
  "LOCATE PAYLOAD",
  "REMOVE PERSISTENCE",
  "DISARM LAST LOCK",
];

type BombDeviceProps = {
  remaining: number;
  status: "running" | "saved" | "destroyed";
  stage: number;
  penaltyCount: number;
  penaltiesSeconds: number;
  hintsUsed: number;
  hintsTotal: number;
};

function clock(total: number) {
  const safe = Math.max(0, total);
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}

export function BombDevice({
  remaining,
  status,
  stage,
  penaltyCount,
  penaltiesSeconds,
  hintsUsed,
  hintsTotal,
}: BombDeviceProps) {
  const scene = useRef<HTMLDivElement>(null);
  const critical = status === "running" && remaining <= 120;
  const state = status === "destroyed" ? "destroyed" : status === "saved" ? "saved" : critical ? "critical" : "armed";
  const ratio = Math.min(1, Math.max(0, remaining / INITIAL_SECONDS));
  const stateLabel =
    status === "saved" ? "DISARMED" : status === "destroyed" ? "DETONATED" : critical ? "CRITICAL" : "ARMED";

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const node = scene.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    node.style.setProperty("--tilt-y", `${(x * 14).toFixed(2)}deg`);
    node.style.setProperty("--tilt-x", `${(-y * 10).toFixed(2)}deg`);
    node.style.setProperty("--shine-x", `${((x + 0.5) * 100).toFixed(1)}%`);
  }

  function resetTilt() {
    const node = scene.current;
    if (!node) return;
    node.style.setProperty("--tilt-y", "0deg");
    node.style.setProperty("--tilt-x", "0deg");
    node.style.setProperty("--shine-x", "50%");
  }

  return (
    <section className={styles.card} data-state={state}>
      <header className={styles.head}>
        <span className={styles.eyebrow}>DETONATION DEVICE // NEXA-OS</span>
        <span className={styles.stateChip}>{stateLabel}</span>
      </header>

      <div className={styles.scene} ref={scene} onPointerMove={tilt} onPointerLeave={resetTilt}>
        <div className={styles.halo} aria-hidden="true" />
        <div className={styles.device}>
          <Image
            src="/assets/mission-03/c4.jpg"
            alt="Counter-Strike style C4 device: taped explosive bricks with a black detonation module, keypad and exposed wiring"
            width={1024}
            height={1024}
            sizes="(max-width: 1050px) 90vw, 380px"
            className={styles.asset}
            priority
          />
          <div className={styles.assetShade} aria-hidden="true" />
          <div className={styles.scanlines} aria-hidden="true" />
          <div className={styles.shine} aria-hidden="true" />

          {/* The device's own LCD mirrors the authoritative clock, in miniature. */}
          <span className={styles.lcd} aria-hidden="true">
            {clock(remaining)}
          </span>
          <span className={styles.armingLed} aria-hidden="true" />

          <div className={styles.hud}>
            <span className={styles.hudLabel}>
              {status === "saved"
                ? "SEQUENCE HALTED"
                : status === "destroyed"
                  ? "DETONATED"
                  : "C4 // LIVE DEVICE"}
            </span>
            <span className={styles.hudMeta}>
              STAGE 0{stage} // {STAGE_LABELS[stage - 1] ?? "DISARM LAST LOCK"}
            </span>
          </div>

          <span className={`${styles.bracket} ${styles.tl}`} aria-hidden="true" />
          <span className={`${styles.bracket} ${styles.tr}`} aria-hidden="true" />
          <span className={`${styles.bracket} ${styles.bl}`} aria-hidden="true" />
          <span className={`${styles.bracket} ${styles.br}`} aria-hidden="true" />
        </div>
        <div className={styles.floor} aria-hidden="true" />
      </div>

      <div className={styles.fuse} aria-hidden="true">
        <span style={{ width: `${ratio * 100}%` }} />
      </div>

      <dl className={styles.stats}>
        <div>
          <dt>PENALTIES</dt>
          <dd>
            {penaltyCount} <small>// −{penaltiesSeconds}s</small>
          </dd>
        </div>
        <div>
          <dt>HINTS</dt>
          <dd>
            {hintsUsed}/{hintsTotal}
          </dd>
        </div>
        <div>
          <dt>CORE</dt>
          <dd>{status === "saved" ? "STABLE" : critical ? "OVERHEAT" : "HOT"}</dd>
        </div>
      </dl>
    </section>
  );
}
