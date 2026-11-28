// components/visuals/NumberLine.tsx — animated SVG number line 0 to 1 with hops

import React from "react";

export interface NumberLineProps {
  divisions: number;
  hopTo?: number;
  label?: string;
}

export function NumberLine({ divisions, hopTo, label }: NumberLineProps) {
  const safeDiv = Math.max(1, Math.min(12, Math.round(divisions)));
  const safeHop =
    hopTo !== undefined ? Math.max(0, Math.min(safeDiv, Math.round(hopTo))) : 0;

  const x0 = 36;
  const x1 = 284;
  const lineY = 128;
  const stepW = (x1 - x0) / safeDiv;

  const targetX = x0 + safeHop * stepW;

  return (
    <svg
      viewBox="0 0 320 200"
      width="100%"
      height="100%"
      role="img"
      aria-label={`Number line from 0 to 1 in ${safeDiv} divisions${hopTo !== undefined ? `, hopping to ${safeHop}` : ""}`}
      style={{ width: "100%", height: "100%", maxHeight: "460px" }}
    >
      {/* Main axis */}
      <line
        x1={x0}
        y1={lineY}
        x2={x1}
        y2={lineY}
        stroke="#94a3b8"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Highlighted distance */}
      {safeHop > 0 && (
        <line
          x1={x0}
          y1={lineY}
          x2={targetX}
          y2={lineY}
          stroke="#f59e0b"
          strokeWidth="5"
          strokeLinecap="round"
          className="bks-fade-in"
        />
      )}

      {/* Ticks */}
      {Array.from({ length: safeDiv + 1 }, (_, i) => {
        const tx = x0 + i * stepW;
        const isEnd = i === 0 || i === safeDiv;
        const isReached = i <= safeHop;
        return (
          <g key={i}>
            <line
              x1={tx}
              y1={lineY - (isEnd ? 12 : 7)}
              x2={tx}
              y2={lineY + (isEnd ? 12 : 7)}
              stroke={isReached ? "#fbbf24" : "#64748b"}
              strokeWidth={isEnd ? 3 : 2}
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {/* 0 and 1 endpoint labels */}
      <text
        x={x0}
        y={lineY + 32}
        textAnchor="middle"
        fill="#e2e8f0"
        fontSize="18"
        fontWeight="700"
      >
        0
      </text>
      <text
        x={x1}
        y={lineY + 32}
        textAnchor="middle"
        fill="#e2e8f0"
        fontSize="18"
        fontWeight="700"
      >
        1
      </text>

      {/* Hop arcs */}
      {Array.from({ length: safeHop }, (_, i) => {
        const sx = x0 + i * stepW;
        const ex = x0 + (i + 1) * stepW;
        const mx = (sx + ex) / 2;
        const arcH = Math.min(34, Math.max(18, stepW * 0.65));
        const d = `M ${sx} ${lineY - 6} Q ${mx} ${lineY - arcH - 10} ${ex} ${lineY - 6}`;
        return (
          <path
            key={`hop-${i}`}
            d={d}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="3"
            strokeLinecap="round"
            className="bks-fade-in"
            style={{ animationDelay: `${0.15 + i * 0.25}s` }}
          />
        );
      })}

      {/* Landing marker */}
      {hopTo !== undefined && (
        <g
          className="bks-pop-in"
          style={{
            transformOrigin: `${targetX}px ${lineY}px`,
            animationDelay: `${0.2 + safeHop * 0.25}s`,
          }}
        >
          <circle
            cx={targetX}
            cy={lineY}
            r="9"
            fill="#f59e0b"
            stroke="#fef3c7"
            strokeWidth="3"
          />
          {label && (
            <g>
              <rect
                x={targetX - 28}
                y={lineY - 82}
                width="56"
                height="34"
                rx="8"
                fill="#1e293b"
                stroke="#f59e0b"
                strokeWidth="2"
              />
              <text
                x={targetX}
                y={lineY - 58}
                textAnchor="middle"
                fill="#fef3c7"
                fontSize="20"
                fontWeight="800"
              >
                {label}
              </text>
            </g>
          )}
        </g>
      )}
    </svg>
  );
}

