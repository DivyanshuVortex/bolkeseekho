// llm/providers.ts — plain fetch adapters for Gemini and Anthropic (spec §11)
// Reads env vars at request time; never imported by client code.

export type ProviderName = "gemini" | "anthropic";

export type LlmErrorCode =
  | "key_not_set"
  | "rate_limited"
  | "invalid_output"
  | "upstream";

export class LlmError extends Error {
  readonly code: LlmErrorCode;
  constructor(code: LlmErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export interface ProviderConfig {
  provider: ProviderName;
  apiKey: string;
  model: string;
}

export function readProviderConfig(): ProviderConfig {
  const apiKey = process.env.LLM_API_KEY?.trim() ?? "";
  if (!apiKey) {
    throw new LlmError("key_not_set", "LLM_API_KEY is not configured");
  }

  const rawProvider = (process.env.LLM_PROVIDER?.trim().toLowerCase() ?? "gemini");
  const provider: ProviderName =
    rawProvider === "anthropic" ? "anthropic" : "gemini";

  const envModel = process.env.LLM_MODEL?.trim();
  const model =
    envModel && envModel.length > 0
      ? envModel
      : provider === "anthropic"
      ? "claude-haiku-4-5"
      : "gemini-3.5-flash-lite";

  return { provider, apiKey, model };
}

export async function callProvider(opts: {
  config: ProviderConfig;
  system: string;
  user: string;
  timeoutMs: number;
  responseSchema?: Record<string, unknown>;
}): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs);

  try {
    if (opts.config.provider === "gemini") {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        opts.config.model
      )}:generateContent`;

      const generationConfig: Record<string, unknown> = {
        responseMimeType: "application/json",
        maxOutputTokens: 16384,
      };
      if (opts.responseSchema) {
        generationConfig.responseSchema = opts.responseSchema;
      }

      const bodyJson = JSON.stringify({
        systemInstruction: { parts: [{ text: opts.system }] },
        contents: [{ role: "user", parts: [{ text: opts.user }] }],
        generationConfig,
      });

      const doGeminiFetch = () =>
        fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": opts.config.apiKey,
          },
          signal: controller.signal,
          body: bodyJson,
        });

      let resp = await doGeminiFetch();
      if (resp.status === 503) {
        await new Promise((r) => setTimeout(r, 900));
        resp = await doGeminiFetch();
      }

      if (resp.status === 429) {
        throw new LlmError("rate_limited", "Gemini rate limited");
      }
      if (!resp.ok) {
        const detail = await resp.text().catch(() => "");
        throw new LlmError(
          "upstream",
          `Gemini HTTP ${resp.status}: ${detail.slice(0, 240)}`
        );
      }

      const data = (await resp.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        throw new LlmError("invalid_output", "Empty Gemini response");
      }
      return text;
    }

    // Anthropic Messages API
    const resp = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": opts.config.apiKey,
        "anthropic-version": "2023-06-01",
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: opts.config.model,
        max_tokens: 4096,
        system: opts.system,
        messages: [{ role: "user", content: opts.user }],
      }),
    });

    if (resp.status === 429) {
      throw new LlmError("rate_limited", "Anthropic rate limited");
    }
    if (!resp.ok) {
      throw new LlmError("upstream", `Anthropic HTTP ${resp.status}`);
    }

    const data = (await resp.json()) as {
      content?: Array<{ type?: string; text?: string }>;
    };
    const text = data.content?.find((c) => c.type === "text")?.text;
    if (!text) {
      throw new LlmError("invalid_output", "Empty Anthropic response");
    }
    return text;
  } catch (err) {
    if (err instanceof LlmError) throw err;
    throw new LlmError("upstream", String(err));
  } finally {
    clearTimeout(timer);
  }
}

