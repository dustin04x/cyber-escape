"use client";

import CRTEffect from "vault66-crt-effect";
import "vault66-crt-effect/style.css";
import type { PointerEvent, ReactNode } from "react";
import styles from "./crt-monitor.module.css";

type CrtMonitorProps = {
  children: ReactNode;
  footer?: ReactNode;
  topLeft: ReactNode;
  topRight: ReactNode;
  critical?: boolean;
  broken?: boolean;
  solved?: boolean;
  destroyed?: boolean;
  phosphor?: "green" | "amber";
  onScreenPointerDown?: (event: PointerEvent<HTMLDivElement>) => void;
};

export function CrtMonitor({
  children,
  footer,
  topLeft,
  topRight,
  critical = false,
  broken = false,
  solved = false,
  destroyed = false,
  phosphor = "amber",
  onScreenPointerDown,
}: CrtMonitorProps) {
  const state = destroyed ? "destroyed" : solved ? "solved" : critical ? "critical" : "armed";

  return (
    <section className={styles.monitor} data-state={state}>
      <div className={styles.topRail}>
        <span className={styles.railLabel}>{topLeft}</span>
        <span
          className={styles.statusLed}
          aria-hidden="true"
          style={{
            background:
              phosphor === "green" ? "#8de08a" : state === "critical" ? "#ff7a44" : "#ff7a44",
            boxShadow: `0 0 9px ${phosphor === "green" ? "#8de08a" : "#ff7a44"}`,
          }}
        />
        <span className={styles.railLabel}>{topRight}</span>
      </div>

      <div className={`${styles.tube} ${broken ? styles.tubeBroken : ""}`}>
        <div className={styles.glass} onPointerDown={onScreenPointerDown}>
          <CRTEffect
            fill
            theme={phosphor}
            enableScanlines
            scanlineOpacity={0.15}
            scanlineThickness={2}
            scanlineGap={3}
            enableSweep
            sweepDuration={13}
            sweepThickness={7}
            sweepStyle="soft"
            enableFlicker
            flickerIntensity="low"
            flickerSpeed="low"
            enableVignette
            vignetteIntensity={0.52}
            enableCurvature
            curvatureIntensity={0.8}
            enableGlare
            glareIntensity={0.16}
            enableEdgeGlow
            edgeGlowColor={phosphor === "green" ? "rgba(74, 124, 89, 0.2)" : "rgba(255, 148, 76, 0.2)"}
            edgeGlowSize={48}
            enableNoise
            noiseOpacity={0.05}
            tintText={false}
          >
            <div className={styles.screenInner}>{children}</div>
          </CRTEffect>
        </div>

        {/* Curved glass and broadcast artefacts live outside the effect overlays. */}
        <div className={styles.glassBulge} aria-hidden="true" />
        <div className={styles.tearBand} aria-hidden="true" />
        <div className={styles.rollBand} aria-hidden="true" />
        {broken ? (
          <div className={styles.broken} aria-hidden="true">
            <span className={styles.brokenStatic} />
            <svg className={styles.cracks} viewBox="0 0 400 300" preserveAspectRatio="none">
              <g fill="none" stroke="rgba(255,245,230,0.55)" strokeWidth="1.1">
                <path d="M196 118 150 62 132 30" />
                <path d="M196 118 244 74 292 44" />
                <path d="M196 118 250 158 300 174 352 196" />
                <path d="M196 118 148 160 96 182 44 204" />
                <path d="M196 118 200 170 186 214 196 268" />
                <path d="M196 118 172 96 166 52" />
                <path d="M196 118 226 108 270 96" />
                <path d="M196 118 164 138 122 120" />
                <path d="M196 118 228 142 234 188" />
              </g>
              <g fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2.4">
                <path d="M196 118 148 160 96 182" />
                <path d="M196 118 250 158 300 174" />
              </g>
            </svg>
            <span className={styles.signalLost}>SIGNAL LOST</span>
          </div>
        ) : null}
      </div>

      <div className={styles.bottomRail}>
        <div className={styles.bezelFoot}>
          <span className={styles.brand}>NEXA//</span>
          <span className={styles.footMeta}>PHOSPHOR AMBER · 60 Hz · NTSC</span>
          <span className={styles.knobs} aria-hidden="true">
            <span />
            <span />
          </span>
        </div>
        {footer}
      </div>
    </section>
  );
}
