// components/visuals/Roti.tsx — animated SVG roti shared among people

import React from "react";

export interface RotiProps {
  pieces: number;
  people: number;
}

function polarToXY(cx: number, cy: number, r: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

export function Roti({ pieces, people }: RotiProps) {
  const safePieces = Math.max(1, Math.min(12, Math.round(pieces)));
  const safePeople = Math.max(1, Math.min(8, Math.round(people)));

  const cx = 92;
  const cy = 100;
  const r = 56;
  const stepDeg = 360 / safePieces;

  const avatarStartY = 34;
  const avatarGap = safePeople > 1 ? Math.min(44, 132 / safePeople) : 0;

  return (
    <svg
      viewBox="0 0 320 200"
      width="100%"
      height="100%"
      role="img"
      aria-label={`Roti in ${safePieces} pieces shared among ${safePeople} people`}
      style={{ width: "100%", height: "100%", maxHeight: "460px" }}
    >
      {/* Roti base */}
      <g className="bks-pop-in" style={{ transformOrigin: `${cx}px ${cy}px` }}>
        <circle cx={cx} cy={cy} r={r + 4} fill="#b45309" />
        <circle cx={cx} cy={cy} r={r} fill="#f5d08a" />
        {/* Light toasted spots */}
        <circle cx={cx - 18} cy={cy - 15} r="5" fill="#d97706" opacity="0.4" />
        <circle cx={cx + 15} cy={cy + 14} r="6" fill="#d97706" opacity="0.4" />
        <circle cx={cx + 18} cy={cy - 18} r="4" fill="#d97706" opacity="0.35" />
      </g>

      {/* Cut lines */}
      {safePieces > 1 &&
        Array.from({ length: safePieces }, (_, i) => {
          const p = polarToXY(cx, cy, r, i * stepDeg);
          return (
            <line
              key={i}
              x1={cx}
              y1={cy}
              x2={p.x}
              y2={p.y}
              stroke="#92400e"
              strokeWidth="2.5"
              className="bks-cut-grow"
              style={{
                transformOrigin: `${cx}px ${cy}px`,
                animationDelay: `${i * 0.08}s`,
              }}
            />
          );
        })}

      {/* People avatars on the right */}
      {Array.from({ length: safePeople }, (_, i) => {
        const ay =
          safePeople === 1 ? cy : avatarStartY + i * avatarGap + 14;
        const ax = 248;
        return (
          <g
            key={i}
            className="bks-fade-in"
            style={{ animationDelay: `${0.15 + i * 0.1}s` }}
          >
            {/* Slide-in small roti piece */}
            <circle
              cx={ax - 34}
              cy={ay}
              r="11"
              fill="#f5d08a"
              stroke="#b45309"
              strokeWidth="2"
              className="bks-pop-in"
              style={{
                transformOrigin: `${ax - 34}px ${ay}px`,
                animationDelay: `${0.35 + i * 0.12}s`,
              }}
            />
            {/* Friendly avatar circle face */}
            <circle
              cx={ax}
              cy={ay}
              r="16"
              fill="#38bdf8"
              stroke="#0284c7"
              strokeWidth="2"
            />
            <circle cx={ax - 5} cy={ay - 3} r="2" fill="#0f172a" />
            <circle cx={ax + 5} cy={ay - 3} r="2" fill="#0f172a" />
            <path
              d={`M ${ax - 5} ${ay + 4} Q ${ax} ${ay + 9} ${ax + 5} ${ay + 4}`}
              fill="none"
              stroke="#0f172a"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </svg>
  );
}

