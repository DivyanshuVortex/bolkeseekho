// components/visuals/Pizza.tsx — animated SVG pizza for fraction steps

import React from "react";

export interface PizzaProps {
  slices: number;
  lit: number[];
  label?: string;
  pulseParts?: boolean;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function sectorPath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
): string {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return [
    `M ${cx} ${cy}`,
    `L ${start.x.toFixed(2)} ${start.y.toFixed(2)}`,
    `A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function FractionBadge({
  label,
  x,
  y,
  pulseParts,
}: {
  label: string;
  x: number;
  y: number;
  pulseParts?: boolean;
}) {
  const parts = label.split("/");
  if (parts.length !== 2) {
    return (
      <g className="bks-fade-in" style={{ animationDelay: "0.25s" }}>
        <text
          x={x}
          y={y + 8}
          textAnchor="middle"
          fill="#fef3c7"
          fontSize="30"
          fontWeight="800"
        >
          {label}
        </text>
      </g>
    );
  }

  const [num, den] = parts;
  return (
    <g className="bks-fade-in" style={{ animationDelay: "0.25s" }}>
      <rect
        x={x - 36}
        y={y - 46}
        width="72"
        height="92"
        rx="14"
        fill="#1e293b"
        stroke="#f59e0b"
        strokeWidth="2"
      />
      {/* Numerator (top) pulses second when pulseParts is enabled */}
      <g
        className={pulseParts ? "bks-part-highlight" : undefined}
        style={{
          transformOrigin: `${x}px ${y - 20}px`,
          animationDelay: pulseParts ? "2.1s" : undefined,
        }}
      >
        <text
          x={x}
          y={y - 10}
          textAnchor="middle"
          fill={pulseParts ? "#fbbf24" : "#fef3c7"}
          fontSize="28"
          fontWeight="800"
        >
          {num}
        </text>
      </g>

      <line
        x1={x - 20}
        y1={y}
        x2={x + 20}
        y2={y}
        stroke="#f59e0b"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      {/* Denominator (bottom) pulses first when pulseParts is enabled */}
      <g
        className={pulseParts ? "bks-part-highlight" : undefined}
        style={{
          transformOrigin: `${x}px ${y + 24}px`,
          animationDelay: pulseParts ? "0.3s" : undefined,
        }}
      >
        <text
          x={x}
          y={y + 34}
          textAnchor="middle"
          fill={pulseParts ? "#38bdf8" : "#fef3c7"}
          fontSize="28"
          fontWeight="800"
        >
          {den}
        </text>
      </g>
    </g>
  );
}

export function Pizza({ slices, lit, label, pulseParts }: PizzaProps) {
  const safeSlices = Math.max(1, Math.min(12, Math.round(slices)));
  const litSet = new Set(lit);
  const cx = label ? 112 : 160;
  const cy = 100;
  const r = 72;
  const stepDeg = 360 / safeSlices;

  return (
    <svg
      viewBox="0 0 320 200"
      width="100%"
      height="100%"
      role="img"
      aria-label={`Pizza with ${safeSlices} slices${lit.length ? `, ${lit.length} highlighted` : ""}`}
      style={{ width: "100%", height: "100%", maxHeight: "460px" }}
    >
      {/* Crust outer ring */}
      <g className="bks-pop-in" style={{ transformOrigin: `${cx}px ${cy}px` }}>
        <circle cx={cx} cy={cy} r={r + 8} fill="#b45309" />
        <circle cx={cx} cy={cy} r={r} fill="#fde68a" />
      </g>

      {/* Single whole pizza or sectors */}
      {safeSlices === 1 ? (
        <g className="bks-pop-in" style={{ transformOrigin: `${cx}px ${cy}px` }}>
          <circle
            cx={cx}
            cy={cy}
            r={r - 1}
            fill={litSet.has(0) ? "#f59e0b" : "#fcd34d"}
            stroke="#92400e"
            strokeWidth="2"
          />
          {/* Decorative pepperoni dots */}
          <circle cx={cx - 24} cy={cy - 18} r="7" fill="#dc2626" opacity="0.85" />
          <circle cx={cx + 22} cy={cy - 20} r="7" fill="#dc2626" opacity="0.85" />
          <circle cx={cx - 12} cy={cy + 24} r="7" fill="#dc2626" opacity="0.85" />
          <circle cx={cx + 26} cy={cy + 16} r="7" fill="#dc2626" opacity="0.85" />
        </g>
      ) : (
        <>
          {Array.from({ length: safeSlices }, (_, idx) => {
            const start = idx * stepDeg;
            const end = (idx + 1) * stepDeg;
            const mid = (start + end) / 2;
            const isLit = litSet.has(idx);
            const offset = isLit ? 6 : 0;
            const midRad = ((mid - 90) * Math.PI) / 180;
            const dx = offset * Math.cos(midRad);
            const dy = offset * Math.sin(midRad);
            const pep = polarToCartesian(cx, cy, r * 0.56, mid);

            return (
              <g
                key={idx}
                className={isLit ? "bks-lit-pulse" : undefined}
                style={{
                  transformOrigin: `${cx}px ${cy}px`,
                  transform: isLit ? `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)` : undefined,
                }}
              >
                <path
                  d={sectorPath(cx, cy, r, start, end)}
                  fill={isLit ? "#f59e0b" : "#fde68a"}
                  stroke="#92400e"
                  strokeWidth="2.5"
                />
                <circle
                  cx={pep.x}
                  cy={pep.y}
                  r={safeSlices > 8 ? 4 : 5.5}
                  fill={isLit ? "#b91c1c" : "#dc2626"}
                  opacity={isLit ? 0.95 : 0.7}
                />
              </g>
            );
          })}

          {/* Animated cut lines */}
          {Array.from({ length: safeSlices }, (_, idx) => {
            const edge = polarToCartesian(cx, cy, r + 6, idx * stepDeg);
            return (
              <line
                key={`cut-${idx}`}
                x1={cx}
                y1={cy}
                x2={edge.x}
                y2={edge.y}
                stroke="#78350f"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="bks-cut-grow"
                style={{
                  transformOrigin: `${cx}px ${cy}px`,
                  animationDelay: `${idx * 0.06}s`,
                }}
              />
            );
          })}
        </>
      )}

      {label && (
        <FractionBadge
          label={label}
          x={252}
          y={100}
          pulseParts={pulseParts}
        />
      )}
    </svg>
  );
}

