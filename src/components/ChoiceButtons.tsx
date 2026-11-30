"use client";
// components/ChoiceButtons.tsx — two large buttons for post-correct / graceful-exit choices

import React from "react";
import { Button } from "@/components/ui/Button";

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
    <div className="bks-choice-row">
      {options.map((opt, idx) => (
        <Button
          key={idx}
          variant={opt.primary ? "primary" : "secondary"}
          tone={prominent && !opt.primary ? "sun" : "default"}
          className="bks-choice-btn"
          onClick={opt.onClick}
        >
          {opt.label}
        </Button>
      ))}
    </div>
  );
}
