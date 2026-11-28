// components/visuals/Bar.tsx — animated SVG chocolate bar for fractions

import React from "react";

export interface BarProps {
  parts: number;
  lit: number[];
  label?: string;
}

export function Bar({ parts, lit, label }: BarProps) {
  const safeParts = Math.max(1, Math.min(12, Math.round(parts)));
  const litSet = new Set(lit);

  const cols = safeParts <= 8 ? safeParts : Math.ceil(safeParts / 2);
  const rows = safeParts <= 8 ? 1 : 2;

  const totalW = 264;
  const gap = 4;
  const cellW = (totalW - gap * (cols - 1)) / cols;
  const cellH = rows === 1 ? 56 : 42;
  const startX = (320 - totalW) / 2;
  const startY = label ? (rows === 1 ? 52 : 34) : rows === 1 ? 72 : 52;

  return (
    <svg
      viewBox="0 0 320 200"
      width="100%"
      height="100%"
      role="img"
      aria-label={`Chocolate bar with ${safeParts} pieces, ${lit.length} selected`}
      style={{ width: "100%", height: "100%", maxHeight: "460px" }}
    >
      {/* Wrapper tray */}
      <rect
        x={startX - 8}
        y={startY - 8}
        width={totalW + 16}
        height={rows * cellH + (rows - 1) * gap + 16}
        rx="12"
        fill="#3b2314"
        stroke="#78492a"
        strokeWidth="2"
      />

      {Array.from({ length: safeParts }, (_, idx) => {
        const row = Math.floor(idx / cols);
        const col = idx % cols;
        const x = startX + col * (cellW + gap);
        const y = startY + row * (cellH + gap);
        const isLit = litSet.has(idx);

        return (
          <g
            key={idx}
            className={isLit ? "bks-bar-lift" : "bks-pop-in"}
            style={{
              transformOrigin: `${x + cellW / 2}px ${y + cellH / 2}px`,
              animationDelay: `${idx * 0.05}s`,
            }}
          >
            <rect
              x={x}
              y={y}
              width={cellW}
              height={cellH}
              rx="6"
              fill={isLit ? "#f59e0b" : "#6b3e26"}
              stroke={isLit ? "#fef3c7" : "#4a2a18"}
              strokeWidth="2"
            />
            {/* Inner chocolate bevel */}
            <rect
              x={x + 4}
              y={y + 4}
              width={Math.max(4, cellW - 8)}
              height={Math.max(4, cellH - 8)}
              rx="3"
              fill="none"
              stroke={isLit ? "#fde68a" : "#8b5a3c"}
              strokeWidth="1.5"
              opacity="0.7"
            />
          </g>
        );
      })}

      {label && (
        <g className="bks-fade-in" style={{ animationDelay: "0.35s" }}>
          <rect
            x={124}
            y={136}
            width="72"
            height="42"
            rx="10"
            fill="#1e293b"
            stroke="#f59e0b"
            strokeWidth="2"
          />
          <text
            x="160"
            y="165"
            textAnchor="middle"
            fill="#fef3c7"
            fontSize="24"
            fontWeight="800"
          >
            {label}
          </text>
        </g>
      )}
    </svg>
  );
}

