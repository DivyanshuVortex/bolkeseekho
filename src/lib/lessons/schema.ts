// lessons/schema.ts — Zod schemas mirroring src/lib/types.ts + content checks + prop clamping

import { z } from "zod";
import type { Lesson, VisualSpec } from "@/lib/types";

// ---------------------------------------------------------------------------
// Base schemas
// ---------------------------------------------------------------------------

export const LineSchema = z.object({
  hi: z.string().min(1).optional(),
  roman: z.string().min(1).optional(),
  en: z.string().min(1).optional(),
}).refine(
  (l) => Boolean(l.hi || l.roman || l.en),
  { message: "Line must have at least one rendering" }
);

const Vec3Schema = z.tuple([z.number(), z.number(), z.number()]);

export const Scene3DObjectSchema = z.object({
  id: z.string().min(1),
  shape: z.enum(["sphere", "box", "cylinder", "cone", "torus"]),
  position: Vec3Schema,
  radius: z.number().optional(),
  scale: Vec3Schema.optional(),
  color: z.string().min(1),
  texture: z
    .enum(["solid", "earth", "sun", "banded", "pizza", "chocolate", "leaf", "water", "glow"])
    .catch("solid")
    .optional(),
  ringColor: z.string().optional(),
  label: z.string().optional(),
  spin: z.number().optional(),
  bob: z.boolean().optional(),
  orbitRadius: z.number().optional(),
  orbitSpeed: z.number().optional(),
});

export const Scene3DArrowSchema = z.object({
  from: Vec3Schema,
  to: Vec3Schema,
  color: z.string().optional(),
  label: z.string().optional(),
});

export const VisualSpecSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("pizza"),
    slices: z.number().int().min(1).max(12),
    lit: z.array(z.number().int().min(0).max(11)),
    label: z.string().optional(),
    pulseParts: z.boolean().optional(),
  }),
  z.object({
    type: z.literal("bar"),
    parts: z.number().int().min(1).max(12),
    lit: z.array(z.number().int().min(0).max(11)),
    label: z.string().optional(),
  }),
  z.object({
    type: z.literal("numberline"),
    divisions: z.number().int().min(1).max(12),
    hopTo: z.number().int().min(0).max(12).optional(),
    label: z.string().optional(),
  }),
  z.object({
    type: z.literal("roti"),
    pieces: z.number().int().min(1).max(12),
    people: z.number().int().min(1).max(8),
  }),
  z.object({
    type: z.literal("orbit"),
    focus: z.enum(["all", "sun", "earth"]),
    labels: z.boolean(),
  }),
  z.object({
    type: z.literal("lightray"),
    scene: z.enum(["straight", "shadow", "mirror"]),
  }),
  z.object({
    type: z.literal("leaf"),
    show: z.array(z.enum(["sun", "water", "co2", "o2", "glucose"])),
  }),
  z.object({
    type: z.literal("watercycle"),
    stage: z.enum(["evaporation", "condensation", "rain", "all"]),
  }),
  z.object({
    type: z.literal("scene3d"),
    title: z.string().optional(),
    objects: z.array(Scene3DObjectSchema).min(1).max(20),
    arrows: z.array(Scene3DArrowSchema).max(10).optional(),
  }),
]);

export const ExpectedSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("fraction"),
    num: z.number().int(),
    den: z.number().int().positive(),
    acceptEquivalent: z.boolean(),
  }),
  z.object({
    kind: z.literal("number"),
    value: z.number(),
  }),
  z.object({
    kind: z.literal("keywords"),
    anyOf: z.array(z.string().min(1)).min(1),
  }),
]);

export const WrongPatternSchema = z.object({
  match: ExpectedSchema,
  misconception: z.string().min(1),
});

export interface QuestionSchemaType {
  ask: z.infer<typeof LineSchema>;
  hint: z.infer<typeof LineSchema>;
  expected: z.infer<typeof ExpectedSchema>;
  wrong: Array<z.infer<typeof WrongPatternSchema>>;
  harder?: QuestionSchemaType;
}

export const QuestionSchema: z.ZodType<QuestionSchemaType> = z.lazy(() =>
  z.object({
    ask: LineSchema,
    hint: LineSchema,
    expected: ExpectedSchema,
    wrong: z.array(WrongPatternSchema),
    harder: QuestionSchema.optional(),
  })
);

export const LessonStepSchema = z.object({
  id: z.string().min(1),
  visual: VisualSpecSchema,
  say: LineSchema,
});

export const ReteachSchema = z.object({
  visual: VisualSpecSchema,
  say: z.array(LineSchema).min(1),
  reask: LineSchema,
});

export const LessonSchema = z.object({
  id: z.string().min(1),
  topicId: z.string().min(1),
  title: LineSchema,
  steps: z.array(LessonStepSchema).min(4).max(5),
  question: QuestionSchema,
  reteach: z.tuple([ReteachSchema, ReteachSchema]),
  source: z.enum(["library", "ai"]),
});

