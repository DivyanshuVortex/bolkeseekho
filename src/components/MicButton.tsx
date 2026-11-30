"use client";
// components/MicButton.tsx — >= 96px touch target, 5 distinct states (never color-only)

import React from "react";
import { Mic, MicOff, Volume2 } from "lucide-react";
import { getPack } from "@/lib/i18n";
import { Doodle } from "@/components/ui/Doodle";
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
  showHint?: boolean;
}

export function MicButton({ state, lang, onTap, showHint = false }: MicButtonProps) {
  const ui = getPack(lang).ui;

  const label =
    state === "listening"
      ? ui.listening
      : state === "speaking"
      ? ui.tapToInterrupt
      : state === "thinking"
      ? ui.thinking
      : state === "blocked"
      ? ui.blocked
      : ui.tapToSpeak;

  const stateClass = state !== "idle" ? `bks-mic-btn--${state}` : "";

  return (
    <div className="bks-mic-root">
      <div className="bks-mic-ring-wrap">
        {showHint && state === "idle" && (
          <div className="bks-mic-hint" aria-hidden>
            <span className="bks-note-hand">{ui.tapAndSpeakNote}</span>
            <Doodle />
          </div>
        )}

        {/* Pulsing outer ring when listening */}
        {state === "listening" && (
          <span
            aria-hidden
            className="bks-mic-ring bks-mic-ring--listening"
          />
        )}

        {/* Ripple outer ring when speaking */}
        {state === "speaking" && (
          <span
            aria-hidden
            className="bks-mic-ring bks-mic-ring--speaking"
          />
        )}

        <button
          type="button"
          onClick={onTap}
          aria-label={label}
          className={`bks-mic-btn ${stateClass}`.trim()}
        >
          {state === "thinking" ? (
            <span className="bks-mic-dots" aria-hidden>
              <span className="bks-mic-dot-1">•</span>
              <span className="bks-mic-dot-2">•</span>
              <span className="bks-mic-dot-3">•</span>
            </span>
          ) : state === "blocked" ? (
            <MicOff size={34} strokeWidth={2.2} aria-hidden />
          ) : (
            <Mic size={36} strokeWidth={2.2} aria-hidden />
          )}
          {state === "speaking" && (
            <span className="bks-mic-speaking-badge" aria-hidden>
              <Volume2 size={14} strokeWidth={2.4} />
            </span>
          )}
        </button>
      </div>

      <span className="bks-mic-label">{label}</span>
    </div>
  );
}
