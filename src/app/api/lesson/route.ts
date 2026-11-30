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

function coerceVisual(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") {
    return {
      type: "scene3d",
      title: "Concept Model",
      objects: [{ id: "core", shape: "sphere", position: [0, 0, 0], radius: 0.9, color: "#6366f1", label: "Topic" }],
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
      const obj = (o && typeof o === "object" ? { ...(o as Record<string, unknown>) } : {}) as Record<string, unknown>;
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

  // Keep 3 to 5 steps
  if (Array.isArray(obj.steps)) {
    let steps = obj.steps as Array<Record<string, unknown>>;
    if (steps.length > 5) steps = steps.slice(0, 5);
    steps = steps.map((s, idx) => ({
      ...s,
      id: typeof s.id === "string" && s.id ? s.id : `step-${idx + 1}`,
      visual: coerceVisual(s.visual),
      facts: Array.isArray(s.facts)
        ? s.facts.filter((f) => f && typeof f === "object").slice(0, 6)
        : undefined,
      suggestedQuestions: Array.isArray(s.suggestedQuestions)
        ? s.suggestedQuestions.filter((q) => q && typeof q === "object").slice(0, 4)
        : undefined,
    }));
    if (steps.length === 3 && steps[2]) {
      steps = [...steps, { ...steps[2], id: `${String(steps[2].id)}-extra` }];
    }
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
    steps: parsed.data.steps.map((s) => ({
      ...s,
      visual: clampVisualSpec(s.visual),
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

  const cached = lessonCache.get(body.topicLabel, body.lang);
  if (cached) {
    return Response.json({ lesson: cached });
  }

  try {
    const firstPrompt = buildLessonPrompt(body.topicLabel, body.lang);
    const firstRaw = await generateJson({
      ...firstPrompt,
      timeoutMs: LESSON_TIMEOUT_MS,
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
      firstCheck.error
    );
    const retryRaw = await generateJson({
      ...retryPrompt,
      timeoutMs: LESSON_TIMEOUT_MS,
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
