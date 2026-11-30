export const dynamic = "force-dynamic";

const ALLOWED_HOST = "3d-api.si.edu";
const MAX_BYTES = 15 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 25000;

async function fetchUpstreamWithRetry(url: string, signal: AbortSignal): Promise<Response> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        method: "GET",
        redirect: "error",
        signal,
        headers: { "User-Agent": "BolKeSeekho/1.0" },
      });
      if (res.ok || (res.status < 500 && res.status !== 429)) {
        return res;
      }
      lastErr = new Error(`HTTP ${res.status}`);
    } catch (err) {
      lastErr = err;
      if (signal.aborted) throw err;
    }
    if (attempt === 0) {
      await new Promise((r) => setTimeout(r, 350));
    }
  }
  throw lastErr ?? new Error("asset_fetch_failed");
}

function parseAllowedAssetUrl(raw: string | null): URL | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (
      parsed.protocol !== "https:" ||
      parsed.port !== "" ||
      parsed.username ||
      parsed.password ||
      !parsed.pathname.toLowerCase().endsWith(".glb") ||
      parsed.pathname.includes("..")
    ) {
      return null;
    }
    const isSi =
      parsed.hostname === ALLOWED_HOST &&
      parsed.pathname.startsWith("/content/document/");
    const isHumanAtlas =
      parsed.hostname === "cdn.humanatlas.io" &&
      parsed.pathname.startsWith("/digital-objects/");
    const isGithubRaw =
      parsed.hostname === "raw.githubusercontent.com" &&
      (parsed.pathname.startsWith("/KhronosGroup/glTF-Sample-Assets/") ||
        parsed.pathname.startsWith("/nasa/NASA-3D-Resources/") ||
        parsed.pathname.startsWith("/mrdoob/three.js/"));
    const isPolyPizza = parsed.hostname === "static.poly.pizza";
    if (!isSi && !isHumanAtlas && !isGithubRaw && !isPolyPizza) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function GET(req: Request): Promise<Response> {
  const { searchParams } = new URL(req.url);
  const target = parseAllowedAssetUrl(searchParams.get("url"));
  if (!target) {
    return Response.json({ error: "invalid_asset_url" }, { status: 400 });
  }

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), FETCH_TIMEOUT_MS);

  try {
    const upstream = await fetchUpstreamWithRetry(target.toString(), ac.signal);

    if (!upstream.ok || !upstream.body) {
      return Response.json({ error: "asset_unavailable" }, { status: 502 });
    }

    const rawContentLength = upstream.headers.get("content-length");
    const contentLength = Number(rawContentLength);
    if (Number.isFinite(contentLength) && contentLength > MAX_BYTES) {
      ac.abort();
      return Response.json({ error: "asset_too_large" }, { status: 413 });
    }

    const reader = upstream.body.getReader();
    let totalBytes = 0;

    const guardedStream = new ReadableStream<Uint8Array>({
      async pull(controller) {
        try {
          const { done, value } = await reader.read();
          if (done) {
            controller.close();
            return;
          }
          totalBytes += value.byteLength;
          if (totalBytes > MAX_BYTES) {
            ac.abort();
            await reader.cancel().catch(() => {});
            controller.error(new Error("asset_too_large"));
            return;
          }
          controller.enqueue(value);
        } catch (err) {
          controller.error(err);
        }
      },
      async cancel() {
        ac.abort();
        await reader.cancel().catch(() => {});
      },
    });

    const headers: Record<string, string> = {
      "Content-Type": "model/gltf-binary",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    };
    if (Number.isFinite(contentLength) && contentLength > 0 && rawContentLength) {
      headers["Content-Length"] = rawContentLength;
    }

    return new Response(guardedStream, {
      status: 200,
      headers,
    });
  } catch {
    return Response.json({ error: "asset_fetch_failed" }, { status: 502 });
  } finally {
    clearTimeout(timer);
  }
}

