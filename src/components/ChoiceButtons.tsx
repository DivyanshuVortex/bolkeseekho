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
        gap: "0.75rem",
        width: "100%",
        padding: "0 0.75rem",
      }}
    >
      {options.map((opt, idx) => (
        <button
          key={idx}
          type="button"
          onClick={opt.onClick}
          style={{
            flex: 1,
            minHeight: "60px",
            padding: "0.65rem 0.75rem",
            borderRadius: "0.85rem",
            border: `2px solid ${
              opt.primary || prominent ? "var(--color-primary)" : "#475569"
            }`,
            background: opt.primary ? "#78350f" : "var(--color-surface)",
            color: "var(--color-text)",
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

