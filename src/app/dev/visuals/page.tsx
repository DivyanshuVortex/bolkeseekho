"use client";

/**
 * /dev/visuals — Gallery of every visual and parameter variant (spec §10)
 */

import React from "react";
import type { VisualSpec } from "@/lib/types";
import { renderVisual } from "@/components/visuals/registry";

const VARIANTS: Array<{ title: string; spec: VisualSpec }> = [
  { title: "Pizza: 1 whole (slices: 1)", spec: { type: "pizza", slices: 1, lit: [] } },
  { title: "Pizza: 4 slices, cut", spec: { type: "pizza", slices: 4, lit: [] } },
  {
    title: "Pizza: 4 slices, 1 lit (1/4)",
    spec: { type: "pizza", slices: 4, lit: [0], label: "1/4" },
  },
  {
    title: "Pizza: 4 slices, 1 lit, pulseParts (den → num)",
    spec: { type: "pizza", slices: 4, lit: [0], label: "1/4", pulseParts: true },
  },
  {
    title: "Pizza: 4 slices, 3 lit (3/4)",
    spec: { type: "pizza", slices: 4, lit: [0, 1, 2], label: "3/4" },
  },
  {
    title: "Pizza: 8 slices, 2 lit (2/8)",
    spec: { type: "pizza", slices: 8, lit: [0, 1], label: "2/8" },
  },
  {
    title: "Pizza: clamped out-of-range test (slices: 99, lit: [0, 50])",
    spec: { type: "pizza", slices: 99, lit: [0, 50], label: "1/12" },
  },
  {
    title: "Bar (chocolate): 8 parts, 2 lit (2/8)",
    spec: { type: "bar", parts: 8, lit: [0, 1], label: "2/8" },
  },
  {
    title: "Bar (chocolate): 4 parts, 1 lit (1/4)",
    spec: { type: "bar", parts: 4, lit: [0], label: "1/4" },
  },
  {
    title: "Bar (chocolate): 12 parts (2 rows), 5 lit",
    spec: { type: "bar", parts: 12, lit: [0, 1, 2, 3, 4], label: "5/12" },
  },
  {
    title: "NumberLine: 8 divisions, hopTo 2 (2/8)",
    spec: { type: "numberline", divisions: 8, hopTo: 2, label: "2/8" },
  },
  {
    title: "NumberLine: 4 divisions, hopTo 3 (3/4)",
    spec: { type: "numberline", divisions: 4, hopTo: 3, label: "3/4" },
  },
  {
    title: "Roti: 4 pieces shared among 4 people",
    spec: { type: "roti", pieces: 4, people: 4 },
  },
  {
    title: "Roti: 3 ingredients for 1 person",
    spec: { type: "roti", pieces: 3, people: 1 },
  },
  {
    title: "Orbit: all planets with labels",
    spec: { type: "orbit", focus: "all", labels: true },
  },
  {
    title: "Orbit: focus Sun + Mercury",
    spec: { type: "orbit", focus: "sun", labels: true },
  },
  {
    title: "Orbit: focus Earth",
    spec: { type: "orbit", focus: "earth", labels: true },
  },
  {
    title: "LightRay: straight",
    spec: { type: "lightray", scene: "straight" },
  },
  {
    title: "LightRay: shadow",
    spec: { type: "lightray", scene: "shadow" },
  },
  {
    title: "LightRay: mirror",
    spec: { type: "lightray", scene: "mirror" },
  },
  {
    title: "Leaf: all photosynthesis inputs & outputs",
    spec: { type: "leaf", show: ["sun", "water", "co2", "o2", "glucose"] },
  },
  {
    title: "WaterCycle: all stages",
    spec: { type: "watercycle", stage: "all" },
  },
  {
    title: "WaterCycle: evaporation",
    spec: { type: "watercycle", stage: "evaporation" },
  },
  {
    title: "WaterCycle: rain",
    spec: { type: "watercycle", stage: "rain" },
  },
];

export default function VisualsGalleryPage() {
  return (
    <main
      style={{
        maxWidth: "760px",
        margin: "0 auto",
        padding: "1.5rem 1rem 3rem",
        overflowY: "auto",
        height: "100dvh",
      }}
    >
      <h1 style={{ fontSize: "1.5rem", margin: "0 0 0.5rem", color: "#fef3c7" }}>
        🎨 /dev/visuals — SVG Visual Gallery
      </h1>
      <p style={{ color: "#94a3b8", marginTop: 0, fontSize: "0.9rem" }}>
        Phase 2 gallery: Pizza, Chocolate Bar, and Number Line variants with prop clamping.
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
          gap: "1rem",
        }}
      >
        {VARIANTS.map((v, i) => (
          <div
            key={i}
            style={{
              background: "#1e293b",
              border: "1px solid #334155",
              borderRadius: "0.75rem",
              padding: "1rem",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <h2
              style={{
                fontSize: "0.85rem",
                color: "#cbd5e1",
                margin: "0 0 0.5rem",
                textAlign: "center",
              }}
            >
              {v.title}
            </h2>
            {renderVisual(v.spec, `gallery-${i}`)}
          </div>
        ))}
      </div>
    </main>
  );
}

