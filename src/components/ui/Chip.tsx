"use client";
// components/ui/Chip.tsx — shared outlined pill / compact action button

import React from "react";

export type ChipTone = "default" | "sky" | "blush" | "sage" | "sun" | "leaf";

export interface ChipProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  tone?: ChipTone;
}

export function Chip({
  active = false,
  tone = "default",
  type = "button",
  className = "",
  children,
  ...rest
}: ChipProps) {
  const toneClass = tone !== "default" ? `bks-chip--${tone}` : "";
  const activeClass = active ? "bks-chip--active" : "";

  const classes = ["bks-chip", toneClass, activeClass, className]
    .filter(Boolean)
    .join(" ");

  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}

