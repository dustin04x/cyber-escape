import type { ReactNode } from "react";
import { Icon } from "./Icon";
import styles from "../styles/ui.module.css";

export type FeedbackTone = "error" | "success" | "notice";

export function Feedback({
  tone,
  title,
  children,
  meta,
}: {
  tone: FeedbackTone;
  title: string;
  children?: ReactNode;
  meta?: ReactNode;
}) {
  const toneClass =
    tone === "error"
      ? styles.feedbackError
      : tone === "success"
        ? styles.feedbackSuccess
        : styles.feedbackNotice;

  return (
    <div
      role="alert"
      className={`${styles.feedback} ${toneClass} ${tone === "success" ? "ce-stamp" : ""}`}
    >
      <span className={styles.feedbackTitle}>
        <Icon
          name={tone === "error" ? "alert" : tone === "success" ? "check" : "shield"}
          size={15}
        />
        {title}
      </span>
      {children ? <span>{children}</span> : null}
      {meta ? <span className={styles.feedbackMeta}>{meta}</span> : null}
    </div>
  );
}

export function Pill({
  tone = "default",
  children,
}: {
  tone?: "default" | "green" | "amber" | "red" | "olive";
  children: ReactNode;
}) {
  const toneClass =
    tone === "green"
      ? styles.pillGreen
      : tone === "amber"
        ? styles.pillAmber
        : tone === "red"
          ? styles.pillRed
          : tone === "olive"
            ? styles.pillOlive
            : "";
  return <span className={`${styles.pill} ${toneClass}`}>{children}</span>;
}
