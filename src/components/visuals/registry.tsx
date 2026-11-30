// components/visuals/registry.tsx — generic VisualSpec -> 2D Diagram or 3D Three.js renderer

import React from "react";
import dynamic from "next/dynamic";
import type { VisualPatch, VisualSpec } from "@/lib/types";
import { clampVisualSpec } from "@/lib/lessons/schema";
import { Diagram2D, scene3dToDiagram2D } from "@/components/visuals/Diagram2D";

export const ThreeSceneLazy = dynamic(
  () => import("@/components/visuals/ThreeScene").then((m) => m.ThreeScene),
  { ssr: false }
);

/** Render any generic VisualSpec in 2D SVG mode cleanly. */
export function renderVisual(
  rawSpec: VisualSpec,
  stepKey?: string,
  onSelectLabel?: (label: string) => void,
  patch?: VisualPatch
): React.ReactNode {
  const spec = clampVisualSpec(rawSpec);

  let inner: React.ReactNode;
  switch (spec.type) {
    case "diagram2d":
      inner = (
        <Diagram2D
          spec={spec}
          onSelectLabel={onSelectLabel}
          activeLayoutId={patch?.layoutActiveId}
          badge={patch?.badge}
          zoomRegion={patch?.zoomRegion}
        />
      );
      break;
    case "bundle":
      inner = (
        <Diagram2D
          spec={spec.diagram2d}
          onSelectLabel={onSelectLabel}
          activeLayoutId={patch?.layoutActiveId}
          badge={patch?.badge}
          zoomRegion={patch?.zoomRegion}
        />
      );
      break;
    case "scene3d":
      inner = (
        <Diagram2D
          spec={scene3dToDiagram2D(spec)}
          onSelectLabel={onSelectLabel}
          activeLayoutId={patch?.layoutActiveId}
          badge={patch?.badge}
          zoomRegion={patch?.zoomRegion}
        />
      );
      break;
  }

  return (
    <div
      key={stepKey}
      style={{
        width: "100%",
        height: "100%",
        padding: "0.35rem",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {inner}
    </div>
  );
}
