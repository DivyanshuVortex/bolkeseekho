// lessons/schema.ts — Zod schemas mirroring src/lib/types.ts + safe sanitization + clamping

import { z } from "zod";
import type {
  Diagram2DSpec,
  Lesson,
  Scene3DSpec,
  VisualSpec,
} from "@/lib/types";

// ---------------------------------------------------------------------------
// Base schemas
// ---------------------------------------------------------------------------

export const LineSchema = z
  .object({
    hi: z.string().min(1).optional(),
    roman: z.string().min(1).optional(),
    en: z.string().min(1).optional(),
  })
  .refine((l) => Boolean(l.hi || l.roman || l.en), {
    message: "Line must have at least one rendering",
  });

const Vec2Schema = z.tuple([z.number(), z.number()]);
const Vec3Schema = z.tuple([z.number(), z.number(), z.number()]);
const AnimSchema = z
  .enum(["none", "pulse", "float", "flow", "spin", "pop"])
  .catch("none")
  .optional();

const ColorSchema = z.string().min(1).max(32);

export const Diagram2DElementSchema = z.discriminatedUnion(
  "kind",
  [
    z.object({
      kind: z.literal("rect"),
      x: z.number(),
      y: z.number(),
      w: z.number(),
      h: z.number(),
      rx: z.number().optional(),
      fill: ColorSchema,
      fillTo: ColorSchema.optional(),
      stroke: ColorSchema.optional(),
      strokeWidth: z.number().optional(),
      opacity: z.number().optional(),
      rotate: z.number().optional(),
      animate: AnimSchema,
      label: z.string().optional(),
    }),
    z.object({
      kind: z.literal("circle"),
      cx: z.number(),
      cy: z.number(),
      r: z.number(),
      fill: ColorSchema,
      fillTo: ColorSchema.optional(),
      stroke: ColorSchema.optional(),
      strokeWidth: z.number().optional(),
      dashed: z.boolean().optional(),
      glow: z.boolean().optional(),
      opacity: z.number().optional(),
      animate: AnimSchema,
      label: z.string().optional(),
    }),
    z.object({
      kind: z.literal("ellipse"),
      cx: z.number(),
      cy: z.number(),
      rx: z.number(),
      ry: z.number(),
      rotate: z.number().optional(),
      fill: ColorSchema,
      fillTo: ColorSchema.optional(),
      stroke: ColorSchema.optional(),
      strokeWidth: z.number().optional(),
      dashed: z.boolean().optional(),
      opacity: z.number().optional(),
      animate: AnimSchema,
      label: z.string().optional(),
    }),
    z.object({
      kind: z.literal("wedge"),
      cx: z.number(),
      cy: z.number(),
      r: z.number(),
      startDeg: z.number(),
      endDeg: z.number(),
      fill: ColorSchema,
      stroke: ColorSchema.optional(),
      strokeWidth: z.number().optional(),
      opacity: z.number().optional(),
      animate: AnimSchema,
      label: z.string().optional(),
    }),
    z.object({
      kind: z.literal("polygon"),
      points: z.array(Vec2Schema).min(3).max(24),
      fill: ColorSchema,
      fillTo: ColorSchema.optional(),
      stroke: ColorSchema.optional(),
      strokeWidth: z.number().optional(),
      opacity: z.number().optional(),
      animate: AnimSchema,
      label: z.string().optional(),
    }),
    z.object({
      kind: z.literal("path"),
      d: z.string().min(1).max(600),
      fill: ColorSchema.optional(),
      stroke: ColorSchema.optional(),
      strokeWidth: z.number().optional(),
      dashed: z.boolean().optional(),
      opacity: z.number().optional(),
      animate: AnimSchema,
      label: z.string().optional(),
    }),
    z.object({
      kind: z.literal("arrow"),
      x1: z.number(),
      y1: z.number(),
      x2: z.number(),
      y2: z.number(),
      cx: z.number().optional(),
      cy: z.number().optional(),
      color: ColorSchema,
      strokeWidth: z.number().optional(),
      dashed: z.boolean().optional(),
      bidirectional: z.boolean().optional(),
      animate: AnimSchema,
      label: z.string().optional(),
    }),
    z.object({
      kind: z.literal("callout"),
      x: z.number(),
      y: z.number(),
      text: z.string().min(1),
      color: ColorSchema.optional(),
      bg: ColorSchema.optional(),
      targetX: z.number().optional(),
      targetY: z.number().optional(),
      animate: AnimSchema,
    }),
  ]
);

