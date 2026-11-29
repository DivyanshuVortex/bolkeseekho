import { z } from "zod";
import { JUDGE_TIMEOUT_MS } from "@/lib/constants";
import { QuestionSchema } from "@/lib/lessons/schema";
import { generateJson, isAiConfigured, LlmError } from "@/lib/llm/adapter";
import { buildJudgePrompt } from "@/lib/llm/prompts";
import { getClientIp, rateLimiter } from "@/lib/llm/rateLimit";
import type { Question } from "@/lib/types";

export const dynamic = "force-dynamic";

const RequestSchema = z.object({
  lessonId: z.string().min(1),
  question: QuestionSchema,
  utterance: z.string().min(1).max(300),
  lang: z.enum(["hi", "hinglish", "en"]),
});

const OutputSchema = z.object({
  correct: z.boolean(),
  misconception: z.string().nullable().optional(),
  feedback: z.string().optional(),
});

const BANNED_RE = /\b(galat|wrong|fail)\b|गलत|फेल/i;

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

  try {
    const { system, user } = buildJudgePrompt(
      body.question as Question,
      body.utterance,
      body.lang
    );
    const raw = await generateJson({ system, user, timeoutMs: JUDGE_TIMEOUT_MS });
    const parsed = OutputSchema.parse(raw);

    const feedback =
      parsed.feedback && !BANNED_RE.test(parsed.feedback)
        ? parsed.feedback
        : undefined;

    return Response.json({
      correct: parsed.correct,
      misconception: parsed.misconception ?? undefined,
      feedback,
    });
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

