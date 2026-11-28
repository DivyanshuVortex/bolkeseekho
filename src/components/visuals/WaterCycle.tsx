// components/visuals/WaterCycle.tsx — animated SVG water cycle (sun, sea, cloud, rain)

import React from "react";

export interface WaterCycleProps {
  stage: "evaporation" | "condensation" | "rain" | "all";
}

export function WaterCycle({ stage }: WaterCycleProps) {
  const showEvap = stage === "evaporation" || stage === "all";
  const showCond = stage === "condensation" || stage === "all";
  const showRain = stage === "rain" || stage === "all";

  return (
    <svg
      viewBox="0 0 320 200"
      width="100%"
      height="100%"
      role="img"
      aria-label={`Water cycle stage: ${stage}`}
      style={{ width: "100%", height: "100%", maxHeight: "480px" }}
    >
      {/* Sun */}
      <g className="bks-lit-pulse" style={{ transformOrigin: "54px 42px" }}>
        <circle cx="54" cy="42" r="20" fill="#fbbf24" />
      </g>

      {/* Sea (bottom left) */}
      <rect x="16" y="146" width="166" height="36" rx="8" fill="#0284c7" />
      <path d="M 24 156 Q 48 148 72 156 T 120 156 T 168 156" fill="none" stroke="#7dd3fc" strokeWidth="2.5" />

      {/* Green hill (bottom right) */}
      <path d="M 165 182 Q 235 110 304 182 Z" fill="#16a34a" />

      {/* Cloud */}
      <g
        className={showCond ? "bks-pop-in" : undefined}
        style={{
          transformOrigin: "212px 54px",
          opacity: showCond ? 1 : 0.45,
        }}
      >
        <circle cx="192" cy="58" r="18" fill="#e2e8f0" />
        <circle cx="214" cy="48" r="22" fill="#f8fafc" />
        <circle cx="236" cy="58" r="17" fill="#e2e8f0" />
        <rect x="190" y="58" width="48" height="17" fill="#e2e8f0" />
      </g>

      {/* Evaporation rising arrows */}
      <g opacity={showEvap ? 1 : 0.2} className={showEvap ? "bks-fade-in" : undefined}>
        <path d="M 74 138 Q 66 118 76 102 Q 84 86 76 70" fill="none" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
        <polygon points="76,64 70,75 82,75" fill="#38bdf8" />
        <path d="M 108 138 Q 100 118 110 102 Q 118 86 110 70" fill="none" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
        <polygon points="110,64 104,75 116,75" fill="#38bdf8" />
      </g>

      {/* Condensation arrow (vapour -> cloud) */}
      <g opacity={showCond ? 1 : 0.2} className={showCond ? "bks-fade-in" : undefined}>
        <line x1="126" y1="54" x2="168" y2="54" stroke="#fef08a" strokeWidth="3" strokeDasharray="5 3" />
        <polygon points="172,54 162,48 162,60" fill="#fef08a" />
      </g>

      {/* Rain falling */}
      <g opacity={showRain ? 1 : 0.2} className={showRain ? "bks-fade-in" : undefined}>
        <line x1="196" y1="84" x2="190" y2="104" stroke="#60a5fa" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="214" y1="88" x2="208" y2="108" stroke="#60a5fa" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="232" y1="84" x2="226" y2="104" stroke="#60a5fa" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="205" y1="112" x2="199" y2="132" stroke="#60a5fa" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="224" y1="112" x2="218" y2="132" stroke="#60a5fa" strokeWidth="3.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

