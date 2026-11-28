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
      // Spec §9 quality anchor Step 3 has 3 tiny sentences totaling 14 words;
      // enforce <= 2 sentences normally, allowing 3 only if very short (<= 16 words).
      if (sentences > 2 && !(lesson.source === "library" && sentences <= 3 && wordCount <= 16)) {
        errors.push(`steps[${idx}].say has > 2 sentences: "${t}"`);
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

  return errors;
}
