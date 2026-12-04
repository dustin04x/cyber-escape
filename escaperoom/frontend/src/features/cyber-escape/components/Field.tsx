import type { ReactNode } from "react";
import styles from "../styles/ui.module.css";

export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={styles.field}>
      <label className={styles.fieldLabel} htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint ? <span className={styles.feedbackMeta}>{hint}</span> : null}
    </div>
  );
}
