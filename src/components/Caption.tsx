"use client";
// components/Caption.tsx — large (>=24px), bold, high-contrast spoken caption card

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
        margin: "0.25rem 0.75rem 0",
        padding: "0.7rem 1rem",
        borderRadius: "1rem",
        background: "rgba(30, 41, 59, 0.72)",
        border: "1px solid rgba(245, 158, 11, 0.25)",
        fontSize: "clamp(1.25rem, 4.5vw, 1.48rem)",
        fontWeight: 700,
        lineHeight: 1.35,
        color: "var(--color-caption)",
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
