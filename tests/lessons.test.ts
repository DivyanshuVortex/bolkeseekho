// tests/lessons.test.ts — generic visual schema validation, SVG sanitization, clamping & 2 showcases

import { describe, it, expect } from "vitest";
import { LIBRARY_LESSONS } from "@/lib/lessons";
import {
  LessonSchema,
  validateLessonContent,
  clampVisualSpec,
  sanitizeSvgPath,
  sanitizeSvgMarkup,
  hasHinglishLeak,
} from "@/lib/lessons/schema";

describe("Showcase library lessons validation (2 showcases)", () => {
  const lessons = Object.values(LIBRARY_LESSONS);

  it("keeps exactly 2 built-in showcase lessons (fractions and solar-system)", () => {
    expect(lessons.length).toBe(2);
    expect(LIBRARY_LESSONS.fractions).toBeDefined();
    expect(LIBRARY_LESSONS["solar-system"]).toBeDefined();
  });

  for (const lesson of lessons) {
    it(`showcase "${lesson.id}" passes Zod schema`, () => {
      const parsed = LessonSchema.safeParse(lesson);
      expect(parsed.success).toBe(true);
    });

    it(`showcase "${lesson.id}" passes editorial & structural checks and includes 4+ facts per step`, () => {
      const errors = validateLessonContent(lesson);
      expect(errors).toEqual([]);
      for (const step of lesson.steps) {
        expect(step.facts?.length ?? 0).toBeGreaterThanOrEqual(4);
      }
    });
  }

  it("rejects banned words like 'galat' or 'wrong' and detects Hinglish leak in English mode", () => {
    const bad = structuredClone(LIBRARY_LESSONS.fractions!);
    bad.steps[0]!.say.roman = "Yeh galat hai.";
    const errors = validateLessonContent(bad);
    expect(errors.some((e) => e.includes("banned word"))).toBe(true);

    expect(hasHinglishLeak("Ab aati hai subtraction ki magic!")).toBe(true);
    expect(hasHinglishLeak("Subtraction lowers a larger Roman numeral.")).toBe(false);
  });
});

describe("clampVisualSpec & sanitizeSvgPath (generic 2D & 3D engines)", () => {
  it("strips unsafe characters from SVG paths and full SVG markup", () => {
    const cleaned = sanitizeSvgPath('M 10 20 <script>alert(1)</script> L 100 200 Z');
    expect(cleaned).not.toContain("<");
    expect(cleaned).not.toContain("script");
    expect(cleaned).toContain("M 10 20");
    expect(cleaned).toContain("L 100 200 Z");

    const markup = sanitizeSvgMarkup('<svg viewBox="0 0 960 540"><script>evil()</script><circle cx="100" cy="100" r="40" onclick="alert(1)" fill="#38bdf8"/></svg>');
    expect(markup).not.toContain("<script");
    expect(markup).not.toContain("onclick");
    expect(markup).toContain('<circle cx="100" cy="100" r="40"');
  });

  it("clamps diagram2d coordinates to 960x540 and caps elements", () => {
    const clamped = clampVisualSpec({
      type: "diagram2d",
      title: "Clamping Test",
      elements: Array.from({ length: 55 }, () => ({
        kind: "circle" as const,
        cx: 5000,
        cy: -500,
        r: 999,
        fill: "#38bdf8",
      })),
    });
    expect(clamped.type).toBe("diagram2d");
    if (clamped.type === "diagram2d" && clamped.elements) {
      expect(clamped.elements.length).toBe(48);
      const first = clamped.elements[0]!;
      if (first.kind === "circle") {
        expect(first.cx).toBe(960);
        expect(first.cy).toBe(0);
        expect(first.r).toBe(320);
      }
    }
  });

  it("clamps scene3d transforms, radius, particles, and caps object count", () => {
    const clamped = clampVisualSpec({
      type: "scene3d",
      title: "Generic 3D Test",
      objects: Array.from({ length: 30 }, (_, i) => ({
        id: `obj-${i}`,
        shape: "tube" as const,
        position: [99, -99, 0] as [number, number, number],
        rotation: [99, -99, 1] as [number, number, number],
        radius: 10,
        color: "#fbbf24",
      })),
      particles: [{ kind: "rising", origin: [20, 0, 0], color: "#fff", count: 99 }],
    });
    expect(clamped.type).toBe("scene3d");
    if (clamped.type === "scene3d") {
      expect(clamped.objects.length).toBe(24);
      expect(clamped.objects[0]!.position).toEqual([6, -6, 0]);
      expect(clamped.objects[0]!.radius).toBe(2.5);
      expect(clamped.particles?.[0]!.origin).toEqual([5, 0, 0]);
      expect(clamped.particles?.[0]!.count).toBe(24);
    }
  });
});
