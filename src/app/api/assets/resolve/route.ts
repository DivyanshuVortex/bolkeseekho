import { NextResponse } from "next/server";
import { resolveExternal3dAsset } from "@/lib/assets/resolveExternal3d";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let body: { objectName?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ found: false }, { status: 400 });
  }

  const raw = typeof body.objectName === "string" ? body.objectName : "";
  const cleaned = raw
    .replace(/[^a-zA-Z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);

  if (cleaned.length < 2) {
    return NextResponse.json({ found: false }, { status: 200 });
  }

  const result = await resolveExternal3dAsset(cleaned);
  if (!result.found) {
    return NextResponse.json(
      { found: false },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    {
      found: true,
      assetUrl: result.assetUrl,
      title: result.title,
      author: result.author,
      license: result.license,
      sourceUrl: result.sourceUrl,
      provider: result.provider,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
