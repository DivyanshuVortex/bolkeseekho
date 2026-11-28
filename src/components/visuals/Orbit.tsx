// components/visuals/Orbit.tsx — animated SVG solar system with 8 planets

import React from "react";

export interface OrbitProps {
  focus: "all" | "sun" | "earth";
  labels: boolean;
}

const PLANETS = [
  { name: "Mercury", r: 30, size: 4.5, color: "#cbd5e1", dur: "6s", angle: 315 },
  { name: "Venus", r: 40, size: 5.5, color: "#fde68a", dur: "9s", angle: 40 },
  { name: "Earth", r: 52, size: 6.5, color: "#38bdf8", dur: "12s", angle: 215 },
  { name: "Mars", r: 64, size: 5.5, color: "#f87171", dur: "16s", angle: 120 },
  { name: "Jupiter", r: 78, size: 9.5, color: "#fb923c", dur: "22s", angle: 345 },
  { name: "Saturn", r: 92, size: 8, color: "#fcd34d", dur: "28s", angle: 155, ring: true },
  { name: "Uranus", r: 104, size: 6, color: "#67e8f9", dur: "34s", angle: 260 },
  { name: "Neptune", r: 114, size: 6, color: "#60a5fa", dur: "40s", angle: 75 },
];

export function Orbit({ focus, labels }: OrbitProps) {
  const cx = 160;
  const cy = 105;

  return (
    <svg
      viewBox="0 0 320 210"
      width="100%"
      height="100%"
      role="img"
      aria-label={`Solar system orbit focused on ${focus}`}
      style={{ width: "100%", height: "100%", maxHeight: "480px" }}
    >
      {/* Orbit rings */}
      {PLANETS.map((p) => (
        <circle
          key={`ring-${p.name}`}
          cx={cx}
          cy={cy}
          r={p.r}
          fill="none"
          stroke="#475569"
          strokeWidth="1.2"
          strokeDasharray={p.name === "Earth" || p.name === "Mercury" ? undefined : "3 3"}
          opacity={focus === "sun" && p.name !== "Mercury" ? 0.25 : 0.7}
        />
      ))}

      {/* Sun at the center */}
      <g
        className="bks-lit-pulse"
        style={{
          transformOrigin: `${cx}px ${cy}px`,
          opacity: focus === "earth" ? 0.55 : 1,
        }}
      >
        <circle cx={cx} cy={cy} r="21" fill="#f59e0b" opacity="0.25" />
        <circle cx={cx} cy={cy} r="14" fill="#fbbf24" />
        {labels && (
          <text
            x={cx}
            y={cy + 3}
            textAnchor="middle"
            fill="#451a03"
            fontSize="9"
            fontWeight="800"
          >
            Sun
          </text>
        )}
      </g>

      {/* Planets */}
      {PLANETS.map((p) => {
        const isEarth = p.name === "Earth";
        const isMerc = p.name === "Mercury";
        const dimmed =
          (focus === "sun" && !isMerc) || (focus === "earth" && !isEarth);

        const rad = (p.angle * Math.PI) / 180;
        const px = cx + p.r * Math.cos(rad);
        const py = cy + p.r * Math.sin(rad);

        return (
          <g
            key={p.name}
            style={{
              transformOrigin: `${cx}px ${cy}px`,
              animation: `bks-orbit-spin ${p.dur} linear infinite`,
              opacity: dimmed ? 0.25 : 1,
            }}
          >
            {p.ring && (
              <ellipse
                cx={px}
                cy={py}
                rx={p.size + 5}
                ry={3.5}
                fill="none"
                stroke="#fde68a"
                strokeWidth="1.8"
              />
            )}
            <circle
              cx={px}
              cy={py}
              r={p.size}
              fill={p.color}
              stroke={
                (isEarth && focus === "earth") || (isMerc && focus === "sun")
                  ? "#ffffff"
                  : "none"
              }
              strokeWidth="2"
            />
            {labels && (isMerc || isEarth || p.name === "Jupiter" || p.name === "Saturn") && (
              <text
                x={px}
                y={py - p.size - 4}
                textAnchor="middle"
                fill="#f8fafc"
                fontSize="10"
                fontWeight="700"
              >
                {p.name}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