export const Diagram2DLayoutNodeSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1).max(48),
  color: ColorSchema.optional(),
  icon: z.string().max(8).optional(),
});

export const Diagram2DLayoutEdgeSchema = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
  label: z.string().max(32).optional(),
  dashed: z.boolean().optional(),
});

export const Diagram2DLayerItemSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1).max(48),
  value: z.string().max(24).optional(),
  color: ColorSchema,
});

export const Diagram2DCompareSideSchema = z.object({
  title: z.string().min(1).max(48),
  color: ColorSchema,
  points: z.array(z.string().min(1).max(80)).min(1).max(6),
});

export const Diagram2DLayoutElementSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("cycle"),
    nodes: z.array(Diagram2DLayoutNodeSchema).min(2).max(8),
    activeId: z.string().optional(),
  }),
  z.object({
    kind: z.literal("layers"),
    variant: z.enum(["concentric", "stacked"]).catch("stacked").optional(),
    layers: z.array(Diagram2DLayerItemSchema).min(2).max(7),
    activeId: z.string().optional(),
  }),
  z.object({
    kind: z.literal("flow"),
    direction: z.enum(["lr", "tb"]).catch("lr").optional(),
    nodes: z.array(Diagram2DLayoutNodeSchema).min(2).max(7),
    edges: z.array(Diagram2DLayoutEdgeSchema).max(12).optional(),
    activeId: z.string().optional(),
  }),
  z.object({
    kind: z.literal("compare"),
    left: Diagram2DCompareSideSchema,
    right: Diagram2DCompareSideSchema,
    shared: z.array(z.string().min(1).max(60)).max(5).optional(),
  }),
]);

export const Diagram2DSpecSchema = z
  .object({
    type: z.literal("diagram2d"),
    theme: z.enum(["space", "sky", "lab", "blueprint", "warm"]).catch("blueprint").optional(),
    title: z.string().optional(),
    subtitle: z.string().optional(),
    imageUrl: z.string().url().max(600).optional(),
    svg: z.string().max(18000).optional(),
    elements: z.array(Diagram2DElementSchema).max(60).optional(),
    layout: Diagram2DLayoutElementSchema.optional(),
  })
  .refine(
    (d) =>
      Boolean(
        (d.imageUrl && d.imageUrl.trim().length > 0) ||
          (d.svg && d.svg.trim().length > 0) ||
          (d.elements && d.elements.length > 0) ||
          d.layout
      ),
    { message: "diagram2d must include imageUrl, svg markup, elements, or layout" }
  );

export const Scene3DObjectSchema = z.object({
  id: z.string().min(1),
  shape: z
    .enum([
      "sphere",
      "box",
      "cylinder",
      "cone",
      "torus",
      "plane",
      "wedge",
      "tube",
      "wave",
      "helix",
      "grid",
    ])
    .catch("sphere"),
  position: Vec3Schema,
  rotation: Vec3Schema.optional(),
  radius: z.number().optional(),
  scale: Vec3Schema.optional(),
  points: z.array(Vec3Schema).max(20).optional(),
  amplitude: z.number().optional(),
  frequency: z.number().optional(),
  turns: z.number().optional(),
  gridW: z.number().optional(),
  gridH: z.number().optional(),
  color: ColorSchema,
  texture: z
    .enum(["solid", "earth", "sun", "banded", "metallic", "glass", "glow", "striped"])
    .catch("solid")
    .optional(),
  ringColor: ColorSchema.optional(),
  label: z.string().optional(),
  assetQuery: z.string().min(1).max(60).optional(),
  assetUrl: z.string().min(1).max(400).optional(),
  assetMeta: z
    .object({
      title: z.string().max(120).optional(),
      author: z.string().max(120).optional(),
      license: z.string().max(80).optional(),
      sourceUrl: z.string().max(400).optional(),
      provider: z.string().max(80).optional(),
    })
    .optional(),
  spin: z.number().optional(),
  bob: z.boolean().optional(),
  orbitRadius: z.number().optional(),
  orbitSpeed: z.number().optional(),
});

export const Scene3DArrowSchema = z.object({
  from: Vec3Schema,
  to: Vec3Schema,
  color: ColorSchema.optional(),
  label: z.string().optional(),
});

