// components/visuals/Leaf.tsx — animated SVG photosynthesis diagram

import React from "react";

export interface LeafProps {
  show: Array<"sun" | "water" | "co2" | "o2" | "glucose">;
}

export function Leaf({ show }: LeafProps) {
  const active = new Set(show);

  return (
    <svg
      viewBox="0 0 320 200"
      width="100%"
      height="100%"
      role="img"
      aria-label={`Leaf showing ${show.join(", ") || "kitchen"}`}
      style={{ width: "100%", height: "100%", maxHeight: "460px" }}
    >
      {/* Sun top-left */}
      {active.has("sun") && (
        <g className="bks-lit-pulse" style={{ transformOrigin: "44px 38px" }}>
          <circle cx="44" cy="38" r="16" fill="#fbbf24" />
          <line x1="62" y1="50" x2="108" y2="76" stroke="#fde047" strokeWidth="3" strokeDasharray="5 4" />
          <line x1="56" y1="58" x2="96" y2="90" stroke="#fde047" strokeWidth="3" strokeDasharray="5 4" />
        </g>
      )}

      {/* Stem & leaf body */}
      <g className="bks-pop-in" style={{ transformOrigin: "160px 105px" }}>
        <path
          d="M 160 175 L 160 148"
          stroke="#15803d"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M 160 152 C 95 142 90 66 160 36 C 230 66 225 142 160 152 Z"
          fill="#22c55e"
          stroke="#15803d"
          strokeWidth="3"
        />
        {/* Leaf veins */}
        <line x1="160" y1="48" x2="160" y2="148" stroke="#86efac" strokeWidth="2.5" />
        <line x1="160" y1="84" x2="128" y2="68" stroke="#86efac" strokeWidth="2" />
        <line x1="160" y1="110" x2="122" y2="94" stroke="#86efac" strokeWidth="2" />
        <line x1="160" y1="84" x2="192" y2="68" stroke="#86efac" strokeWidth="2" />
        <line x1="160" y1="110" x2="198" y2="94" stroke="#86efac" strokeWidth="2" />
      </g>

      {/* Water droplet rising from stem */}
      {active.has("water") && (
        <g className="bks-fade-in" style={{ animationDelay: "0.2s" }}>
          <path
            d="M 128 158 C 122 168 122 176 128 176 C 134 176 134 168 128 158 Z"
            fill="#38bdf8"
          />
          <line x1="140" y1="172" x2="152" y2="158" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {/* CO2 entering from left */}
      {active.has("co2") && (
        <g className="bks-fade-in" style={{ animationDelay: "0.25s" }}>
          <line x1="36" y1="112" x2="96" y2="112" stroke="#cbd5e1" strokeWidth="3.5" strokeLinecap="round" />
          <polygon points="100,112 90,106 90,118" fill="#cbd5e1" />
          <text x="56" y="102" textAnchor="middle" fill="#e2e8f0" fontSize="14" fontWeight="800">
            CO₂
          </text>
        </g>
      )}

      {/* O2 exiting to right */}
      {active.has("o2") && (
        <g className="bks-fade-in" style={{ animationDelay: "0.35s" }}>
          <line x1="222" y1="100" x2="278" y2="86" stroke="#6ee7b7" strokeWidth="3.5" strokeLinecap="round" />
          <polygon points="282,85 270,82 273,93" fill="#6ee7b7" />
          <text x="266" y="72" textAnchor="middle" fill="#6ee7b7" fontSize="15" fontWeight="800">
            O₂
          </text>
        </g>
      )}

      {/* Glucose spark inside leaf */}
      {active.has("glucose") && (
        <g className="bks-lit-pulse" style={{ transformOrigin: "160px 98px" }}>
          <circle cx="160" cy="98" r="16" fill="#fef08a" opacity="0.92" />
          <text x="160" y="103" textAnchor="middle" fill="#78350f" fontSize="11" fontWeight="800">
            Food
          </text>
        </g>
      )}
    </svg>
  );
}

