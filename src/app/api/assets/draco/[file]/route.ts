import { readFile } from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-dynamic";

const ALLOWED_DECODER_FILES: Record<string, string> = {
  "draco_decoder.js": "application/javascript; charset=utf-8",
  "draco_decoder.wasm": "application/wasm",
  "draco_wasm_wrapper.js": "application/javascript; charset=utf-8",
};

export async function GET(
  _req: Request,
  context: { params: Promise<{ file: string }> }
): Promise<Response> {
  const { file } = await context.params;
  const contentType = ALLOWED_DECODER_FILES[file];
  if (!contentType) {
    return new Response("Not Found", { status: 404 });
  }

  const filePath = path.join(
    process.cwd(),
    "node_modules",
    "three",
    "examples",
    "jsm",
    "libs",
    "draco",
    "gltf",
    file
  );

  try {
    const bytes = await readFile(filePath);
    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not Found", { status: 404 });
  }
}

