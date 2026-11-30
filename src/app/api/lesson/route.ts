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
import { getClientIp, rateLimiter } from "@/lib/llm/rateLimit";
import type { Lesson } from "@/lib/types";

export const dynamic = "force-dynamic";

const RequestSchema = z.object({
  topicId: z.string().optional(),
  topicLabel: z.string().min(1).max(120),
  lang: z.enum(["hi", "hinglish", "en"]),
  avoid: z.array(z.string()).optional(),
});

const LINE_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    hi: { type: "STRING" },
    roman: { type: "STRING" },
    en: { type: "STRING" },
  },
};

const SCENE3D_OBJECT_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    id: { type: "STRING" },
    shape: {
      type: "STRING",
      enum: [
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
      ],
    },
    position: { type: "ARRAY", items: { type: "NUMBER" } },
    rotation: { type: "ARRAY", items: { type: "NUMBER" } },
    radius: { type: "NUMBER" },
    scale: { type: "ARRAY", items: { type: "NUMBER" } },
    points: { type: "ARRAY", items: { type: "ARRAY", items: { type: "NUMBER" } } },
    amplitude: { type: "NUMBER" },
    frequency: { type: "NUMBER" },
    turns: { type: "NUMBER" },
    gridW: { type: "NUMBER" },
    gridH: { type: "NUMBER" },
    color: { type: "STRING" },
    texture: {
      type: "STRING",
      enum: ["solid", "earth", "sun", "banded", "metallic", "glass", "glow", "striped"],
    },
    ringColor: { type: "STRING" },
    label: { type: "STRING" },
    spin: { type: "NUMBER" },
    bob: { type: "BOOLEAN" },
    orbitRadius: { type: "NUMBER" },
    orbitSpeed: { type: "NUMBER" },
  },
  required: ["id", "shape", "position", "color"],
};

const VISUAL_BUNDLE_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["bundle", "diagram2d", "scene3d"] },
    diagram2d: {
      type: "OBJECT",
      properties: {
        type: { type: "STRING", enum: ["diagram2d"] },
        theme: { type: "STRING", enum: ["space", "sky", "lab", "blueprint", "warm"] },
        title: { type: "STRING" },
        subtitle: { type: "STRING" },
        svg: { type: "STRING" },
        layout: {
          type: "OBJECT",
          properties: {
            kind: { type: "STRING", enum: ["cycle", "layers", "flow", "compare"] },
            variant: { type: "STRING", enum: ["concentric", "stacked"] },
            direction: { type: "STRING", enum: ["lr", "tb"] },
            activeId: { type: "STRING" },
            nodes: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  id: { type: "STRING" },
                  label: { type: "STRING" },
                  color: { type: "STRING" },
                  icon: { type: "STRING" },
                },
                required: ["id", "label"],
              },
            },
            edges: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  from: { type: "STRING" },
                  to: { type: "STRING" },
                  label: { type: "STRING" },
                  dashed: { type: "BOOLEAN" },
                },
                required: ["from", "to"],
              },
            },
            layers: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  id: { type: "STRING" },
                  label: { type: "STRING" },
                  value: { type: "STRING" },
                  color: { type: "STRING" },
                },
                required: ["id", "label", "color"],
              },
            },
            left: {
              type: "OBJECT",
              properties: {
                title: { type: "STRING" },
                color: { type: "STRING" },
                points: { type: "ARRAY", items: { type: "STRING" } },
              },
              required: ["title", "color", "points"],
            },
            right: {
              type: "OBJECT",
              properties: {
                title: { type: "STRING" },
                color: { type: "STRING" },
                points: { type: "ARRAY", items: { type: "STRING" } },
              },
              required: ["title", "color", "points"],
            },
            shared: { type: "ARRAY", items: { type: "STRING" } },
          },
          required: ["kind"],
        },
      },
      required: ["type"],
    },
    scene3d: {
      type: "OBJECT",
      properties: {
        type: { type: "STRING", enum: ["scene3d"] },
        theme: { type: "STRING", enum: ["space", "sky", "lab", "studio"] },
        title: { type: "STRING" },
        objects: { type: "ARRAY", items: SCENE3D_OBJECT_RESPONSE_SCHEMA },
        arrows: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              from: { type: "ARRAY", items: { type: "NUMBER" } },
              to: { type: "ARRAY", items: { type: "NUMBER" } },
              color: { type: "STRING" },
              label: { type: "STRING" },
            },
            required: ["from", "to"],
          },
        },
        particles: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              kind: { type: "STRING", enum: ["rising", "falling", "orbit", "spark"] },
              origin: { type: "ARRAY", items: { type: "NUMBER" } },
              spread: { type: "NUMBER" },
              color: { type: "STRING" },
              count: { type: "INTEGER" },
            },
            required: ["kind", "origin", "color"],
          },
        },
      },
      required: ["type", "objects"],
    },
  },
  required: ["type"],
};

