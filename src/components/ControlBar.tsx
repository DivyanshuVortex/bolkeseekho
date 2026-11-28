"use client";
// components/ControlBar.tsx — Ruko, Phir se, Aage (>=56px touch targets)

import React from "react";
import { getPack } from "@/lib/i18n";
import type { CommandKind, Lang } from "@/lib/types";

export interface ControlBarProps {
  lang: Lang;
  paused: boolean;
  onCommand: (cmd: CommandKind) => void;
  onResume: () => void;
}

export function ControlBar({ lang, paused, onCommand, onResume }: ControlBarProps) {
  const ui = getPack(lang).ui;

  const btnBase: React.CSSProperties = {
    minHeight: "56px",
    minWidth: "88px",
    flex: 1,
    padding: "0.5rem 0.6rem",
    borderRadius: "0.75rem",
    border: "1px solid #475569",
    background: "var(--color-surface)",
    color: "var(--color-text)",
    fontSize: "0.95rem",
    fontWeight: 700,
    cursor: "pointer",
    touchAction: "manipulation",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "0.35rem",
  };

  return (
    <div
      style={{
        display: "flex",
        gap: "0.5rem",
        width: "100%",
        padding: "0 0.75rem",
      }}
    >
      {paused ? (
        <button
          type="button"
          onClick={onResume}
          style={{
            ...btnBase,
            background: "#065f46",
            borderColor: "#10b981",
          }}
        >
          <span aria-hidden>▶</span>
          <span>{ui.play}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => onCommand("stop")}
          style={btnBase}
        >
          <span aria-hidden>⏸</span>
          <span>{ui.ruko}</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => onCommand("repeat")}
        style={btnBase}
      >
        <span aria-hidden>↺</span>
        <span>{ui.phirSe}</span>
      </button>

      <button
        type="button"
        onClick={() => onCommand("next")}
        style={btnBase}
      >
        <span>{ui.aage}</span>
        <span aria-hidden>⏭</span>
      </button>
    </div>
  );
}

