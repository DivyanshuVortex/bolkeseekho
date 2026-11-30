"use client";
// components/ControlBar.tsx — Ruko, Phir se, Aage, plus Ask Doubt button (>=56px targets)

import React from "react";
import { getPack } from "@/lib/i18n";
import type { CommandKind, Lang } from "@/lib/types";

export interface ControlBarProps {
  lang: Lang;
  paused: boolean;
  onCommand: (cmd: CommandKind) => void;
  onResume: () => void;
  onAskDoubt?: () => void;
}

export function ControlBar({
  lang,
  paused,
  onCommand,
  onResume,
  onAskDoubt,
}: ControlBarProps) {
  const ui = getPack(lang).ui;

  const btnBase: React.CSSProperties = {
    minHeight: "56px",
    minWidth: "74px",
    flex: 1,
    padding: "8px",
    borderRadius: "var(--radius-control)",
    border: "var(--border-ink)",
    background: "var(--paper)",
    color: "var(--ink)",
    fontSize: "0.9rem",
    fontWeight: 700,
    cursor: "pointer",
    touchAction: "manipulation",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "4px",
  };

  return (
    <div
      style={{
        display: "flex",
        gap: "8px",
        width: "100%",
        flexWrap: "wrap",
      }}
    >
      {paused ? (
        <button
          type="button"
          onClick={onResume}
          style={{
            ...btnBase,
            background: "var(--leaf)",
            borderColor: "var(--leaf)",
            color: "var(--white)",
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

      {onAskDoubt && (
        <button
          type="button"
          onClick={onAskDoubt}
          style={{
            ...btnBase,
            background: "var(--plum)",
            borderColor: "var(--plum)",
            color: "var(--white)",
            flex: 1.2,
          }}
        >
          <span aria-hidden>💬</span>
          <span>{ui.askDoubt}</span>
        </button>
      )}
    </div>
  );
}
