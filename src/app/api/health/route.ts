import type { NextRequest } from "next/server";
import type { HealthResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

export function GET(_req: NextRequest): Response {
  const aiKeySet = !!(
    process.env.LLM_API_KEY && process.env.LLM_API_KEY.trim().length > 0
  );

  const body: HealthResponse = { ok: true, ai: aiKeySet };
  return Response.json(body);
}
