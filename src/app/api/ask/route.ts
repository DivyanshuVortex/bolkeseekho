import { z } from "zod";
import { ASK_TIMEOUT_MS } from "@/lib/constants";
import {
  clampVisualSpec,
  hasHinglishLeak,
  LineSchema,
  VisualSpecSchema,
} from "@/lib/lessons/schema";
import { answerCrossQuestionOffline } from "@/lib/answers/crossQuestions";
import { checkSafety } from "@/lib/nlu/safety";
import { generateJson, isAiConfigured, LlmError } from "@/lib/llm/adapter";
import { buildCrossQuestionPrompt } from "@/lib/llm/prompts";
import {
  buildExternalScene3d,
  mergeExternalAssetIntoVisual,
  resolveExternalModelForInputs,
  toExternalModelPromptInfo,
} from "@/lib/assets/attachExternalScene3d";
import type { ExternalAssetResult } from "@/lib/assets/resolveExternal3d";
import { getClientIp, rateLimiter } from "@/lib/llm/rateLimit";
import { getPack } from "@/lib/i18n";
import type { Line, VisualSpec } from "@/lib/types";

export const dynamic = "force-dynamic";

const RequestSchema = z.object({
  topicId: z.string().optional(),
  topicLabel: z.string().min(1).max(120),
  question: z.string().min(1).max(300),
  lang: z.enum(["hi", "hinglish", "en"]),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        text: z.string().max(300),
      })
    )
    .max(6)
    .optional(),
});

const OutputSchema = z.object({
  answer: LineSchema,
  visual: z.unknown().optional(),
});

const BANNED_RE = /\b(galat|wrong|fail)\b|गलत|फेल/i;

function stripUntrustedScene3dAssets(vis: VisualSpec): VisualSpec {
  const cleanScene = (s: Extract<VisualSpec, { type: "scene3d" }>) => ({
    ...s,
    objects: s.objects.map((o) => ({
      ...o,
      assetUrl: undefined,
      assetMeta: undefined,
    })),
  });
  if (vis.type === "scene3d") return cleanScene(vis);
  if (vis.type === "bundle") {
    return { ...vis, scene3d: cleanScene(vis.scene3d) };
  }
  return vis;
}

function finalizeAskVisual(
  rawVisual: unknown,
  externalAsset: ExternalAssetResult
): VisualSpec | undefined {
  const parsed = rawVisual ? VisualSpecSchema.safeParse(rawVisual) : null;
  const cleaned = parsed?.success
    ? clampVisualSpec(stripUntrustedScene3dAssets(parsed.data))
    : undefined;
  if (externalAsset.found && externalAsset.assetUrl) {
    return cleaned
      ? mergeExternalAssetIntoVisual(cleaned, externalAsset)
      : buildExternalScene3d(externalAsset);
  }
  return cleaned;
}

export async function POST(req: Request): Promise<Response> {
  let body: z.infer<typeof RequestSchema>;
  try {
    body = RequestSchema.parse(await req.json());
  } catch {
    return Response.json({ error: "invalid_output" }, { status: 422 });
  }

  // Safety check runs first in all modes
  const safety = checkSafety(body.question);
  if (!safety.safe) {
    const pack = getPack(body.lang);
    return Response.json({
      answer: safety.selfHarm ? pack.selfHarmHelp : pack.offTopicSteer,
      source: "offline",
    });
  }

  // If no AI key is configured, use the built-in cross-question knowledge base
  if (!isAiConfigured()) {
    const offline = answerCrossQuestionOffline(body.topicId, body.question, body.topicLabel);
    return Response.json({
      answer: offline.answer,
      visual: offline.visual ? clampVisualSpec(offline.visual) : undefined,
      source: "offline",
    });
  }

  if (!rateLimiter.check(getClientIp(req))) {
    const offline = answerCrossQuestionOffline(body.topicId, body.question, body.topicLabel);
    return Response.json({
      answer: offline.answer,
      visual: offline.visual ? clampVisualSpec(offline.visual) : undefined,
      source: "offline",
    });
  }

  try {
    // Query external 3D repositories BEFORE invoking AI for 3D geometry.
    const externalAsset = await resolveExternalModelForInputs(
      body.question,
      body.topicLabel,
      body.topicId?.replace(/[-_]+/g, " ")
    );
    const externalModel = toExternalModelPromptInfo(externalAsset, body.topicLabel);

    const prompt = buildCrossQuestionPrompt({
      topicLabel: body.topicLabel,
      question: body.question,
      lang: body.lang,
      history: body.history,
      externalModel,
    });
    const raw = await generateJson({ ...prompt, timeoutMs: ASK_TIMEOUT_MS });
    const parsed = OutputSchema.parse(raw);

    const allTexts = [parsed.answer.hi, parsed.answer.roman, parsed.answer.en].filter(
      (s): s is string => typeof s === "string"
    );
    if (allTexts.some((t) => BANNED_RE.test(t))) {
      throw new LlmError("invalid_output", "Banned word in answer");
    }

    if (body.lang === "en" && (!parsed.answer.en?.trim() || hasHinglishLeak(parsed.answer.en))) {
      // Retry once with explicit plain-English instruction
      const retryRaw = await generateJson({
        system: prompt.system + '\nCRITICAL: Previous answer leaked Hindi/Hinglish. Output ONLY pure English in "en".',
        user: prompt.user,
        timeoutMs: ASK_TIMEOUT_MS,
      });
      const retryParsed = OutputSchema.parse(retryRaw);
      if (retryParsed.answer.en?.trim() && !hasHinglishLeak(retryParsed.answer.en)) {
        return Response.json({
          answer: retryParsed.answer,
          visual: finalizeAskVisual(retryParsed.visual, externalAsset),
          source: "ai",
        });
      }
    }

    const answer: Line = parsed.answer;
    const visual = finalizeAskVisual(parsed.visual, externalAsset);

    return Response.json({ answer, visual, source: "ai" });
  } catch {
    // Graceful silent fallback to offline KB on any AI error
    const offline = answerCrossQuestionOffline(body.topicId, body.question, body.topicLabel);
    return Response.json({
      answer: offline.answer,
      visual: offline.visual ? clampVisualSpec(offline.visual) : undefined,
      source: "offline",
    });
  }
}

