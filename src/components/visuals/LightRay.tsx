// components/visuals/LightRay.tsx — animated SVG light rays, shadow, and mirror reflection

import React from "react";

export interface LightRayProps {
  scene: "straight" | "shadow" | "mirror";
}

function Torch({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 28} y={y - 11} width="32" height="22" rx="4" fill="#475569" />
      <polygon points={`${x + 4},${y - 13} ${x + 16},${y - 17} ${x + 16},${y + 17} ${x + 4},${y + 13}`} fill="#64748b" />
      <ellipse cx={x + 16} cy={y} rx="3" ry="15" fill="#fde047" />
    </g>
  );
}

export function LightRay({ scene }: LightRayProps) {
  if (scene === "straight") {
    return (
      <svg
        viewBox="0 0 320 200"
        width="100%"
        height="100%"
        role="img"
        aria-label="Light travelling in a straight line from a torch"
        style={{ width: "100%", height: "100%", maxHeight: "460px" }}
      >
        <Torch x={48} y={100} />
        <g className="bks-fade-in">
          <line x1="68" y1="90" x2="290" y2="78" stroke="#fde047" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
          <line x1="68" y1="100" x2="295" y2="100" stroke="#fef08a" strokeWidth="5" strokeLinecap="round" />
          <line x1="68" y1="110" x2="290" y2="122" stroke="#fde047" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
          {/* Arrowhead */}
          <polygon points="295,100 282,92 282,108" fill="#fef08a" />
        </g>
      </svg>
    );
  }

  if (scene === "shadow") {
    return (
      <svg
        viewBox="0 0 320 200"
        width="100%"
        height="100%"
        role="img"
        aria-label="A hand blocking light to cast a shadow on a wall"
        style={{ width: "100%", height: "100%", maxHeight: "460px" }}
      >
        {/* Wall */}
        <rect x="266" y="24" width="22" height="152" rx="4" fill="#94a3b8" />
        {/* Light cone reaching wall above/below hand */}
        <polygon points="66,92 266,34 266,166 66,108" fill="#fde047" opacity="0.24" />
        {/* Shadow cone behind hand */}
        <polygon points="164,72 266,54 266,146 164,128" fill="#0f172a" opacity="0.88" className="bks-fade-in" />
        {/* Dark shadow patch on the wall */}
        <rect x="266" y="54" width="12" height="92" fill="#020617" rx="2" />

        <Torch x={48} y={100} />

        {/* Hand-shaped blocker */}
        <g className="bks-pop-in" style={{ transformOrigin: "160px 100px" }}>
          <rect x="152" y="78" width="18" height="44" rx="7" fill="#fb923c" />
          <rect x="150" y="64" width="5" height="20" rx="2.5" fill="#fb923c" />
          <rect x="157" y="60" width="5" height="22" rx="2.5" fill="#fb923c" />
          <rect x="164" y="64" width="5" height="20" rx="2.5" fill="#fb923c" />
        </g>
      </svg>
    );
  }

  // mirror scene
  return (
    <svg
      viewBox="0 0 320 200"
      width="100%"
      height="100%"
      role="img"
      aria-label="Light ray bouncing off a mirror"
      style={{ width: "100%", height: "100%", maxHeight: "460px" }}
    >
      {/* Mirror at bottom */}
      <line x1="80" y1="154" x2="240" y2="154" stroke="#38bdf8" strokeWidth="7" strokeLinecap="round" />
      <line x1="80" y1="160" x2="240" y2="160" stroke="#64748b" strokeWidth="4" strokeDasharray="6 4" />

      {/* Normal dashed line */}
      <line x1="160" y1="48" x2="160" y2="154" stroke="#475569" strokeWidth="2" strokeDasharray="4 4" />

      {/* Incoming ray */}
      <g className="bks-fade-in">
        <line x1="60" y1="54" x2="160" y2="152" stroke="#fde047" strokeWidth="4.5" strokeLinecap="round" />
        <polygon points="122,115 111,111 116,102" fill="#fde047" />
      </g>

      {/* Reflected ray */}
      <g className="bks-fade-in" style={{ animationDelay: "0.35s" }}>
        <line x1="160" y1="152" x2="260" y2="54" stroke="#f59e0b" strokeWidth="4.5" strokeLinecap="round" />
        <polygon points="248,66 235,69 243,78" fill="#f59e0b" />
      </g>

      {/* Equal angle arcs */}
      <path d="M 134 128 A 34 34 0 0 1 160 118" fill="none" stroke="#38bdf8" strokeWidth="2" />
      <path d="M 160 118 A 34 34 0 0 1 186 128" fill="none" stroke="#38bdf8" strokeWidth="2" />
    </svg>
  );
}