export const Scene3DParticleSchema = z.object({
  kind: z.enum(["rising", "falling", "orbit", "spark"]).catch("spark"),
  origin: Vec3Schema,
  spread: z.number().optional(),
  color: ColorSchema,
  count: z.number().optional(),
});

export const Scene3DSpecSchema = z.object({
  type: z.literal("scene3d"),
  theme: z.enum(["space", "sky", "lab", "studio"]).catch("studio").optional(),
  title: z.string().optional(),
  objects: z.array(Scene3DObjectSchema).min(1).max(30),
  arrows: z.array(Scene3DArrowSchema).max(16).optional(),
  particles: z.array(Scene3DParticleSchema).max(8).optional(),
});

export const VisualSpecSchema = z.discriminatedUnion("type", [
  Diagram2DSpecSchema,
  Scene3DSpecSchema,
  z.object({
    type: z.literal("bundle"),
    diagram2d: Diagram2DSpecSchema,
    scene3d: Scene3DSpecSchema,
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

export const QuickCheckSchema = z.object({
  prompt: LineSchema,
  choices: z.tuple([LineSchema, LineSchema, LineSchema]),
  correctIndex: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  feedback: LineSchema,
});

export const ZoomRegionSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  scale: z.number().min(1).max(3.2),
});

export const VisualPatchSchema = z.object({
  focusIds: z.array(z.string().min(1)).max(12).optional(),
  hiddenIds: z.array(z.string().min(1)).max(16).optional(),
  dimOthers: z.boolean().optional(),
  cameraHint: Vec3Schema.optional(),
  zoomRegion: ZoomRegionSchema.optional(),
  badge: z.string().max(48).optional(),
  layoutActiveId: z.string().max(48).optional(),
});

export const StepControlSchema = z.object({
  kind: z.enum(["slider", "toggle"]),
  label: LineSchema,
  min: z.number().optional(),
  max: z.number().optional(),
  default: z.number().optional(),
  unit: z.string().max(12).optional(),
  onLabel: LineSchema.optional(),
  offLabel: LineSchema.optional(),
  defaultOn: z.boolean().optional(),
  bind: z.object({
    targetId: z.string().min(1),
    property: z.enum(["rate", "opacity", "spin", "size", "active"]),
  }),
});

export const LessonStepSchema = z.object({
  id: z.string().min(1),
  visual: VisualSpecSchema.optional(),
  visualPatch: VisualPatchSchema.optional(),
  say: LineSchema,
  facts: z.array(LineSchema).max(6).optional(),
  suggestedQuestions: z.array(LineSchema).max(4).optional(),
  quickCheck: QuickCheckSchema.optional(),
  focusPerSentence: z.array(z.array(z.string().min(1)).max(8)).max(6).optional(),
  control: StepControlSchema.optional(),
});

export const ReteachSchema = z.object({
  visual: VisualSpecSchema,
  say: z.array(LineSchema).min(1).max(3),
  reask: LineSchema,
});

export const LessonSchema = z
  .object({
    id: z.string().min(1),
    topicId: z.string().min(1),
    title: LineSchema,
    baseVisual: VisualSpecSchema.optional(),
    steps: z.array(LessonStepSchema).min(3).max(8),
    question: QuestionSchema.optional(),
    reteach: z.tuple([ReteachSchema, ReteachSchema]).optional(),
    source: z.enum(["library", "ai"]),
  })
  .refine(
    (l) => Boolean(l.baseVisual) || l.steps.every((s) => Boolean(s.visual)),
    { message: "Every step must have visual or lesson must provide baseVisual" }
  );

// ---------------------------------------------------------------------------
// Sanitization & clamping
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

/** Allow only safe numeric SVG path commands (M/L/H/V/C/S/Q/T/A/Z). */
export function sanitizeSvgPath(d: string): string {
  const cleaned = d.replace(/[^MLHVCSQTAZmlhvcsqtaz0-9.,+\-\s]/g, " ").trim();
  return cleaned.slice(0, 600) || "M 0 0";
}

/** Strip dangerous tags/attributes from AI-generated inline SVG markup. */
export function sanitizeSvgMarkup(raw: string): string {
  let s = raw
    .replace(/<\?xml[\s\S]*?\?>/gi, "")
    .replace(/<!DOCTYPE[\s\S]*?>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");

  // If the AI included an outer <svg ...> wrapper, unwrap its inner elements cleanly
  const svgOpen = s.match(/<svg[^>]*>([\s\S]*)<\/svg>/i);
  if (svgOpen?.[1]) s = svgOpen[1];
  return s.trim().slice(0, 18000);
}

function clampDiagram2D(spec: Diagram2DSpec): Diagram2DSpec {
  return {
    ...spec,
    title: spec.title?.slice(0, 64),
    subtitle: spec.subtitle?.slice(0, 96),
    svg: spec.svg ? sanitizeSvgMarkup(spec.svg) : undefined,
    elements: (spec.elements ?? []).slice(0, 48).map((el) => {
      switch (el.kind) {
        case "rect":
          return {
            ...el,
            x: clampNum(el.x, -40, 960),
            y: clampNum(el.y, -40, 540),
            w: clampNum(el.w, 2, 980),
            h: clampNum(el.h, 2, 560),
            rx: el.rx !== undefined ? clampNum(el.rx, 0, 120) : undefined,
            opacity: el.opacity !== undefined ? clampNum(el.opacity, 0.05, 1) : undefined,
            label: el.label?.slice(0, 40),
          };
        case "circle":
          return {
            ...el,
            cx: clampNum(el.cx, 0, 960),
            cy: clampNum(el.cy, 0, 540),
            r: clampNum(el.r, 2, 320),
            opacity: el.opacity !== undefined ? clampNum(el.opacity, 0.05, 1) : undefined,
            label: el.label?.slice(0, 40),
          };
        case "ellipse":
          return {
            ...el,
            cx: clampNum(el.cx, 0, 960),
            cy: clampNum(el.cy, 0, 540),
            rx: clampNum(el.rx, 2, 460),
            ry: clampNum(el.ry, 2, 260),
            opacity: el.opacity !== undefined ? clampNum(el.opacity, 0.05, 1) : undefined,
            label: el.label?.slice(0, 40),
          };
        case "wedge":
          return {
            ...el,
            cx: clampNum(el.cx, 0, 960),
            cy: clampNum(el.cy, 0, 540),
            r: clampNum(el.r, 8, 280),
            opacity: el.opacity !== undefined ? clampNum(el.opacity, 0.05, 1) : undefined,
            label: el.label?.slice(0, 40),
          };
        case "polygon":
          return {
            ...el,
            points: el.points
              .slice(0, 20)
              .map(([px, py]) => [clampNum(px, 0, 960), clampNum(py, 0, 540)] as [number, number]),
            opacity: el.opacity !== undefined ? clampNum(el.opacity, 0.05, 1) : undefined,
            label: el.label?.slice(0, 40),
          };
        case "path":
          return {
            ...el,
            d: sanitizeSvgPath(el.d),
            strokeWidth:
              el.strokeWidth !== undefined ? clampNum(el.strokeWidth, 1, 24) : undefined,
            opacity: el.opacity !== undefined ? clampNum(el.opacity, 0.05, 1) : undefined,
            label: el.label?.slice(0, 40),
          };
        case "arrow":
          return {
            ...el,
            x1: clampNum(el.x1, 0, 960),
            y1: clampNum(el.y1, 0, 540),
            x2: clampNum(el.x2, 0, 960),
            y2: clampNum(el.y2, 0, 540),
            cx: el.cx !== undefined ? clampNum(el.cx, 0, 960) : undefined,
            cy: el.cy !== undefined ? clampNum(el.cy, 0, 540) : undefined,
            strokeWidth:
              el.strokeWidth !== undefined ? clampNum(el.strokeWidth, 1, 14) : undefined,
            label: el.label?.slice(0, 40),
          };
        case "callout":
          return {
            ...el,
            x: clampNum(el.x, 20, 940),
            y: clampNum(el.y, 20, 520),
            text: el.text.slice(0, 48),
            targetX: el.targetX !== undefined ? clampNum(el.targetX, 0, 960) : undefined,
            targetY: el.targetY !== undefined ? clampNum(el.targetY, 0, 540) : undefined,
          };
      }
    }),
  };
}

function sanitizeAssetQuery(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  if (/https?:\/\/|[<>={};]/i.test(raw)) return undefined;
  const cleaned = raw
    .replace(/[^a-zA-Z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
  return cleaned.length > 0 ? cleaned : undefined;
}

function sanitizeAssetUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith("/api/assets/file?") ||
      (trimmed.startsWith("/models/") &&
        trimmed.toLowerCase().endsWith(".glb") &&
        !trimmed.includes(".."))) &&
    trimmed.length <= 400
  ) {
    return trimmed;
  }
  try {
    const u = new URL(trimmed);
    const isGlb =
      u.protocol === "https:" &&
      !u.port &&
      !u.username &&
      !u.password &&
      !u.pathname.includes("..") &&
      u.pathname.toLowerCase().endsWith(".glb");
    if (!isGlb || trimmed.length > 400) return undefined;

    const isSi =
      u.hostname === "3d-api.si.edu" && u.pathname.startsWith("/content/document/");
    const isHumanAtlas =
      u.hostname === "cdn.humanatlas.io" && u.pathname.startsWith("/digital-objects/");
    const isGithubRaw =
      u.hostname === "raw.githubusercontent.com" &&
      (u.pathname.startsWith("/KhronosGroup/glTF-Sample-Assets/") ||
        u.pathname.startsWith("/nasa/NASA-3D-Resources/") ||
        u.pathname.startsWith("/mrdoob/three.js/"));
    const isPolyPizza = u.hostname === "static.poly.pizza";

    return isSi || isHumanAtlas || isGithubRaw || isPolyPizza ? trimmed : undefined;
  } catch {
    return undefined;
  }
}

function clampScene3D(spec: Scene3DSpec): Scene3DSpec {
  return {
    ...spec,
    title: spec.title?.slice(0, 64),
    objects: spec.objects.slice(0, 24).map((o) => ({
      ...o,
      position: clampVec3(o.position, 6),
      rotation: o.rotation ? clampVec3(o.rotation, Math.PI * 2) : undefined,
      radius: o.radius !== undefined ? clampNum(o.radius, 0.12, 2.5) : undefined,
      scale: o.scale ? clampVec3(o.scale, 5) : undefined,
      points: o.points?.slice(0, 16).map((p) => clampVec3(p, 6)),
      amplitude: o.amplitude !== undefined ? clampNum(o.amplitude, 0.05, 2.0) : undefined,
      frequency: o.frequency !== undefined ? clampNum(o.frequency, 0.3, 8.0) : undefined,
      turns: o.turns !== undefined ? clampNum(o.turns, 0.5, 8.0) : undefined,
      gridW: o.gridW !== undefined ? clampNum(o.gridW, 1, 10) : undefined,
      gridH: o.gridH !== undefined ? clampInt(o.gridH, 2, 20) : undefined,
      label: o.label?.slice(0, 40),
      assetQuery: sanitizeAssetQuery(o.assetQuery),
      assetUrl: sanitizeAssetUrl(o.assetUrl),
      assetMeta: o.assetMeta
        ? {
            title: o.assetMeta.title?.slice(0, 120),
            author: o.assetMeta.author?.slice(0, 120),
            license: o.assetMeta.license?.slice(0, 80),
            sourceUrl: o.assetMeta.sourceUrl?.slice(0, 400),
            provider: o.assetMeta.provider?.slice(0, 80),
          }
        : undefined,
      spin: o.spin !== undefined ? clampNum(o.spin, -5, 5) : undefined,
      orbitRadius:
        o.orbitRadius !== undefined ? clampNum(o.orbitRadius, 0, 5.5) : undefined,
      orbitSpeed:
        o.orbitSpeed !== undefined ? clampNum(o.orbitSpeed, -3, 3) : undefined,
    })),
    arrows: spec.arrows?.slice(0, 12).map((a) => ({
      ...a,
      from: clampVec3(a.from, 6),
      to: clampVec3(a.to, 6),
      label: a.label?.slice(0, 40),
    })),
    particles: spec.particles?.slice(0, 6).map((ps) => ({
      ...ps,
      origin: clampVec3(ps.origin, 5),
      spread: ps.spread !== undefined ? clampNum(ps.spread, 0.2, 4) : undefined,
      count: ps.count !== undefined ? clampInt(ps.count, 3, 24) : undefined,
    })),
  };
}

export function clampVisualSpec(spec: VisualSpec): VisualSpec {
  switch (spec.type) {
    case "diagram2d":
      return clampDiagram2D(spec);
    case "scene3d":
      return clampScene3D(spec);
    case "bundle":
      return {
        type: "bundle",
        diagram2d: clampDiagram2D(spec.diagram2d),
        scene3d: clampScene3D(spec.scene3d),
      };
  }
}

// ---------------------------------------------------------------------------
// Content validation
// ---------------------------------------------------------------------------

const BANNED_WORD_RE = /\b(galat|wrong|fail|failed)\b|गलत|फेल/i;
const HINGLISH_LEAK_RE =
  /\b(hai|hain|toh|mein|kya|kaise|kyunki|aur|jab|tab|yeh|woh|hum|tum|chhota|bada|dekho|chalo|samjho|karte|hota|hoti|jaise|pehle|baad|sabse|iske|uska|ab|aata|aati|aate|ka|ke|ki|se|ko|kar|raha|rahe|rahi|bhai)\b/i;

/** Detect Devanagari or >= 2 Hinglish markers leaked into an English line. */
export function hasHinglishLeak(text: string): boolean {
  if (/[\u0900-\u097F]/.test(text)) return true;
  const matches = text.match(new RegExp(HINGLISH_LEAK_RE.source, "gi")) ?? [];
  return matches.length >= 2;
}

function countSentences(text: string): number {
  const parts = text
    .split(/[।?!]+|\.(?!\d)/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  return parts.length;
}

function collectLineTexts(line: { hi?: string; roman?: string; en?: string }): string[] {
  return [line.hi, line.roman, line.en].filter((s): s is string => typeof s === "string");
}

/**
 * Validates editorial and structural quality rules for a Lesson:
 *  - 3..6 steps
 *  - All 3 renderings present on library showcase lessons
 *  - At most 2–3 sentences per step
 *  - No banned words (galat, wrong, fail)
 *  - Hint present
 */
export function validateLessonContent(
  lesson: Lesson,
  targetLang?: "hi" | "hinglish" | "en"
): string[] {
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
    } else if (targetLang === "en") {
      if (!line.en?.trim()) {
        errors.push(`${label}: missing pure English "en" text`);
      } else if (hasHinglishLeak(line.en)) {
        errors.push(`${label}: must be pure English without Hindi/Hinglish words: "${line.en}"`);
      }
    } else if (targetLang === "hi" || targetLang === "hinglish") {
      if (!line.hi?.trim()) errors.push(`${label}: missing "hi" Devanagari text`);
      if (!line.roman?.trim()) errors.push(`${label}: missing "roman" Hinglish text`);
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
    step.facts?.forEach((f, fIdx) => checkAllThree(f, `steps[${idx}].facts[${fIdx}]`));
    step.suggestedQuestions?.forEach((q, qIdx) =>
      checkAllThree(q, `steps[${idx}].suggestedQuestions[${qIdx}]`)
    );
    if (step.quickCheck) {
      checkAllThree(step.quickCheck.prompt, `steps[${idx}].quickCheck.prompt`);
      step.quickCheck.choices.forEach((c, cIdx) =>
        checkAllThree(c, `steps[${idx}].quickCheck.choices[${cIdx}]`)
      );
      checkAllThree(step.quickCheck.feedback, `steps[${idx}].quickCheck.feedback`);
    }
    if (step.control) {
      checkAllThree(step.control.label, `steps[${idx}].control.label`);
      if (step.control.onLabel) checkAllThree(step.control.onLabel, `steps[${idx}].control.onLabel`);
      if (step.control.offLabel) checkAllThree(step.control.offLabel, `steps[${idx}].control.offLabel`);
    }
    for (const t of collectLineTexts(step.say)) {
      const sentences = countSentences(t);
      const wordCount = t.trim().split(/\s+/).length;
      const maxAllowed = lesson.source === "ai" ? 4 : 2;
      if (
        sentences > maxAllowed &&
        !(lesson.source === "library" && sentences <= 3 && wordCount <= 18)
      ) {
        errors.push(`steps[${idx}].say has > ${maxAllowed} sentences: "${t}"`);
      }
    }
  });

  if (lesson.question) {
    checkAllThree(lesson.question.ask, "question.ask");
    checkAllThree(lesson.question.hint, "question.hint");
    if (collectLineTexts(lesson.question.hint).length === 0) {
      errors.push("question.hint is empty");
    }

    if (lesson.question.harder) {
      checkAllThree(lesson.question.harder.ask, "question.harder.ask");
      checkAllThree(lesson.question.harder.hint, "question.harder.hint");
    }
  }

  if (lesson.reteach) {
    lesson.reteach.forEach((rt, idx) => {
      rt.say.forEach((s, sIdx) => checkAllThree(s, `reteach[${idx}].say[${sIdx}]`));
      checkAllThree(rt.reask, `reteach[${idx}].reask`);
    });
  }

  return errors;
}