const LESSON_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    id: { type: "STRING" },
    topicId: { type: "STRING" },
    source: { type: "STRING" },
    title: LINE_RESPONSE_SCHEMA,
    baseVisual: VISUAL_BUNDLE_RESPONSE_SCHEMA,
    steps: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          visual: VISUAL_BUNDLE_RESPONSE_SCHEMA,
          visualPatch: {
            type: "OBJECT",
            properties: {
              focusIds: { type: "ARRAY", items: { type: "STRING" } },
              dimOthers: { type: "BOOLEAN" },
              badge: { type: "STRING" },
              layoutActiveId: { type: "STRING" },
            },
          },
          say: LINE_RESPONSE_SCHEMA,
          facts: { type: "ARRAY", items: LINE_RESPONSE_SCHEMA },
          suggestedQuestions: { type: "ARRAY", items: LINE_RESPONSE_SCHEMA },
          quickCheck: {
            type: "OBJECT",
            properties: {
              prompt: LINE_RESPONSE_SCHEMA,
              choices: { type: "ARRAY", items: LINE_RESPONSE_SCHEMA },
              correctIndex: { type: "INTEGER" },
              feedback: LINE_RESPONSE_SCHEMA,
            },
            required: ["prompt", "choices", "correctIndex", "feedback"],
          },
          focusPerSentence: {
            type: "ARRAY",
            items: { type: "ARRAY", items: { type: "STRING" } },
          },
          control: {
            type: "OBJECT",
            properties: {
              kind: { type: "STRING", enum: ["slider", "toggle"] },
              label: LINE_RESPONSE_SCHEMA,
              min: { type: "NUMBER" },
              max: { type: "NUMBER" },
              default: { type: "NUMBER" },
              unit: { type: "STRING" },
              onLabel: LINE_RESPONSE_SCHEMA,
              offLabel: LINE_RESPONSE_SCHEMA,
              defaultOn: { type: "BOOLEAN" },
              bind: {
                type: "OBJECT",
                properties: {
                  targetId: { type: "STRING" },
                  property: {
                    type: "STRING",
                    enum: ["rate", "opacity", "spin", "size", "active"],
                  },
                },
                required: ["targetId", "property"],
              },
            },
            required: ["kind", "label", "bind"],
          },
        },
        required: ["id", "say", "facts", "suggestedQuestions"],
      },
    },
  },
  required: ["id", "topicId", "source", "title", "steps"],
};

function coerceVisual(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") {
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
  if (v.type === "bundle") {
    if (v.diagram2d && !v.scene3d) return coerceVisual(v.diagram2d);
    if (v.scene3d && !v.diagram2d) return coerceVisual(v.scene3d);
    return {
      type: "bundle",
      diagram2d: coerceVisual(v.diagram2d),
      scene3d: coerceVisual(v.scene3d),
    };
  }
  if (v.type === "scene3d" && Array.isArray(v.objects)) {
    v.objects = v.objects.map((o: unknown, idx: number) => {
      const obj = (o && typeof o === "object" ? { ...(o as Record<string, unknown>) } : {}) as Record<
        string,
        unknown
      >;
      if (!obj.id) obj.id = `obj-${idx}`;
      if (!obj.color) obj.color = "#38bdf8";
      if (!Array.isArray(obj.position) || obj.position.length !== 3) {
        obj.position = [(idx - 1) * 1.5, 0, 0];
      }
      return obj;
    });
  }
  if (v.type === "diagram2d" && Array.isArray(v.elements)) {
    v.elements = v.elements.filter((el) => el && typeof el === "object" && "kind" in el);
  }
  return v;
}

