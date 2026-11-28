// llm/adapter.ts — provider-agnostic JSON generation with fence stripping

import {
  callProvider,
  LlmError,
  readProviderConfig,
} from "@/lib/llm/providers";

export { LlmError };

export function isAiConfigured(): boolean {
  return Boolean(process.env.LLM_API_KEY && process.env.LLM_API_KEY.trim().length > 0);
}

/** Strip ```json ... ``` or ``` ... ``` wrappers if a model adds markdown fences. */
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
}): Promise<unknown> {
  const config = readProviderConfig();
  const raw = await callProvider({
    config,
    system: opts.system,
    user: opts.user,
    timeoutMs: opts.timeoutMs ?? 12000,
  });

  const clean = stripCodeFences(raw);
  try {
    return JSON.parse(clean) as unknown;
  } catch {
    throw new LlmError("invalid_output", "Model output was not valid JSON");
  }
}

