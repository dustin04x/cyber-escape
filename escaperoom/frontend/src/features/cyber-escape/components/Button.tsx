import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon, type IconName } from "./Icon";
import styles from "../styles/ui.module.css";

export type ButtonVariant = "primary" | "olive" | "danger" | "bare";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  icon?: IconName;
  wide?: boolean;
};

function classes(variant: ButtonVariant, wide?: boolean): string {
  return [
    styles.button,
    variant === "olive" ? styles.olive : "",
    variant === "danger" ? styles.danger : "",
    variant === "bare" ? styles.bare : "",
    wide ? styles.wide : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export function Button({
  variant = "primary",
  icon,
  wide,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type="button"
      className={[classes(variant, wide), className].filter(Boolean).join(" ")}
      {...props}
    >
      {icon ? <Icon name={icon} size={16} /> : null}
      <span>{children}</span>
    </button>
  );
}

export function LinkButton({
  href,
  variant = "primary",
  icon,
  wide,
  children,
  className,
}: {
  href: string;
  variant?: ButtonVariant;
  icon?: IconName;
  wide?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={[classes(variant, wide), className].filter(Boolean).join(" ")}
    >
      {icon ? <Icon name={icon} size={16} /> : null}
      <span>{children}</span>
    </Link>
  );
}
