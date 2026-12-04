import Image from "next/image";
import styles from "./mission-hero.module.css";

type Meta = { label: string; value: string };

export function MissionHero({
  src,
  alt,
  code,
  title,
  copy,
  meta = [],
  tone = "amber",
}: {
  src: string;
  alt: string;
  code: string;
  title: string;
  copy: string;
  meta?: Meta[];
  tone?: "amber" | "green" | "red";
}) {
  return (
    <section className={styles.hero} data-tone={tone} aria-label={title}>
      <Image
        src={src}
        alt={alt}
        fill
        priority
        sizes="(max-width: 900px) 100vw, 1150px"
        className={styles.image}
      />
      <div className={styles.shade} aria-hidden="true" />
      <div className={styles.grid} aria-hidden="true" />
      <div className={styles.scan} aria-hidden="true" />
      <span className={`${styles.corner} ${styles.tl}`} aria-hidden="true" />
      <span className={`${styles.corner} ${styles.br}`} aria-hidden="true" />

      <div className={styles.body}>
        <span className={styles.code}>{code}</span>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.copy}>{copy}</p>
        {meta.length ? (
          <dl className={styles.meta}>
            {meta.map((entry) => (
              <div key={entry.label}>
                <dt>{entry.label}</dt>
                <dd>{entry.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>

      <span className={styles.sweep} aria-hidden="true" />
    </section>
  );
}
