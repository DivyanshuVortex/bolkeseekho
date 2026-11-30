import { z } from "zod";
import { LESSON_TIMEOUT_MS } from "@/lib/constants";
import {
  clampVisualSpec,
  LessonSchema,
  validateLessonContent,
} from "@/lib/lessons/schema";
import { generateJson, isAiConfigured, LlmError } from "@/lib/llm/adapter";
import { lessonCache } from "@/lib/llm/cache";
import { buildLessonPrompt } from "@/lib/llm/prompts";
import {
  attachExternalScene3dToLesson,
  resolveExternalModelForInputs,
  toExternalModelPromptInfo,
} from "@/lib/assets/attachExternalScene3d";
import { getClientIp, rateLimiter } from "@/lib/llm/rateLimit";
import type { Lesson } from "@/lib/types";

export const dynamic = "force-dynamic";

const RequestSchema = z.object({
  topicId: z.string().optional(),
  topicLabel: z.string().min(1).max(120),
  lang: z.enum(["hi", "hinglish", "en"]),
  avoid: z.array(z.string()).optional(),
});

function normalizeLineValue(
  raw: unknown,
  fallbackLang: "hi" | "hinglish" | "en" = "en"
): Record<string, string> | undefined {
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    if (fallbackLang === "en") return { en: trimmed };
    if (fallbackLang === "hi") return { hi: trimmed };
    return { roman: trimmed };
  }
  if (!raw || typeof raw !== "object") return undefined;
  const src = raw as Record<string, unknown>;
  const out: Record<string, string> = {};
  for (const key of ["hi", "roman", "en"] as const) {
    const val = src[key];
    if (typeof val === "string") {
      const trimmed = val.trim();
      if (trimmed.length > 0) out[key] = trimmed;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function clampLayoutObject(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return undefined;
  const l = { ...(raw as Record<string, unknown>) };
  if (l.kind === "cycle" || l.kind === "flow") {
    if (!Array.isArray(l.nodes) || l.nodes.length < 2) return undefined;
    const maxNodes = l.kind === "cycle" ? 8 : 7;
    l.nodes = l.nodes
      .filter((n) => n && typeof n === "object")
      .slice(0, maxNodes)
      .map((n, idx) => {
        const node = n as Record<string, unknown>;
        return {
          ...node,
          id: typeof node.id === "string" && node.id.trim() ? node.id.trim() : `n-${idx + 1}`,
          label:
            typeof node.label === "string" && node.label.trim()
              ? node.label.trim().slice(0, 48)
              : `Step ${idx + 1}`,
          color: typeof node.color === "string" && node.color.trim() ? node.color.trim().slice(0, 32) : undefined,
          icon: typeof node.icon === "string" ? node.icon.slice(0, 8) : undefined,
        };
      });
    if ((l.nodes as unknown[]).length < 2) return undefined;
    if (Array.isArray(l.edges)) {
      l.edges = l.edges
        .filter((e) => e && typeof e === "object" && typeof (e as Record<string, unknown>).from === "string" && typeof (e as Record<string, unknown>).to === "string")
        .slice(0, 12)
        .map((e) => {
          const edge = e as Record<string, unknown>;
          return {
            ...edge,
            label: typeof edge.label === "string" ? edge.label.slice(0, 32) : undefined,
          };
        });
    }
    return l;
  }
  if (l.kind === "layers") {
    if (!Array.isArray(l.layers) || l.layers.length < 2) return undefined;
    l.layers = l.layers
      .filter((x) => x && typeof x === "object")
      .slice(0, 7)
      .map((x, idx) => {
        const layer = x as Record<string, unknown>;
        return {
          ...layer,
          id: typeof layer.id === "string" && layer.id.trim() ? layer.id.trim() : `l-${idx + 1}`,
          label:
            typeof layer.label === "string" && layer.label.trim()
              ? layer.label.trim().slice(0, 48)
              : `Layer ${idx + 1}`,
          value: typeof layer.value === "string" ? layer.value.slice(0, 24) : undefined,
          color:
            typeof layer.color === "string" && layer.color.trim()
              ? layer.color.trim().slice(0, 32)
              : "#38bdf8",
        };
      });
    return (l.layers as unknown[]).length >= 2 ? l : undefined;
  }
  if (l.kind === "compare") {
    const cleanSide = (s: unknown, fallback: string) => {
      if (!s || typeof s !== "object") return undefined;
      const side = s as Record<string, unknown>;
      const pts = Array.isArray(side.points)
        ? side.points
            .filter((p): p is string => typeof p === "string" && p.trim().length > 0)
            .slice(0, 6)
            .map((p) => p.trim().slice(0, 80))
        : [];
      if (pts.length === 0) return undefined;
      return {
        title:
          typeof side.title === "string" && side.title.trim()
            ? side.title.trim().slice(0, 48)
            : fallback,
        color:
          typeof side.color === "string" && side.color.trim()
            ? side.color.trim().slice(0, 32)
            : "#38bdf8",
        points: pts,
      };
    };
    const left = cleanSide(l.left, "A");
    const right = cleanSide(l.right, "B");
    if (!left || !right) return undefined;
    l.left = left;
    l.right = right;
    if (Array.isArray(l.shared)) {
      l.shared = l.shared
        .filter((p): p is string => typeof p === "string" && p.trim().length > 0)
        .slice(0, 5)
        .map((p) => p.trim().slice(0, 60));
    }
    return l;
  }
  return undefined;
}

function hasDiagramContent(d: Record<string, unknown>): boolean {
  const hasSvg = typeof d.svg === "string" && d.svg.trim().length > 0;
  const hasElements = Array.isArray(d.elements) && d.elements.length > 0;
  const hasLayout = Boolean(d.layout && typeof d.layout === "object" && "kind" in d.layout);
  return hasSvg || hasElements || hasLayout;
}

function fallbackDiagramFromScene3d(
  d2: Record<string, unknown>,
  s3d: Record<string, unknown> | null
): Record<string, unknown> {
  const elements: Array<Record<string, unknown>> = [];
  if (s3d && Array.isArray(s3d.objects)) {
    const objs = s3d.objects.slice(0, 12);
    for (const o of objs) {
      if (!o || typeof o !== "object") continue;
      const obj = o as Record<string, unknown>;
      const pos = Array.isArray(obj.position) ? obj.position : [0, 0, 0];
      const px = Math.max(80, Math.min(880, 480 + Number(pos[0] ?? 0) * 105));
      const py = Math.max(95, Math.min(460, 280 - Number(pos[1] ?? 0) * 90));
      const color = typeof obj.color === "string" && obj.color ? obj.color : "#38bdf8";
      const label = typeof obj.label === "string" && obj.label ? obj.label : undefined;
      if (obj.shape === "box" || obj.shape === "plane" || obj.shape === "wedge") {
        elements.push({ kind: "rect", x: px - 55, y: py - 32, w: 110, h: 64, rx: 12, fill: color, label });
      } else {
        elements.push({ kind: "circle", cx: px, cy: py, r: 34, fill: color, label });
      }
    }
  }
  if (elements.length === 0) {
    elements.push({
      kind: "callout",
      x: 480,
      y: 270,
      text: typeof d2.title === "string" && d2.title ? d2.title : "Concept Diagram",
      color: "#fef3c7",
    });
  }
  return {
    type: "diagram2d",
    theme: d2.theme,
    title: d2.title,
    subtitle: d2.subtitle,
    elements,
  };
}

function coerceVisual(
  raw: unknown,
  expectedType?: "diagram2d" | "scene3d"
): unknown {
  if (!raw || typeof raw !== "object") {
    if (expectedType === "diagram2d") {
      return fallbackDiagramFromScene3d({}, null);
    }
    return {
      type: "scene3d",
      title: "Concept Model",
      objects: [
        {
          id: "core",
          shape: "sphere",
          position: [0, 0, 0],
          radius: 0.9,
          color: "#6366f1",
          label: "Topic",
        },
      ],
    };
  }
  const v = { ...(raw as Record<string, unknown>) };
  if (expectedType === "diagram2d") {
    v.type = "diagram2d";
  } else if (expectedType === "scene3d") {
    v.type = "scene3d";
  } else if (typeof v.type !== "string" || !v.type) {
    if ("diagram2d" in v || "scene3d" in v) v.type = "bundle";
    else if ("objects" in v) v.type = "scene3d";
    else if ("svg" in v || "elements" in v || "layout" in v) v.type = "diagram2d";
  }

  if (v.type === "bundle") {
    if (v.diagram2d && !v.scene3d) return coerceVisual(v.diagram2d, "diagram2d");
    if (v.scene3d && !v.diagram2d) return coerceVisual(v.scene3d, "scene3d");
    const coercedScene = coerceVisual(v.scene3d, "scene3d") as Record<string, unknown>;
    let coercedDiagram = coerceVisual(v.diagram2d, "diagram2d") as Record<string, unknown>;
    if (!hasDiagramContent(coercedDiagram)) {
      coercedDiagram = fallbackDiagramFromScene3d(coercedDiagram, coercedScene);
    }
    return {
      type: "bundle",
      diagram2d: coercedDiagram,
      scene3d: coercedScene,
    };
  }
  if (v.type === "scene3d") {
    const rawObjs = Array.isArray(v.objects) ? v.objects : [];
    const mapped = rawObjs
      .filter((o) => o && typeof o === "object")
      .slice(0, 30)
      .map((o: unknown, idx: number) => {
        const obj = { ...(o as Record<string, unknown>) };
        if (!obj.id || typeof obj.id !== "string") obj.id = `obj-${idx}`;
        if (!obj.color || typeof obj.color !== "string") obj.color = "#38bdf8";
        if (!Array.isArray(obj.position) || obj.position.length !== 3) {
          obj.position = [(idx - 1) * 1.5, 0, 0];
        }
        if (typeof obj.assetQuery === "string") {
          const cleaned = obj.assetQuery
            .replace(/[^a-zA-Z0-9\s-]/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 60);
          if (!cleaned || /https?|www\.|sketchfab|si\.edu/i.test(obj.assetQuery)) {
            delete obj.assetQuery;
          } else {
            obj.assetQuery = cleaned;
          }
        } else {
          delete obj.assetQuery;
        }
        // Never accept arbitrary runtime assetUrl or attribution from LLM output
        delete obj.assetUrl;
        delete obj.assetMeta;
        return obj;
      });
    v.objects =
      mapped.length > 0
        ? mapped
        : [
            {
              id: "core",
              shape: "sphere",
              position: [0, 0, 0],
              radius: 0.9,
              color: "#6366f1",
              label: typeof v.title === "string" ? v.title.slice(0, 40) : "Concept",
            },
          ];
  }
  if (v.type === "diagram2d") {
    if (Array.isArray(v.elements)) {
      v.elements = v.elements.filter((el) => el && typeof el === "object" && "kind" in el);
    }
    if (v.layout !== undefined) {
      const clampedLayout = clampLayoutObject(v.layout);
      if (clampedLayout) v.layout = clampedLayout;
      else delete v.layout;
    }
    if (!hasDiagramContent(v)) {
      return fallbackDiagramFromScene3d(v, null);
    }
  }
  return v;
}

function normalizeRawLesson(
  raw: unknown,
  targetLang: "hi" | "hinglish" | "en" = "en"
): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const obj = { ...(raw as Record<string, unknown>) };
  obj.source = "ai";
  if (!obj.id || typeof obj.id !== "string") obj.id = `ai-${Date.now()}`;
  if (!obj.topicId || typeof obj.topicId !== "string") obj.topicId = "ai-topic";

  const cleanTitle = normalizeLineValue(obj.title, targetLang);
  if (cleanTitle) obj.title = cleanTitle;

  if (obj.baseVisual && typeof obj.baseVisual === "object") {
    obj.baseVisual = coerceVisual(obj.baseVisual);
  } else {
    delete obj.baseVisual;
  }

  const hasBaseVisual = Boolean(obj.baseVisual);

  // Keep 3 to 8 steps (no fake step-3 duplication!)
  if (Array.isArray(obj.steps)) {
    let steps = obj.steps as Array<Record<string, unknown>>;
    if (steps.length > 8) steps = steps.slice(0, 8);
    steps = steps.map((s, idx) => {
      const cleanSay = normalizeLineValue(s.say, targetLang) ?? s.say;
      const cleanFacts = Array.isArray(s.facts)
        ? s.facts
            .map((f) => normalizeLineValue(f, targetLang))
            .filter((f): f is Record<string, string> => Boolean(f))
            .slice(0, 6)
        : undefined;
      const cleanSq = Array.isArray(s.suggestedQuestions)
        ? s.suggestedQuestions
            .map((q) => normalizeLineValue(q, targetLang))
            .filter((q): q is Record<string, string> => Boolean(q))
            .slice(0, 4)
        : undefined;

      const step: Record<string, unknown> = {
        ...s,
        id: typeof s.id === "string" && s.id ? s.id : `step-${idx + 1}`,
        say: cleanSay,
        facts: cleanFacts,
        suggestedQuestions: cleanSq,
      };

      if (s.visualPatch && typeof s.visualPatch === "object") {
        const vp = { ...(s.visualPatch as Record<string, unknown>) };
        if (Array.isArray(vp.focusIds)) {
          vp.focusIds = vp.focusIds
            .filter((id): id is string => typeof id === "string" && id.trim().length > 0)
            .slice(0, 12);
        } else {
          delete vp.focusIds;
        }
        if (Array.isArray(vp.hiddenIds)) {
          vp.hiddenIds = vp.hiddenIds
            .filter((id): id is string => typeof id === "string" && id.trim().length > 0)
            .slice(0, 16);
        } else {
          delete vp.hiddenIds;
        }
        if (typeof vp.badge === "string") vp.badge = vp.badge.slice(0, 48);
        else delete vp.badge;
        if (typeof vp.layoutActiveId === "string") vp.layoutActiveId = vp.layoutActiveId.slice(0, 48);
        else delete vp.layoutActiveId;
        step.visualPatch = vp;
      } else {
        delete step.visualPatch;
      }

      if (Array.isArray(s.focusPerSentence)) {
        step.focusPerSentence = s.focusPerSentence
          .filter((arr): arr is unknown[] => Array.isArray(arr))
          .slice(0, 6)
          .map((arr) =>
            arr.filter((id): id is string => typeof id === "string" && id.trim().length > 0).slice(0, 8)
          );
      } else {
        delete step.focusPerSentence;
      }

      if (s.visual && typeof s.visual === "object") {
        step.visual = coerceVisual(s.visual);
      } else if (!hasBaseVisual) {
        step.visual = coerceVisual(s.visual);
      } else {
        delete step.visual;
      }

      // Normalize optional quickCheck cleanly so minor glitches don't fail the whole lesson
      if (s.quickCheck && typeof s.quickCheck === "object") {
        const qc = { ...(s.quickCheck as Record<string, unknown>) };
        const prompt = normalizeLineValue(qc.prompt, targetLang);
        const feedback = normalizeLineValue(qc.feedback, targetLang);
        const choices = Array.isArray(qc.choices)
          ? qc.choices
              .map((c) => normalizeLineValue(c, targetLang))
              .filter((c): c is Record<string, string> => Boolean(c))
              .slice(0, 3)
          : [];
        const rawIdx = Number(qc.correctIndex);
        if (prompt && feedback && choices.length === 3) {
          qc.prompt = prompt;
          qc.feedback = feedback;
          qc.choices = choices;
          qc.correctIndex = rawIdx === 1 ? 1 : rawIdx === 2 ? 2 : 0;
          step.quickCheck = qc;
        } else {
          delete step.quickCheck;
        }
      } else {
        delete step.quickCheck;
      }

      if (s.control && typeof s.control === "object") {
        const ctrl = { ...(s.control as Record<string, unknown>) };
        const label = normalizeLineValue(ctrl.label, targetLang);
        const bind = ctrl.bind as Record<string, unknown> | undefined;
        const prop = bind?.property;
        const validProp =
          prop === "rate" ||
          prop === "opacity" ||
          prop === "spin" ||
          prop === "size" ||
          prop === "active";
        if (
          (ctrl.kind === "slider" || ctrl.kind === "toggle") &&
          label &&
          bind &&
          typeof bind.targetId === "string" &&
          bind.targetId.trim().length > 0 &&
          validProp
        ) {
          ctrl.label = label;
          if (ctrl.onLabel) {
            const onL = normalizeLineValue(ctrl.onLabel, targetLang);
            if (onL) ctrl.onLabel = onL;
            else delete ctrl.onLabel;
          }
          if (ctrl.offLabel) {
            const offL = normalizeLineValue(ctrl.offLabel, targetLang);
            if (offL) ctrl.offLabel = offL;
            else delete ctrl.offLabel;
          }
          if (typeof ctrl.unit === "string") ctrl.unit = ctrl.unit.slice(0, 12);
          else delete ctrl.unit;
          step.control = ctrl;
        } else {
          delete step.control;
        }
      } else {
        delete step.control;
      }

      return step;
    });
    obj.steps = steps;
  }

  // question and reteach are optional — discard malformed quiz fields cleanly so visual lessons never fail
  if (obj.question && typeof obj.question === "object") {
    const q = { ...(obj.question as Record<string, unknown>) };
    if (Array.isArray(q.wrong)) {
      q.wrong = q.wrong.filter(
        (w) =>
          w &&
          typeof w === "object" &&
          "match" in w &&
          typeof (w as Record<string, unknown>).match === "object" &&
          "misconception" in w
      );
    } else {
      q.wrong = [];
    }
    obj.question = q;
  } else {
    delete obj.question;
  }

  if (Array.isArray(obj.reteach) && obj.reteach.length > 0) {
    let rt = (obj.reteach as Array<Record<string, unknown>>).map((r) => ({
      ...r,
      visual: coerceVisual(r?.visual),
    }));
    if (rt.length > 2) rt = rt.slice(0, 2);
    if (rt.length === 1) rt = [rt[0]!, rt[0]!];
    obj.reteach = rt;
  } else {
    delete obj.reteach;
  }

  return obj;
}

function clampAndValidateLesson(
  raw: unknown,
  targetLang?: "hi" | "hinglish" | "en"
): {
  lesson?: Lesson;
  error?: string;
} {
  const normalized = normalizeRawLesson(raw, targetLang);
  const parsed = LessonSchema.safeParse(normalized);
  if (!parsed.success) {
    return {
      error: parsed.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; "),
    };
  }

  const lesson: Lesson = {
    ...(parsed.data as Lesson),
    source: "ai",
    baseVisual: parsed.data.baseVisual
      ? clampVisualSpec(parsed.data.baseVisual)
      : undefined,
    steps: parsed.data.steps.map((s) => ({
      ...s,
      visual: s.visual ? clampVisualSpec(s.visual) : undefined,
    })),
    reteach: parsed.data.reteach
      ? [
          {
            ...parsed.data.reteach[0],
            visual: clampVisualSpec(parsed.data.reteach[0].visual),
          },
          {
            ...parsed.data.reteach[1],
            visual: clampVisualSpec(parsed.data.reteach[1].visual),
          },
        ]
      : undefined,
  };

  const contentErrors = validateLessonContent(lesson, targetLang);
  if (contentErrors.length > 0) {
    return { error: contentErrors.join("; ") };
  }

  return { lesson };
}

export async function POST(req: Request): Promise<Response> {
  if (!isAiConfigured()) {
    return Response.json({ error: "key_not_set" }, { status: 503 });
  }

  if (!rateLimiter.check(getClientIp(req))) {
    return Response.json({ error: "rate_limited" }, { status: 429 });
  }

  let body: z.infer<typeof RequestSchema>;
  try {
    body = RequestSchema.parse(await req.json());
  } catch {
    return Response.json({ error: "invalid_output" }, { status: 422 });
  }

  const hasAvoid = Boolean(body.avoid && body.avoid.length > 0);
  if (!hasAvoid) {
    const cached = lessonCache.get(body.topicLabel, body.lang);
    if (cached) {
      return Response.json({ lesson: cached });
    }
  }

  try {
    // Query external 3D repositories BEFORE invoking AI for 3D geometry.
    const externalAsset = await resolveExternalModelForInputs(
      body.topicLabel,
      body.topicId?.replace(/[-_]+/g, " ")
    );
    const externalModelPrompt = toExternalModelPromptInfo(
      externalAsset,
      body.topicLabel
    );

    const firstPrompt = buildLessonPrompt(
      body.topicLabel,
      body.lang,
      undefined,
      body.avoid,
      externalModelPrompt
    );
    const firstRaw = await generateJson({
      ...firstPrompt,
      timeoutMs: LESSON_TIMEOUT_MS,
    });
    const firstCheck = clampAndValidateLesson(firstRaw, body.lang);
    if (firstCheck.lesson) {
      const finalLesson = externalModelPrompt
        ? attachExternalScene3dToLesson(firstCheck.lesson, externalAsset)
        : firstCheck.lesson;
      lessonCache.set(body.topicLabel, body.lang, finalLesson);
      return Response.json({ lesson: finalLesson });
    }

    // Retry once with validation error appended
    console.warn("[/api/lesson] attempt 1 failed validation:", firstCheck.error);
    const retryPrompt = buildLessonPrompt(
      body.topicLabel,
      body.lang,
      firstCheck.error,
      body.avoid,
      externalModelPrompt
    );
    const retryRaw = await generateJson({
      ...retryPrompt,
      timeoutMs: LESSON_TIMEOUT_MS,
    });
    const retryCheck = clampAndValidateLesson(retryRaw, body.lang);
    if (retryCheck.lesson) {
      const finalLesson = externalModelPrompt
        ? attachExternalScene3dToLesson(retryCheck.lesson, externalAsset)
        : retryCheck.lesson;
      lessonCache.set(body.topicLabel, body.lang, finalLesson);
      return Response.json({ lesson: finalLesson });
    }

    console.warn("[/api/lesson] attempt 2 failed validation:", retryCheck.error);
    return Response.json({ error: "invalid_output" }, { status: 422 });
  } catch (err) {
    console.error("[/api/lesson] error:", err);
    if (err instanceof LlmError) {
      const status =
        err.code === "key_not_set"
          ? 503
          : err.code === "rate_limited"
          ? 429
          : err.code === "invalid_output"
          ? 422
          : 502;
      return Response.json({ error: err.code }, { status });
    }
    return Response.json({ error: "upstream" }, { status: 502 });
  }
}
