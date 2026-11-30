"use client";
// components/ui/Button.tsx — unified tactile button primitive (zero inline styles)

import React from "react";
import { ArrowRight } from "lucide-react";

export type ButtonVariant = "primary" | "secondary" | "link";
export type ButtonTone = "default" | "leaf" | "plum" | "sun";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  tone?: ButtonTone;
  fullWidth?: boolean;
}

export function Button({
  variant = "primary",
  tone = "default",
  fullWidth = false,
  type = "button",
  className = "",
  children,
  ...rest
}: ButtonProps) {
  const toneClass =
    tone === "leaf"
      ? "bks-btn--active-leaf"
      : tone === "plum"
      ? "bks-btn--active-plum"
      : tone === "sun"
      ? "bks-btn--active-sun"
      : "";

  const classes = [
    "bks-btn",
    `bks-btn--${variant}`,
    toneClass,
    fullWidth ? "bks-btn--full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button type={type} className={classes} {...rest}>
      {children}
      {variant === "link" && (
        <ArrowRight size={16} strokeWidth={2.2} aria-hidden />
      )}
    </button>
  );
}

