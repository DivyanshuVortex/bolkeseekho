"use client";
// components/Caption.tsx — large, high-contrast spoken caption card

import React from "react";

export interface CaptionProps {
  text: string;
}

export function Caption({ text }: CaptionProps) {
  return (
    <div
      aria-live="polite"
      role="status"
      style={{
        margin: "4px 4px 0",
        padding: "12px 16px",
        borderRadius: "var(--radius-card)",
        background: "var(--cream)",
        border: "var(--border-ink)",
        fontFamily: "var(--font-display)",
        fontSize: "clamp(1.25rem, 4.5vw, 1.48rem)",
        fontWeight: 700,
        lineHeight: 1.35,
        color: "var(--ink)",
        textAlign: "center",
        minHeight: "4.6rem",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      <span
        style={{
          display: "-webkit-box",
          WebkitLineClamp: 3,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
        {text}
      </span>
    </div>
  );
}
