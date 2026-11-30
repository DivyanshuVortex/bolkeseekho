"use client";
// components/ControlBar.tsx — Pause/Resume, Repeat, Next, plus Ask Doubt button (>=56px targets)

import React from "react";
import { MessageCircle, Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { getPack } from "@/lib/i18n";
import { Button } from "@/components/ui/Button";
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

  return (
    <div className="bks-control-bar">
      {paused ? (
        <Button
          variant="primary"
          tone="leaf"
          className="bks-control-btn"
          onClick={onResume}
        >
          <Play size={16} strokeWidth={2.2} aria-hidden />
          <span>{ui.play}</span>
        </Button>
      ) : (
        <Button
          variant="secondary"
          className="bks-control-btn"
          onClick={() => onCommand("stop")}
        >
          <Pause size={16} strokeWidth={2.2} aria-hidden />
          <span>{ui.ruko}</span>
        </Button>
      )}

      <Button
        variant="secondary"
        className="bks-control-btn"
        onClick={() => onCommand("repeat")}
      >
        <RotateCcw size={16} strokeWidth={2.2} aria-hidden />
        <span>{ui.phirSe}</span>
      </Button>

      <Button
        variant="secondary"
        className="bks-control-btn"
        onClick={() => onCommand("next")}
      >
        <span>{ui.aage}</span>
        <SkipForward size={16} strokeWidth={2.2} aria-hidden />
      </Button>

      {onAskDoubt && (
        <Button
          variant="primary"
          tone="plum"
          className="bks-control-btn bks-control-btn--ask"
          onClick={onAskDoubt}
        >
          <MessageCircle size={16} strokeWidth={2.2} aria-hidden />
          <span>{ui.askDoubt}</span>
        </Button>
      )}
    </div>
  );
}
