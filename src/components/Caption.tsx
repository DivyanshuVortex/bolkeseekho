"use client";
// components/Caption.tsx — large (>=24px), bold, high-contrast spoken caption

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
        width: "100%",
        padding: "0.5rem 1rem",
        fontSize: "clamp(1.35rem, 5vw, 1.55rem)",
        fontWeight: 700,
        lineHeight: 1.35,
        color: "var(--color-caption)",
        textAlign: "center",
        minHeight: "4.5rem",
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

