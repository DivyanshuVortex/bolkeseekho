// components/visuals/registry.tsx — exhaustive VisualSpec → 2D SVG or 3D Three.js renderer

import React from "react";
import dynamic from "next/dynamic";
import type { VisualSpec } from "@/lib/types";
import { clampVisualSpec } from "@/lib/lessons/schema";
import { Pizza } from "@/components/visuals/Pizza";
import { Bar } from "@/components/visuals/Bar";
import { NumberLine } from "@/components/visuals/NumberLine";
import { Roti } from "@/components/visuals/Roti";
import { Orbit } from "@/components/visuals/Orbit";
import { LightRay } from "@/components/visuals/LightRay";
import { Leaf } from "@/components/visuals/Leaf";
import { WaterCycle } from "@/components/visuals/WaterCycle";

export const ThreeSceneLazy = dynamic(
  () => import("@/components/visuals/ThreeScene").then((m) => m.ThreeScene),
  { ssr: false }
);

/** Render any VisualSpec safely as 2D SVG (props clamped, exhaustive switch). */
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
        return <Roti pieces={spec.pieces} people={spec.people} />;
      case "orbit":
        return <Orbit focus={spec.focus} labels={spec.labels} />;
      case "lightray":
        return <LightRay scene={spec.scene} />;
      case "leaf":
        return <Leaf show={spec.show} />;
      case "watercycle":
        return <WaterCycle stage={spec.stage} />;
      case "scene3d":
        return <ThreeSceneLazy spec={spec} />;
    }
  })();

  return (
    <div
      key={stepKey}
      style={{
        width: "100%",
        height: "100%",
        maxWidth: "480px",
        maxHeight: "320px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {inner}
    </div>
  );
}
