import { z } from "zod";
import { UNDERSTAND_TIMEOUT_MS } from "@/lib/constants";
import { generateJson, isAiConfigured, LlmError } from "@/lib/llm/adapter";
import { buildUnderstandPrompt } from "@/lib/llm/prompts";
import { getClientIp, rateLimiter } from "@/lib/llm/rateLimit";

export const dynamic = "force-dynamic";

const RequestSchema = z.object({
  utterance: z.string().min(1).max(300),
  lang: z.enum(["hi", "hinglish", "en"]),
});

const OutputSchema = z.object({
  topicLabel: z.string().min(1).max(60),
  knownTopicId: z
    .enum(["solar-system", "fractions"])
    .nullable()
    .optional(),
  struggling: z.boolean(),
  onTopic: z.boolean(),
  safe: z.boolean(),
});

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
    const { system, user } = buildUnderstandPrompt(body.utterance, body.lang);
    const raw = await generateJson({ system, user, timeoutMs: UNDERSTAND_TIMEOUT_MS });
    const parsed = OutputSchema.parse(raw);
    return Response.json({
      topicLabel: parsed.topicLabel,
      knownTopicId: parsed.knownTopicId ?? undefined,
      struggling: parsed.struggling,
      onTopic: parsed.onTopic,
      safe: parsed.safe,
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
    return Response.json({ error: "invalid_output" }, { status: 422 });
  }
}

