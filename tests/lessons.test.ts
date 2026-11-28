// tests/lessons.test.ts — schema validation, content checks, and prop clamping

import { describe, it, expect } from "vitest";
import { LIBRARY_LESSONS } from "@/lib/lessons";
import {
  LessonSchema,
  validateLessonContent,
  clampVisualSpec,
} from "@/lib/lessons/schema";

describe("Library lessons validation", () => {
  const lessons = Object.values(LIBRARY_LESSONS);

  it("has all 5 library lessons", () => {
    expect(lessons.length).toBe(5);
    expect(LIBRARY_LESSONS.fractions).toBeDefined();
    expect(LIBRARY_LESSONS.light).toBeDefined();
    expect(LIBRARY_LESSONS["solar-system"]).toBeDefined();
    expect(LIBRARY_LESSONS.photosynthesis).toBeDefined();
    expect(LIBRARY_LESSONS["water-cycle"]).toBeDefined();
  });

  for (const lesson of lessons) {
    it(`lesson "${lesson.id}" passes Zod schema`, () => {
      const parsed = LessonSchema.safeParse(lesson);
      expect(parsed.success).toBe(true);
    });

    it(`lesson "${lesson.id}" passes all editorial & structural content checks`, () => {
      const errors = validateLessonContent(lesson);
      expect(errors).toEqual([]);
    });
  }

  it("rejects banned words like 'galat' or 'wrong'", () => {
    const bad = structuredClone(LIBRARY_LESSONS.fractions!);
    bad.steps[0]!.say.roman = "Yeh galat hai.";
    const errors = validateLessonContent(bad);
    expect(errors.some((e) => e.includes("banned word"))).toBe(true);
  });

  it("rejects reteach using the same visual type as main steps", () => {
    const bad = structuredClone(LIBRARY_LESSONS.fractions!);
    bad.reteach[0].visual = { type: "pizza", slices: 8, lit: [0, 1] };
    const errors = validateLessonContent(bad);
    expect(errors.some((e) => e.includes("must differ from main"))).toBe(true);
  });
});

describe("clampVisualSpec", () => {
  it("clamps pizza slices to 1..12 and filters out-of-range lit indices", () => {
    const clamped = clampVisualSpec({
      type: "pizza",
      slices: 25,
      lit: [-1, 0, 5, 11, 15],
    });
    expect(clamped).toEqual({
      type: "pizza",
      slices: 12,
      lit: [0, 5, 11],
    });
  });

  it("clamps bar parts to 1..12 and deduplicates lit indices", () => {
    const clamped = clampVisualSpec({
      type: "bar",
      parts: 0,
      lit: [0, 0, 2],
    });
    expect(clamped).toEqual({
      type: "bar",
      parts: 1,
      lit: [0],
    });
  });

  it("clamps numberline divisions and hopTo", () => {
    const clamped = clampVisualSpec({
      type: "numberline",
      divisions: 20,
      hopTo: 18,
    });
    expect(clamped).toEqual({
      type: "numberline",
      divisions: 12,
      hopTo: 12,
    });
  });
});

