// components/visuals/registry.tsx — exhaustive VisualSpec → SVG renderer with clamping

import React from "react";
import type { VisualSpec } from "@/lib/types";
import { clampVisualSpec } from "@/lib/lessons/schema";
import { Pizza } from "@/components/visuals/Pizza";
import { Bar } from "@/components/visuals/Bar";
import { NumberLine } from "@/components/visuals/NumberLine";

/** Render any VisualSpec safely (props clamped, exhaustive switch). */
export function renderVisual(rawSpec: VisualSpec, stepKey?: string): React.ReactNode {
  const spec = clampVisualSpec(rawSpec);

  const inner = (() => {
    switch (spec.type) {
      case "pizza":
        return (
          <Pizza
            slices={spec.slices}
            lit={spec.lit}
            label={spec.label}
            pulseParts={spec.pulseParts}
          />
        );
      case "bar":
        return <Bar parts={spec.parts} lit={spec.lit} label={spec.label} />;
      case "numberline":
        return (
          <NumberLine
            divisions={spec.divisions}
            hopTo={spec.hopTo}
            label={spec.label}
          />
        );
      case "roti":
      case "orbit":
      case "lightray":
      case "leaf":
      case "watercycle":
        // Full SVG components for lessons 2–5 arrive in Phase 7; safe placeholder until then
        return (
          <svg
            viewBox="0 0 320 200"
            width="100%"
            height="100%"
            role="img"
            aria-label={spec.type}
            style={{ maxHeight: "200px" }}
          >
            <rect
              x="40"
              y="30"
              width="240"
              height="140"
              rx="16"
              fill="#1e293b"
              stroke="#334155"
              strokeWidth="2"
            />
            <text
              x="160"
              y="106"
              textAnchor="middle"
              fill="#fef3c7"
              fontSize="20"
              fontWeight="700"
            >
              {spec.type.toUpperCase()}
            </text>
          </svg>
        );
    }
  })();

  return (
    <div
      key={stepKey}
      style={{
        width: "100%",
        maxWidth: "340px",
        height: "200px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {inner}
    </div>
  );
}
