// tests/visuals.test.ts — device capability detection, 2D zoom clamping, and offline showcase assets

import { describe, expect, it } from "vitest";
import { classifyDeviceCapability } from "@/lib/visuals/capability";
import { computeZoomTransform } from "@/components/visuals/Diagram2D";
import { LIBRARY_LESSONS } from "@/lib/lessons";

describe("classifyDeviceCapability (adaptive 3D vs 2D)", () => {
  const highSignals = {
    hasWebGL: true,
    isSoftwareRenderer: false,
    maxTextureSize: 4096,
    cores: 8,
    memoryGb: 8,
    saveData: false,
  };

  it("enables 3D for high-config hardware-accelerated devices", () => {
    expect(classifyDeviceCapability(highSignals)).toEqual({
      tier: "high",
      can3d: true,
      reason: "hardware-3d-ready",
    });
  });

  it("falls back to 2D on low-memory, low-CPU, low-spec software WebGL, no-WebGL, or save-data devices", () => {
    expect(classifyDeviceCapability({ ...highSignals, hasWebGL: false }).can3d).toBe(false);
    expect(classifyDeviceCapability({ ...highSignals, isSoftwareRenderer: true, memoryGb: 2 }).can3d).toBe(false);
    expect(classifyDeviceCapability({ ...highSignals, memoryGb: 1 }).can3d).toBe(false);
    expect(classifyDeviceCapability({ ...highSignals, cores: 1 }).can3d).toBe(false);
    expect(classifyDeviceCapability({ ...highSignals, saveData: true }).can3d).toBe(false);
    expect(classifyDeviceCapability({ ...highSignals, maxTextureSize: 512 }).can3d).toBe(false);
  });
});

describe("computeZoomTransform (2D step focal zoom)", () => {
  it("returns identity transform when scale <= 1", () => {
    expect(computeZoomTransform(undefined)).toBe("scale(1) translate(0%, 0%)");
    expect(computeZoomTransform({ x: 0.2, y: 0.8, scale: 1 })).toBe("scale(1) translate(0%, 0%)");
  });

  it("centers focal point and clamps edge translation within bounds", () => {
    const t = computeZoomTransform({ x: 0, y: 1, scale: 2 });
    // At scale 2, maxShiftPct is ((2 - 1) / (2 * 2)) * 100 = 25%
    expect(t).toBe("scale(2.000) translate(25.00%, -25.00%)");
  });
});

describe("offline built-in showcase assets (Solar System & Robotics)", () => {
  it("keeps both showcases offline in code with zero external HTTP URLs and per-step zoomRegions", () => {
    for (const id of ["solar-system", "robotics"] as const) {
      const lesson = LIBRARY_LESSONS[id]!;
      expect(lesson).toBeDefined();
      expect(JSON.stringify(lesson)).not.toMatch(/https?:\/\//i);

      for (const step of lesson.steps) {
        expect(step.visualPatch?.zoomRegion).toBeDefined();
        const visual = step.visual ?? lesson.baseVisual;
        expect(visual?.type).toBe("bundle");
      }
    }
  });
});

