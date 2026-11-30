"use client";

/**
 * /dev/visuals — Generic 2D Diagram & 3D Scene Gallery
 */

import React from "react";
import type { VisualSpec } from "@/lib/types";
import { renderVisual, ThreeSceneLazy } from "@/components/visuals/registry";
import { fractionsLesson } from "@/lib/lessons/library/fractions";
import { solarSystemLesson } from "@/lib/lessons/library/solarSystem";

const VARIANTS: Array<{ title: string; spec: VisualSpec }> = [
  {
    title: "Showcase 1 — Solar System (Step 2 Orbits)",
    spec: solarSystemLesson.steps[1]!.visual!,
  },
  {
    title: "Showcase 1 — Solar System (Step 4 Earth)",
    spec: solarSystemLesson.steps[3]!.visual!,
  },
  {
    title: "Showcase 2 — Fractions (Step 3 = 1/4)",
    spec: fractionsLesson.steps[2]!.visual!,
  },
  {
    title: "Showcase 2 — Fractions Reteach (Number Line)",
    spec: fractionsLesson.reteach![1].visual,
  },
  {
    title: "Generic AI Blueprint — Electric Circuit",
    spec: {
      type: "bundle",
      diagram2d: {
        type: "diagram2d",
        theme: "lab",
        title: "Simple Electric Circuit",
        subtitle: "Closed loop lets electric current glow the bulb",
        elements: [
          { kind: "rect", x: 140, y: 210, w: 130, h: 130, rx: 16, fill: "#f59e0b", fillTo: "#b45309", stroke: "#fef3c7", label: "9V Battery" },
          { kind: "path", d: "M 270 245 L 480 140 L 690 245", fill: "none", stroke: "#38bdf8", strokeWidth: 6, animate: "flow" },
          { kind: "path", d: "M 690 315 L 480 420 L 270 315", fill: "none", stroke: "#64748b", strokeWidth: 6 },
          { kind: "circle", cx: 720, cy: 280, r: 54, fill: "#fef08a", fillTo: "#f59e0b", glow: true, animate: "pulse", label: "Bulb" },
          { kind: "arrow", x1: 310, y1: 215, x2: 465, y2: 132, color: "#fde047", strokeWidth: 4, dashed: true, animate: "flow", label: "Current Flow" },
        ],
      },
      scene3d: {
        type: "scene3d",
        theme: "lab",
        title: "3D Electric Circuit",
        objects: [
          { id: "batt", shape: "cylinder", position: [-2.2, 0.2, 0], radius: 0.52, scale: [1, 1.3, 1], color: "#f59e0b", texture: "metallic", label: "Battery" },
          { id: "wire_t", shape: "tube", position: [0, 0, 0], radius: 0.35, points: [[-2.0, 0.9, 0], [0, 1.4, 0.4], [2.1, 0.4, 0]], color: "#38bdf8" },
          { id: "wire_b", shape: "tube", position: [0, 0, 0], radius: 0.35, points: [[2.1, -0.3, 0], [0, -1.1, -0.3], [-2.0, -0.6, 0]], color: "#64748b" },
          { id: "bulb", shape: "sphere", position: [2.2, 0.25, 0], radius: 0.62, color: "#fef08a", texture: "glow", label: "Bulb", bob: true },
        ],
        arrows: [{ from: [-1.4, 1.4, 0.2], to: [1.4, 1.1, 0.2], color: "#fde047", label: "Current" }],
        particles: [{ kind: "spark", origin: [2.2, 0.25, 0], spread: 1.1, color: "#fef08a", count: 10 }],
      },
    },
  },
  {
    title: "New Macros & Shapes — Water Cycle + Wave/Helix/Grid 3D",
    spec: {
      type: "bundle",
      diagram2d: {
        type: "diagram2d",
        theme: "sky",
        title: "Auto-Layout Water Cycle Macro",
        subtitle: "Semantic cycle nodes with zero hand-coded coordinates",
        layout: {
          kind: "cycle",
          nodes: [
            { id: "evap", label: "Evaporation", color: "#fbbf24", icon: "☀️" },
            { id: "cond", label: "Condensation", color: "#a5b4fc", icon: "☁️" },
            { id: "prec", label: "Precipitation", color: "#38bdf8", icon: "🌧️" },
            { id: "coll", label: "Collection", color: "#34d399", icon: "🌊" },
          ],
          activeId: "evap",
        },
      },
      scene3d: {
        type: "scene3d",
        theme: "studio",
        title: "Wave, Helix, Wedge & Grid Shapes",
        objects: [
          { id: "wave1", shape: "wave", position: [-1.8, 0.5, 0], radius: 0.45, scale: [0.8, 1, 1], amplitude: 0.45, frequency: 2.4, color: "#38bdf8", label: "Sound Wave" },
          { id: "helix1", shape: "helix", position: [0.2, 0.2, 0], radius: 0.45, scale: [1, 1.1, 1], turns: 3, color: "#f472b6", label: "DNA Helix", spin: 0.5 },
          { id: "prism1", shape: "wedge", position: [2.1, 0.2, 0], scale: [1.1, 1.1, 1.1], color: "#fbbf24", texture: "glass", label: "Prism" },
          { id: "grid1", shape: "grid", position: [0, -1.5, 0], gridW: 5, gridH: 8, color: "#334155" },
        ],
      },
    },
  },
];

export default function VisualsGalleryPage() {
  return (
    <main
      style={{
        maxWidth: "1080px",
        margin: "0 auto",
        padding: "1.5rem 1rem 3rem",
        overflowY: "auto",
        height: "100dvh",
      }}
    >
      <h1 style={{ fontSize: "1.5rem", margin: "0 0 0.5rem", color: "#fef3c7" }}>
        🎨 /dev/visuals — Generic 2D Diagram & 3D Scene Gallery
      </h1>
      <p style={{ color: "#94a3b8", marginTop: 0, fontSize: "0.9rem" }}>
        Every visual renders cleanly through the generic 2D Diagram and 3D Three.js engines.
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        {VARIANTS.map((v, i) => (
          <div
            key={i}
            style={{
              background: "#1e293b",
              border: "1px solid #334155",
              borderRadius: "0.75rem",
              padding: "1rem",
            }}
          >
            <h2 style={{ fontSize: "0.95rem", color: "#cbd5e1", margin: "0 0 0.75rem" }}>
              {v.title}
            </h2>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", minHeight: "260px" }}>
              <div style={{ background: "#0f172a", borderRadius: "0.6rem", overflow: "hidden" }}>
                {renderVisual(v.spec, `gallery-2d-${i}`)}
              </div>
              <div style={{ background: "#0f172a", borderRadius: "0.6rem", overflow: "hidden", minHeight: "260px" }}>
                <ThreeSceneLazy spec={v.spec} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
