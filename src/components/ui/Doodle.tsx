"use client";
// components/ui/Doodle.tsx — hand-drawn inline-SVG squiggle arrow annotation

import React from "react";

export interface DoodleProps {
  className?: string;
}

export function Doodle({ className = "" }: DoodleProps) {
  return (
    <svg
      className={`bks-doodle ${className}`.trim()}
      width="36"
      height="26"
      viewBox="0 0 40 28"
      fill="none"
      aria-hidden
    >
      <path
        d="M3 7 C 13 2, 16 17, 24 12 C 29 9, 31 15, 34 22"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M27 20 L 34.5 23 L 36 15"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

