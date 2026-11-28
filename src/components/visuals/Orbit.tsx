// components/visuals/Orbit.tsx — animated SVG solar system with 8 planets

import React from "react";

export interface OrbitProps {
  focus: "all" | "sun" | "earth";
  labels: boolean;
}

const PLANETS = [
  { name: "Mercury", r: 26, size: 3.5, color: "#cbd5e1", dur: "5s", angle: 35 },
  { name: "Venus", r: 34, size: 4.5, color: "#fde68a", dur: "7s", angle: 120 },
  { name: "Earth", r: 44, size: 5.5, color: "#38bdf8", dur: "10s", angle: 210 },
  { name: "Mars", r: 54, size: 4.5, color: "#f87171", dur: "13s", angle: 300 },
  { name: "Jupiter", r: 66, size: 8, color: "#fb923c", dur: "18s", angle: 70 },
  { name: "Saturn", r: 78, size: 7, color: "#fcd34d", dur: "24s", angle: 165, ring: true },
  { name: "Uranus", r: 88, size: 5, color: "#67e8f9", dur: "30s", angle: 255 },
  { name: "Neptune", r: 96, size: 5, color: "#60a5fa", dur: "36s", angle: 15 },
];

export function Orbit({ focus, labels }: OrbitProps) {
  const cx = 160;
  const cy = 100;

  return (
    <svg
      viewBox="0 0 320 200"
      width="100%"
      height="100%"
      role="img"
      aria-label={`Solar system orbit focused on ${focus}`}
      style={{ maxHeight: "200px" }}
    >
      {/* Orbit rings */}
      {PLANETS.map((p) => (
        <circle
          key={`ring-${p.name}`}
          cx={cx}
          cy={cy}
          r={p.r}
          fill="none"
          stroke="#334155"
          strokeWidth="1"
          opacity={focus === "sun" ? 0.3 : 0.7}
        />
      ))}

      {/* Sun at the center */}
      <g
        className="bks-lit-pulse"
        style={{
          transformOrigin: `${cx}px ${cy}px`,
          opacity: focus === "earth" ? 0.45 : 1,
        }}
      >
        <circle cx={cx} cy={cy} r="16" fill="#f59e0b" opacity="0.35" />
        <circle cx={cx} cy={cy} r="11" fill="#fbbf24" />
        {labels && (
          <text
            x={cx}
            y={cy + 21}
            textAnchor="middle"
            fill="#fef3c7"
            fontSize="9"
            fontWeight="700"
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
              opacity: dimmed ? 0.28 : 1,
            }}
          >
            {p.ring && (
              <ellipse
                cx={px}
                cy={py}
                rx={p.size + 4}
                ry={3}
                fill="none"
                stroke="#fde68a"
                strokeWidth="1.5"
              />
            )}
            <circle
              cx={px}
              cy={py}
              r={p.size}
              fill={p.color}
              stroke={isEarth && focus === "earth" ? "#ffffff" : "none"}
              strokeWidth="1.5"
            />
            {labels && (isMerc || isEarth || focus === "all") && (
              <text
                x={px}
                y={py - p.size - 3}
                textAnchor="middle"
                fill="#e2e8f0"
                fontSize="8.5"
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

