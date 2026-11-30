// llm/adapter.ts — provider-agnostic JSON generation with fence stripping & extraction

import {
  callProvider,
  LlmError,
  readProviderConfig,
} from "@/lib/llm/providers";

export { LlmError };

export function isAiConfigured(): boolean {
  return Boolean(process.env.LLM_API_KEY && process.env.LLM_API_KEY.trim().length > 0);
}

/** Strip ```json ... ``` wrappers if a model adds markdown fences. */
export function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const match = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  if (match?.[1]) return match[1].trim();
  return trimmed;
}

export async function generateJson(opts: {
  system: string;
  user: string;
  timeoutMs?: number;
  responseSchema?: Record<string, unknown>;
}): Promise<unknown> {
  const config = readProviderConfig();
  const raw = await callProvider({
    config,
    system: opts.system,
    user: opts.user,
    timeoutMs: opts.timeoutMs ?? 30000,
    responseSchema: opts.responseSchema,
  });

  const clean = stripCodeFences(raw);
  try {
    return JSON.parse(clean) as unknown;
  } catch {
    // Recover if model added brief text outside the outer JSON object
    const first = clean.indexOf("{");
    const last = clean.lastIndexOf("}");
    if (first >= 0 && last > first) {
      try {
        return JSON.parse(clean.slice(first, last + 1)) as unknown;
      } catch {
        // fall through
      }
    }
    throw new LlmError("invalid_output", "Model output was not valid JSON");
  }
}
