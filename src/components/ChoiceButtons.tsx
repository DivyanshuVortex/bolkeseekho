"use client";
// components/ChoiceButtons.tsx — two large buttons for post-correct / graceful-exit choices

import React from "react";

export interface ChoiceOption {
  label: string;
  onClick: () => void;
  primary?: boolean;
}

export interface ChoiceButtonsProps {
  options: [ChoiceOption, ChoiceOption];
  prominent?: boolean;
}

export function ChoiceButtons({ options, prominent }: ChoiceButtonsProps) {
  return (
    <div
      style={{
        display: "flex",
        gap: "12px",
        width: "100%",
        padding: "0 4px",
      }}
    >
      {options.map((opt, idx) => (
        <button
          key={idx}
          type="button"
          onClick={opt.onClick}
          style={{
            flex: 1,
            minHeight: "56px",
            padding: "12px 16px",
            borderRadius: "var(--radius-control)",
            border: opt.primary
              ? "2px solid var(--vermillion)"
              : prominent
              ? "2px solid var(--vermillion-deep)"
              : "var(--border-ink)",
            background: opt.primary ? "var(--vermillion)" : "var(--paper)",
            color: opt.primary ? "var(--white)" : "var(--ink)",
            fontSize: "1rem",
            fontWeight: 700,
            cursor: "pointer",
            touchAction: "manipulation",
          }}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
