import type { ReactNode } from "react";
import Link from "next/link";
import { Icon } from "./Icon";
import styles from "../styles/shell.module.css";

export function SystemHeader({
  left,
  right,
  sticky = true,
}: {
  left: ReactNode;
  right?: ReactNode;
  sticky?: boolean;
}) {
  return (
    <header
      className={`${styles.header} ${sticky ? styles.sticky : ""}`}
      role="banner"
    >
      <div className={styles.inner}>
        <div className={styles.headerLeft}>{left}</div>
        {right ? <div className={styles.headerRight}>{right}</div> : null}
      </div>
    </header>
  );
}

export function SystemFooter({
  left,
  right,
}: {
  left: ReactNode;
  right?: ReactNode;
}) {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <span>{left}</span>
        {right ? <span>{right}</span> : null}
      </div>
    </footer>
  );
}

export function BackLink({
  href = "/cyber-escape/mission",
  label = "OPS ROOM",
}: {
  href?: string;
  label?: string;
}) {
  return (
    <Link href={href} className={styles.backLink}>
      <Icon name="arrow-left" size={15} />
      <span>{label}</span>
    </Link>
  );
}

export function HeaderDivider() {
  return <span className={styles.divider}>|</span>;
}

export function HeaderText({ children }: { children: ReactNode }) {
  return <span className={styles.text}>{children}</span>;
}

export function BrandMark({ children }: { children: ReactNode }) {
  return <span className={styles.brand}>{children}</span>;
}

export function Classification({ children }: { children: ReactNode }) {
  return <span className={styles.classification}>{children}</span>;
}
