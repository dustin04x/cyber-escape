"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import styles from "../styles/ops.module.css";

const FEEDS = [
  {
    id: "CAM-01",
    label: "CONTROL ROOM",
    src: "/assets/control-room.jpg",
    note: "Analyst stations 04-A through 04-D. Emergency lighting engaged.",
  },
  {
    id: "CAM-02",
    label: "SERVER FACILITY",
    src: "/assets/desk.jpg",
    note: "Rack corridor thermal load rising. Door seal intact.",
  },
  {
    id: "CAM-03",
    label: "MAINTENANCE CORRIDOR",
    src: "/assets/corridor.jpg",
    note: "Motion nominal. Pressure door cycling on a 90-second schedule.",
  },
  {
    id: "CAM-04",
    label: "SECURITY TERMINAL",
    src: "/assets/boot.jpg",
    note: "Restricted console. Physical access log unavailable.",
  },
  {
    id: "CAM-05",
    label: "EXTERIOR PERIMETER",
    src: "/assets/perimeter.jpg",
    note: "Perimeter fence clear. External network ingress remains suspect.",
  },
] as const;

export function SurveillanceHero() {
  const [active, setActive] = useState(0);
  const [manual, setManual] = useState(false);
  const feed = FEEDS[active] ?? FEEDS[0];
  const timer = useRef<number | null>(null);
  const manualTimer = useRef<number | null>(null);

  useEffect(() => {
    const rotate = () => {
      if (document.visibilityState !== "visible") return;
      if (manual) return;
      setActive((current) => (current + 1) % FEEDS.length);
    };
    timer.current = window.setInterval(rotate, 9000);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [manual]);

  useEffect(() => () => {
    if (manualTimer.current) window.clearTimeout(manualTimer.current);
  }, []);

  function select(index: number) {
    setActive(index);
    setManual(true);
    if (manualTimer.current) window.clearTimeout(manualTimer.current);
    manualTimer.current = window.setTimeout(() => setManual(false), 30_000);
  }

  return (
    <section className={`${styles.hero} ${styles.surveillance}`} aria-label="Surveillance camera wall">
      <div className={styles.crtBorder} />
      <div className={styles.heroMedia}>
        {FEEDS.map((item, index) => (
          <div
            key={item.id}
            className={`${styles.feed} ${index === active ? styles.feedActive : ""}`}
            aria-hidden={index !== active}
          >
            <Image
              src={item.src}
              alt={`${item.id} ${item.label} simulated security feed`}
              fill
              priority={index === 0}
              sizes="(max-width: 1440px) 100vw, 1440px"
            />
          </div>
        ))}
        <div className={styles.heroShade} />
        <div className={styles.feedNoise} aria-hidden="true" />
        <div className="ce-scanlines" />
        <div className={styles.feedVignette} aria-hidden="true" />
      </div>

      <div className={styles.crtBezel} />
      <div className={styles.cameraBar} aria-label="Select simulated camera feed">
        {FEEDS.map((item, index) => (
          <button
            key={item.id}
            type="button"
            className={`${styles.cameraButton} ${index === active ? styles.cameraActive : ""}`}
            onClick={() => select(index)}
            aria-pressed={index === active}
          >
            <span>{item.id}</span>
            {item.label}
          </button>
        ))}
        <span className={styles.autoNote}>
          {manual ? "MANUAL OVERRIDE" : "AUTO ROTATION"}
        </span>
      </div>

      <div className={styles.heroContent}>
        <div className={styles.heroTop}>
          <span className={`${styles.heroTag} ${styles.heroTagRed}`}>
            EMERGENCY LIGHTING: ACTIVE
          </span>
          <span className={`${styles.heroTag} ${styles.tabular}`}>
            {feed.id} // SIMULATED FEED
          </span>
        </div>

        <div className={styles.feedBottom}>
          <div>
            <span className={styles.feedLabel}>{feed.label}</span>
            <h1 className={styles.heroTitle}>COMMAND WORKSTATION</h1>
            <p className={styles.heroCopy}>{feed.note}</p>
          </div>
          <div className={styles.feedMeta}>
            <span className={styles.recDot} aria-hidden="true" />
            REC
            <span>04:17:32:08</span>
            <span>DECORATIVE // NOT LIVE CCTV</span>
          </div>
        </div>
      </div>
    </section>
  );
}
