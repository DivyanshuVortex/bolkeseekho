"use client";
// components/MicButton.tsx — >= 96px touch target, 5 distinct states (never color-only)

import React from "react";
import { getPack } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

export type MicVisualState =
  | "idle"
  | "listening"
  | "speaking"
  | "thinking"
  | "blocked";

export interface MicButtonProps {
  state: MicVisualState;
  lang: Lang;
  onTap: () => void;
}

export function MicButton({ state, lang, onTap }: MicButtonProps) {
  const ui = getPack(lang).ui;

  const label =
    state === "listening"
      ? ui.listening
      : state === "speaking"
      ? ui.speaking
      : state === "thinking"
      ? ui.thinking
      : state === "blocked"
      ? ui.blocked
      : ui.tapToSpeak;

  const bg =
    state === "listening"
      ? "var(--leaf)"
      : state === "speaking"
      ? "var(--plum)"
      : state === "thinking"
      ? "var(--sun)"
      : state === "blocked"
      ? "var(--paper)"
      : "var(--vermillion)";

  const icon =
    state === "listening"
      ? "🎙️"
      : state === "speaking"
      ? "🔊"
      : state === "blocked"
      ? "🚫"
      : state === "thinking"
      ? "•••"
      : "🎤";

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "8px",
      }}
    >
      <div style={{ position: "relative", width: "96px", height: "96px" }}>
        {/* Pulsing outer ring when listening */}
        {state === "listening" && (
          <span
            aria-hidden
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "var(--radius-pill)",
              border: "3px solid var(--leaf)",
              animation: "pulse-ring 1.4s cubic-bezier(0.24, 0, 0.38, 1) infinite",
            }}
          />
        )}

        {/* Ripple outer ring when speaking */}
        {state === "speaking" && (
          <span
            aria-hidden
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "var(--radius-pill)",
              border: "3px solid var(--plum)",
              animation: "ripple 1.6s ease-out infinite",
            }}
          />
        )}

        <button
          type="button"
          onClick={onTap}
          aria-label={label}
          style={{
            position: "relative",
            width: "96px",
            height: "96px",
            borderRadius: "var(--radius-pill)",
            border:
              state === "blocked"
                ? "var(--border-ink)"
                : state === "idle"
                ? "4px solid var(--paper)"
                : "3px solid var(--paper)",
            background: bg,
            color:
              state === "thinking" || state === "blocked"
                ? "var(--ink)"
                : "var(--white)",
            fontSize: state === "thinking" ? "1.6rem" : "2.3rem",
            fontWeight: 800,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            touchAction: "manipulation",
          }}
        >
          {state === "thinking" ? (
            <span style={{ display: "inline-flex", gap: "4px" }} aria-hidden>
              <span style={{ animation: "dot-bounce 1.2s infinite 0s" }}>•</span>
              <span style={{ animation: "dot-bounce 1.2s infinite 0.2s" }}>•</span>
              <span style={{ animation: "dot-bounce 1.2s infinite 0.4s" }}>•</span>
            </span>
          ) : (
            <span aria-hidden>{icon}</span>
          )}
        </button>
      </div>

      <span
        style={{
          fontSize: "0.95rem",
          fontWeight: 600,
          color: "var(--ink-soft)",
          minHeight: "1.3rem",
        }}
      >
        {label}
      </span>
    </div>
  );
}