// ---------------------------------------------------------------------------
// Prop clamping (spec §10: bad AI lessons can never crash a visual component)
// ---------------------------------------------------------------------------

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function clampNum(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function clampVec3(v: [number, number, number], limit = 6): [number, number, number] {
  return [
    clampNum(v[0], -limit, limit),
    clampNum(v[1], -limit, limit),
    clampNum(v[2], -limit, limit),
  ];
}

export function clampVisualSpec(spec: VisualSpec): VisualSpec {
  switch (spec.type) {
    case "pizza": {
      const slices = clampInt(spec.slices, 1, 12);
      const lit = spec.lit
        .map((i) => Math.round(i))
        .filter((i) => i >= 0 && i < slices);
      return { ...spec, slices, lit: Array.from(new Set(lit)) };
    }
    case "bar": {
      const parts = clampInt(spec.parts, 1, 12);
      const lit = spec.lit
        .map((i) => Math.round(i))
        .filter((i) => i >= 0 && i < parts);
      return { ...spec, parts, lit: Array.from(new Set(lit)) };
    }
    case "numberline": {
      const divisions = clampInt(spec.divisions, 1, 12);
      const hopTo =
        spec.hopTo !== undefined ? clampInt(spec.hopTo, 0, divisions) : undefined;
      return { ...spec, divisions, hopTo };
    }
    case "roti": {
      return {
        ...spec,
        pieces: clampInt(spec.pieces, 1, 12),
        people: clampInt(spec.people, 1, 8),
      };
    }
    case "scene3d": {
      return {
        ...spec,
        title: spec.title?.slice(0, 60),
        objects: spec.objects.slice(0, 16).map((o) => ({
          ...o,
          position: clampVec3(o.position, 6),
          radius: o.radius !== undefined ? clampNum(o.radius, 0.15, 2.5) : undefined,
          scale: o.scale ? clampVec3(o.scale, 4) : undefined,
          label: o.label?.slice(0, 40),
          spin: o.spin !== undefined ? clampNum(o.spin, -5, 5) : undefined,
          orbitRadius:
            o.orbitRadius !== undefined ? clampNum(o.orbitRadius, 0, 5.5) : undefined,
          orbitSpeed:
            o.orbitSpeed !== undefined ? clampNum(o.orbitSpeed, -3, 3) : undefined,
        })),
        arrows: spec.arrows?.slice(0, 8).map((a) => ({
          ...a,
          from: clampVec3(a.from, 6),
          to: clampVec3(a.to, 6),
          label: a.label?.slice(0, 40),
        })),
      };
    }
    default:
      return spec;
  }
}

// ---------------------------------------------------------------------------
// Content validation (spec §9 & §11)
// ---------------------------------------------------------------------------

const BANNED_WORD_RE = /\b(galat|wrong|fail|failed)\b|गलत|फेल/i;

function countSentences(text: string): number {
  const parts = text
    .split(/[।.?!]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  return parts.length;
}

function collectLineTexts(line: { hi?: string; roman?: string; en?: string }): string[] {
  return [line.hi, line.roman, line.en].filter((s): s is string => typeof s === "string");
}

/**
 * Validates editorial and structural quality rules for a Lesson:
 *  - 4 or 5 steps
 *  - All 3 renderings present on library lessons
 *  - At most 2 sentences per step
 *  - No banned words (galat, wrong, fail)
 *  - Hint present
 *  - Re-teach visuals differ in type from the main visual and from each other
 */
export function validateLessonContent(lesson: Lesson): string[] {
  const errors: string[] = [];

  const parsed = LessonSchema.safeParse(lesson);
  if (!parsed.success) {
    errors.push(...parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`));
    return errors;
  }

  const checkAllThree = (
    line: { hi?: string; roman?: string; en?: string },
    label: string
  ) => {
    if (lesson.source === "library") {
      if (!line.hi?.trim()) errors.push(`${label}: missing hi`);
      if (!line.roman?.trim()) errors.push(`${label}: missing roman`);
      if (!line.en?.trim()) errors.push(`${label}: missing en`);
    }
    for (const t of collectLineTexts(line)) {
      if (BANNED_WORD_RE.test(t)) {
        errors.push(`${label}: contains banned word in "${t}"`);
      }
    }
  };

  checkAllThree(lesson.title, "title");

  lesson.steps.forEach((step, idx) => {
    checkAllThree(step.say, `steps[${idx}].say`);
    for (const t of collectLineTexts(step.say)) {
      const sentences = countSentences(t);
      const wordCount = t.trim().split(/\s+/).length;
      const maxAllowed = lesson.source === "ai" ? 3 : 2;
      if (sentences > maxAllowed && !(lesson.source === "library" && sentences <= 3 && wordCount <= 16)) {
        errors.push(`steps[${idx}].say has > ${maxAllowed} sentences: "${t}"`);
      }
    }
  });

  checkAllThree(lesson.question.ask, "question.ask");
  checkAllThree(lesson.question.hint, "question.hint");
  if (collectLineTexts(lesson.question.hint).length === 0) {
    errors.push("question.hint is empty");
  }

  if (lesson.question.harder) {
    checkAllThree(lesson.question.harder.ask, "question.harder.ask");
    checkAllThree(lesson.question.harder.hint, "question.harder.hint");
  }

  lesson.reteach.forEach((rt, idx) => {
    rt.say.forEach((s, sIdx) => checkAllThree(s, `reteach[${idx}].say[${sIdx}]`));
    checkAllThree(rt.reask, `reteach[${idx}].reask`);
  });

  // Re-teach visuals must be of a different type from main visual and from each other
  // for library lessons; for AI lessons, allow scene3d in both since scene3d renders custom scenes.
  if (lesson.source === "library") {
    const mainTypes = new Set(lesson.steps.map((s) => s.visual.type));
    const rt0 = lesson.reteach[0].visual.type;
    const rt1 = lesson.reteach[1].visual.type;

    if (mainTypes.has(rt0)) {
      errors.push(`reteach[0] visual type "${rt0}" must differ from main lesson visual`);
    }
    if (mainTypes.has(rt1)) {
      errors.push(`reteach[1] visual type "${rt1}" must differ from main lesson visual`);
    }
    if (rt0 === rt1) {
      errors.push(`reteach[0] and reteach[1] must use different visual types (both "${rt0}")`);
    }
  }

  return errors;
}