function normalizeRawLesson(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const obj = { ...(raw as Record<string, unknown>) };
  obj.source = "ai";
  if (!obj.id) obj.id = `ai-${Date.now()}`;
  if (!obj.topicId) obj.topicId = "ai-topic";

  if (obj.baseVisual && typeof obj.baseVisual === "object") {
    obj.baseVisual = coerceVisual(obj.baseVisual);
  } else {
    delete obj.baseVisual;
  }

  const hasBaseVisual = Boolean(obj.baseVisual);

  // Keep 3 to 5 steps (no fake step-3 duplication!)
  if (Array.isArray(obj.steps)) {
    let steps = obj.steps as Array<Record<string, unknown>>;
    if (steps.length > 5) steps = steps.slice(0, 5);
    steps = steps.map((s, idx) => {
      const step: Record<string, unknown> = {
        ...s,
        id: typeof s.id === "string" && s.id ? s.id : `step-${idx + 1}`,
        facts: Array.isArray(s.facts)
          ? s.facts.filter((f) => f && typeof f === "object").slice(0, 6)
          : undefined,
        suggestedQuestions: Array.isArray(s.suggestedQuestions)
          ? s.suggestedQuestions.filter((q) => q && typeof q === "object").slice(0, 4)
          : undefined,
      };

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
        const choices = Array.isArray(qc.choices) ? qc.choices.slice(0, 3) : [];
        const rawIdx = Number(qc.correctIndex);
        if (
          qc.prompt &&
          typeof qc.prompt === "object" &&
          choices.length === 3 &&
          qc.feedback &&
          typeof qc.feedback === "object"
        ) {
          qc.choices = choices;
          qc.correctIndex = rawIdx === 1 ? 1 : rawIdx === 2 ? 2 : 0;
          step.quickCheck = qc;
        } else {
          delete step.quickCheck;
        }
      } else {
        delete step.quickCheck;
      }

      if (!s.control || typeof s.control !== "object") {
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
  const normalized = normalizeRawLesson(raw);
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
    const firstPrompt = buildLessonPrompt(
      body.topicLabel,
      body.lang,
      undefined,
      body.avoid
    );
    const firstRaw = await generateJson({
      ...firstPrompt,
      timeoutMs: LESSON_TIMEOUT_MS,
      responseSchema: LESSON_RESPONSE_SCHEMA,
    });
    const firstCheck = clampAndValidateLesson(firstRaw, body.lang);
    if (firstCheck.lesson) {
      lessonCache.set(body.topicLabel, body.lang, firstCheck.lesson);
      return Response.json({ lesson: firstCheck.lesson });
    }

    // Retry once with validation error appended
    console.warn("[/api/lesson] attempt 1 failed validation:", firstCheck.error);
    const retryPrompt = buildLessonPrompt(
      body.topicLabel,
      body.lang,
      firstCheck.error,
      body.avoid
    );
    const retryRaw = await generateJson({
      ...retryPrompt,
      timeoutMs: LESSON_TIMEOUT_MS,
      responseSchema: LESSON_RESPONSE_SCHEMA,
    });
    const retryCheck = clampAndValidateLesson(retryRaw, body.lang);
    if (retryCheck.lesson) {
      lessonCache.set(body.topicLabel, body.lang, retryCheck.lesson);
      return Response.json({ lesson: retryCheck.lesson });
    }

    console.warn("[/api/lesson] attempt 2 failed validation:", retryCheck.error);
    return Response.json({ error: "invalid_output" }, { status: 422 });
  } catch (err) {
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
