import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      {...props}
      type={type}
      className={["zh-button", "zh-button--" + variant, "zh-button--" + size, className].filter(Boolean).join(" ")}
    >
      {children}
    </button>
  );
}

export function Badge({
  tone = "teal",
  children,
  className = "",
}: {
  tone?: "teal" | "amber" | "success" | "neutral";
  children: ReactNode;
  className?: string;
}) {
  return <span className={["zh-badge", tone === "teal" ? "" : "zh-badge--" + tone, className].filter(Boolean).join(" ")}>{children}</span>;
}

export function Card({ children, className = "", ...props }: HTMLAttributes<HTMLElement>) {
  return <section {...props} className={["zh-card", className].filter(Boolean).join(" ")}>{children}</section>;
}
