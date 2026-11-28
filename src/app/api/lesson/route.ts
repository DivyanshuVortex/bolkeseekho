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

function clampAndValidateLesson(raw: unknown): {
  lesson?: Lesson;
  error?: string;
} {
  const parsed = LessonSchema.safeParse(raw);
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
    reteach: [
      {
        ...parsed.data.reteach[0],
        visual: clampVisualSpec(parsed.data.reteach[0].visual),
      },
      {
        ...parsed.data.reteach[1],
        visual: clampVisualSpec(parsed.data.reteach[1].visual),
      },
    ],
  };

  const contentErrors = validateLessonContent(lesson);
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
    const firstCheck = clampAndValidateLesson(firstRaw);
    if (firstCheck.lesson) {
      lessonCache.set(body.topicLabel, body.lang, firstCheck.lesson);
      return Response.json({ lesson: firstCheck.lesson });
    }

    // Retry once with validation error appended (spec §11)
    const retryPrompt = buildLessonPrompt(
      body.topicLabel,
      body.lang,
      firstCheck.error
    );
    const retryRaw = await generateJson({
      ...retryPrompt,
      timeoutMs: LESSON_TIMEOUT_MS,
    });
    const retryCheck = clampAndValidateLesson(retryRaw);
    if (retryCheck.lesson) {
      lessonCache.set(body.topicLabel, body.lang, retryCheck.lesson);
      return Response.json({ lesson: retryCheck.lesson });
    }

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

