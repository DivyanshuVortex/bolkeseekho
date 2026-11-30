const MAX_GLB_BYTES = 15 * 1024 * 1024;
const PROVIDER_TIMEOUT_MS = 6_500;

export interface ExternalAssetResult {
  found: boolean;
  assetUrl?: string;
  title?: string;
  author?: string;
  license?: string;
  sourceUrl?: string;
  provider?: string;
  checkedSources?: string[];
}

interface Candidate {
  rawUrl: string;
  title: string;
  author: string;
  license: string;
  sourceUrl: string;
  provider: string;
  providerRank: number;
  knownSize?: number;
  matchText: string;
  /** True when matchText equals the clean subject (e.g. HRA label "heart"). */
  isDirectSubject?: boolean;
}

const FILLER_WORDS = new Set([
  "working",
  "work",
  "works",
  "how",
  "what",
  "why",
  "when",
  "where",
  "which",
  "who",
  "explain",
  "describe",
  "detail",
  "details",
  "detailed",
  "learn",
  "tell",
  "show",
  "about",
  "understand",
  "amazing",
  "wonderful",
  "master",
  "function",
  "functions",
  "functioning",
  "process",
  "processes",
  "structure",
  "structures",
  "anatomy",
  "part",
  "parts",
  "diagram",
  "model",
  "models",
  "visual",
  "lesson",
  "topic",
  "concept",
  "mechanism",
  "overview",
  "intro",
  "introduction",
  "basics",
  "basic",
  "of",
  "the",
  "in",
  "on",
  "for",
  "a",
  "an",
  "to",
  "with",
  "and",
  "vs",
  "versus",
  "between",
  "inside",
  "study",
  "let",
  "us",
  "please",
  "can",
  "you",
]);

function singularizeToken(token: string): string {
  if (token.length <= 3) return token;
  if (token.endsWith("ies") && token.length > 4) return `${token.slice(0, -3)}y`;
  if (token.endsWith("s") && !token.endsWith("ss") && !token.endsWith("us")) {
    return token.slice(0, -1);
  }
  return token;
}

function tokenize(text: string): string[] {
  // Split camelCase/PascalCase before lowercasing so "ApolloLunarModule" -> ["apollo","lunar","module"].
  const expanded = text.replace(/([a-z])([A-Z])/g, "$1 $2");
  return expanded
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((t) => t.length >= 2);
}

export function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001f\u007f<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function encodePathSegments(relPath: string): string {
  return relPath
    .split("/")
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join("/");
}

function extractQueryTerms(raw: string): {
  coreTokens: string[];
  subjectTokens: string[];
  searchString: string;
} {
  // Drop marketing/educational subtitles after ":" (e.g. "The Amazing Human Heart: Master Pump").
  const beforeColon = raw.split(":")[0] ?? raw;
  const cleaned = beforeColon
    .replace(/[^a-zA-Z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);

  const rawTokens = tokenize(cleaned);
  const coreTokens = rawTokens.filter((t) => !FILLER_WORDS.has(t));
  const QUALIFIER_WORDS = new Set(["human", "real", "fossil", "fossils", "specimen", "specimens", "3d"]);
  const primarySubject = coreTokens.filter((t) => !QUALIFIER_WORDS.has(t));
  const subjectTokens = primarySubject.length > 0 ? primarySubject : coreTokens;
  const searchString = subjectTokens.join(" ").slice(0, 80);
  return { coreTokens, subjectTokens, searchString };
}

function scoreCandidate(
  candidate: Candidate,
  subjectTokens: string[],
  coreTokens: string[]
): number {
  if (subjectTokens.length === 0) return 0;
  const candTokens = tokenize(candidate.matchText);
  if (candTokens.length === 0) return 0;

  const candSet = new Set<string>();
  for (const t of candTokens) {
    candSet.add(t);
    candSet.add(singularizeToken(t));
  }

  let matchedSubject = 0;
  for (const req of subjectTokens) {
    const reqSing = singularizeToken(req);
    if (candSet.has(req) || candSet.has(reqSing)) {
      matchedSubject += 1;
    }
  }

  // Must match all subject tokens for short queries (1-2 words), or majority (>=2) for longer phrases.
  const requiredCount =
    subjectTokens.length <= 2 ? subjectTokens.length : Math.max(2, Math.ceil(subjectTokens.length * 0.65));
  if (matchedSubject < requiredCount) {
    return 0;
  }

  let matchedCore = 0;
  for (const req of coreTokens) {
    const reqSing = singularizeToken(req);
    if (candSet.has(req) || candSet.has(reqSing)) {
      matchedCore += 1;
    }
  }

  const coverage = matchedSubject / subjectTokens.length;
  const normalizedTitle = tokenize(candidate.title).map(singularizeToken).join(" ");
  const normalizedSubject = subjectTokens.map(singularizeToken).join(" ");
  const exactMatch =
    normalizedTitle === normalizedSubject || Boolean(candidate.isDirectSubject && coverage === 1);
  const extraTokensPenalty = Math.min(25, Math.max(0, candTokens.length - subjectTokens.length) * 3);

  return (
    coverage * 100 +
    matchedCore * 10 +
    (exactMatch ? 60 : 0) +
    candidate.providerRank -
    extraTokensPenalty
  );
}

async function fetchJsonWithTimeout(url: string, init?: RequestInit): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "User-Agent": "BolKeSeekho/1.0",
        ...(init?.headers ?? {}),
      },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function headSizeWithinLimit(url: string, knownSize?: number): Promise<boolean> {
  if (typeof knownSize === "number" && Number.isFinite(knownSize)) {
    return knownSize > 0 && knownSize <= MAX_GLB_BYTES;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3_500);
  try {
    const res = await fetch(url, {
      method: "HEAD",
      signal: controller.signal,
      headers: { "User-Agent": "BolKeSeekho/1.0" },
    });
    if (!res.ok) return true; // Defer hard size enforcement to streaming proxy if HEAD is unsupported.
    const cl = Number(res.headers.get("content-length") ?? "0");
    if (Number.isFinite(cl) && cl > MAX_GLB_BYTES) return false;
    return true;
  } catch {
    return true;
  } finally {
    clearTimeout(timer);
  }
}

function githubHeaders(): Record<string, string> {
  const token = process.env.GITHUB_TOKEN?.trim();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Source 1: Human Reference Atlas (NIH / HuBMAP) — CC-BY 4.0 anatomical organs
async function searchHumanAtlas(
  subjectTokens: string[],
  coreTokens: string[]
): Promise<Candidate[]> {
  const data = await fetchJsonWithTimeout("https://apps.humanatlas.io/api/v1/reference-organs");
  if (!Array.isArray(data)) return [];

  const candidates: Candidate[] = [];
  for (const raw of data) {
    if (!raw || typeof raw !== "object") continue;
    const rec = raw as Record<string, unknown>;
    const obj = rec.object as Record<string, unknown> | undefined;
    const fileUrl = typeof obj?.file === "string" ? obj.file.trim() : "";
    const fileFormat = typeof obj?.file_format === "string" ? obj.file_format : "";
    if (
      !fileUrl.startsWith("https://cdn.humanatlas.io/digital-objects/") ||
      !fileUrl.toLowerCase().endsWith(".glb") ||
      (fileFormat && fileFormat !== "model/gltf-binary")
    ) {
      continue;
    }

    const label = cleanText(rec.label, 80);
    const subpath = cleanText(obj?.file_subpath, 80).replace(/^VH_[MF]_?/i, "");
    const sex = cleanText(rec.sex, 20);
    const displayLabel = label || subpath || "Organ";
    const title = sex
      ? `${displayLabel.charAt(0).toUpperCase()}${displayLabel.slice(1)} (${sex})`
      : `${displayLabel.charAt(0).toUpperCase()}${displayLabel.slice(1)}`;

    // Prefer lighter female organ first when two sexes share the same organ so 1.7MB beats 4.0MB, both <= 5MB.
    const lightBonus = sex.toLowerCase() === "female" ? 1 : 0;

    const cand: Candidate = {
      rawUrl: fileUrl,
      title: cleanText(title, 100),
      author: "NIH Human Reference Atlas (HuBMAP)",
      license: "CC-BY-4.0",
      sourceUrl:
        typeof rec["@id"] === "string" && rec["@id"].startsWith("https://")
          ? rec["@id"]
          : "https://humanatlas.io/",
      provider: "Human Reference Atlas",
      providerRank: 28 + lightBonus,
      matchText: `${label} ${subpath}`,
      isDirectSubject: true,
    };
    if (scoreCandidate(cand, subjectTokens, coreTokens) > 0) {
      candidates.push(cand);
    }
  }
  return candidates;
}

// Source 2: NASA 3D Resources — NASA Public Domain space & aerospace GLBs
async function searchNasa3d(
  subjectTokens: string[],
  coreTokens: string[]
): Promise<Candidate[]> {
  const data = (await fetchJsonWithTimeout(
    "https://api.github.com/repos/nasa/NASA-3D-Resources/git/trees/master?recursive=1",
    { headers: githubHeaders() }
  )) as { tree?: Array<{ path?: string; type?: string; size?: number }> } | null;
  if (!data || !Array.isArray(data.tree)) return [];

  const candidates: Candidate[] = [];
  for (const item of data.tree) {
    if (item?.type !== "blob" || typeof item.path !== "string") continue;
    if (!item.path.toLowerCase().endsWith(".glb")) continue;
    const size = typeof item.size === "number" ? item.size : 0;
    if (size <= 0 || size > MAX_GLB_BYTES) continue;

    const cleanName = item.path
      .split("/")
      .pop()
      ?.replace(/\.glb$/i, "")
      .replace(/[_-]+/g, " ")
      .trim();
    const folderName = item.path.split("/").slice(-2, -1)[0]?.replace(/[_-]+/g, " ").trim() ?? "";
    const encodedPath = encodePathSegments(item.path);
    const cand: Candidate = {
      rawUrl: `https://raw.githubusercontent.com/nasa/NASA-3D-Resources/master/${encodedPath}`,
      title: cleanText(cleanName || folderName || "NASA 3D Model", 100),
      author: "NASA",
      license: "Public Domain (NASA)",
      sourceUrl: `https://github.com/nasa/NASA-3D-Resources/blob/master/${encodedPath}`,
      provider: "NASA 3D Resources",
      providerRank: 24,
      knownSize: size,
      matchText: `${cleanName ?? ""} ${folderName}`,
    };
    if (scoreCandidate(cand, subjectTokens, coreTokens) > 0) {
      candidates.push(cand);
    }
  }
  return candidates;
}

// Source 3: Smithsonian Open Access — CC0 museum, fossil, artifact & space GLBs
function extractSmithsonianModels(row: unknown): {
  title: string;
  author: string;
  license: string;
  sourceUrl: string;
  rawUrl: string;
  size: number;
}[] {
  const out: {
    title: string;
    author: string;
    license: string;
    sourceUrl: string;
    rawUrl: string;
    size: number;
  }[] = [];
  if (!row || typeof row !== "object") return out;
  const r = row as Record<string, unknown>;
  const content = r.content as Record<string, unknown> | undefined;
  const desc = content?.descriptiveNonRepeating as Record<string, unknown> | undefined;
  const onlineMedia = desc?.online_media as Record<string, unknown> | undefined;
  const mediaList = Array.isArray(onlineMedia?.media) ? onlineMedia.media : [];
  const freetext = content?.freetext as Record<string, unknown> | undefined;
  const notes = Array.isArray(freetext?.name)
    ? (freetext.name as Array<{ content?: string }>)
        .map((n) => cleanText(n?.content, 80))
        .filter(Boolean)
    : [];

  const title = cleanText(desc?.title && (desc.title as { content?: string }).content, 100) ||
    cleanText(r.title, 100) ||
    "Smithsonian 3D Model";
  const author =
    cleanText(desc?.data_source, 80) || notes[0] || "Smithsonian Institution";
  const recordId = cleanText(desc?.record_ID, 64);
  const sourceUrl =
    typeof desc?.record_link === "string" && desc.record_link.startsWith("https://")
      ? desc.record_link
      : recordId
      ? `https://3d.si.edu/object/${encodeURIComponent(recordId)}`
      : "https://3d.si.edu/";

  for (const m of mediaList) {
    if (!m || typeof m !== "object") continue;
    const media = m as Record<string, unknown>;
    const usage = media.usage as { access?: string } | undefined;
    const access = cleanText(usage?.access, 32).toUpperCase();
    if (access !== "CC0") continue;

    const resources = Array.isArray(media.resources) ? media.resources : [];
    for (const res of resources) {
      if (!res || typeof res !== "object") continue;
      const resource = res as Record<string, unknown>;
      const url = typeof resource.url === "string" ? resource.url.trim() : "";
      if (
        !url.startsWith("https://3d-api.si.edu/content/document/") ||
        !url.toLowerCase().endsWith(".glb")
      ) {
        continue;
      }
      const label = cleanText(resource.label ?? resource.filename, 80).toLowerCase();
      if (label.includes("zip") || label.includes("usdz") || label.includes("obj")) continue;

      let fileSize = typeof resource.size === "number" ? resource.size : 0;
      if (fileSize <= 0 && Array.isArray(resource.attributes)) {
        for (const attr of resource.attributes) {
          if (attr && typeof attr === "object" && "FILE_SIZE" in attr) {
            const fsVal = Number((attr as Record<string, unknown>).FILE_SIZE);
            if (Number.isFinite(fsVal) && fsVal > 0) {
              fileSize = fsVal;
              break;
            }
          }
        }
      }
      if (fileSize > MAX_GLB_BYTES) continue;

      out.push({
        title,
        author,
        license: "CC0",
        sourceUrl,
        rawUrl: url,
        size: fileSize > 0 ? fileSize : 1024 * 1024,
      });
    }
  }
  return out;
}

async function searchSmithsonian(
  searchString: string,
  subjectTokens: string[],
  coreTokens: string[]
): Promise<Candidate[]> {
  if (!searchString) return [];
  const apiKey = process.env.SMITHSONIAN_API_KEY?.trim() || "DEMO_KEY";
  const q = encodeURIComponent(`${searchString} AND online_media_type:"3D Models"`);
  const endpoint = `https://api.si.edu/openaccess/api/v1.0/search?q=${q}&rows=15&api_key=${encodeURIComponent(
    apiKey
  )}`;
  const data = (await fetchJsonWithTimeout(endpoint)) as {
    response?: { rows?: unknown[] };
  } | null;
  const rows = Array.isArray(data?.response?.rows) ? data.response.rows : [];
  if (rows.length === 0) return [];

  const candidates: Candidate[] = [];
  for (const row of rows) {
    const models = extractSmithsonianModels(row);
    for (const m of models) {
      const dracoBonus = m.rawUrl.toLowerCase().includes("draco") ? 3 : 0;
      const cand: Candidate = {
        rawUrl: m.rawUrl,
        title: m.title,
        author: m.author,
        license: m.license,
        sourceUrl: m.sourceUrl,
        provider: "Smithsonian Open Access",
        providerRank: 20 + dracoBonus,
        knownSize: m.size,
        matchText: m.title,
      };
      if (scoreCandidate(cand, subjectTokens, coreTokens) > 0) {
        candidates.push(cand);
      }
    }
  }
  return candidates;
}

// Source 4: Three.js Official Sample Models — MIT GLBs
async function searchThreeJsModels(
  subjectTokens: string[],
  coreTokens: string[]
): Promise<Candidate[]> {
  const data = await fetchJsonWithTimeout(
    "https://api.github.com/repos/mrdoob/three.js/contents/examples/models/gltf",
    { headers: githubHeaders() }
  );
  if (!Array.isArray(data)) return [];

  const candidates: Candidate[] = [];
  for (const raw of data) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as { name?: string; type?: string; size?: number; html_url?: string };
    if (item.type !== "file" || typeof item.name !== "string") continue;
    if (!item.name.toLowerCase().endsWith(".glb")) continue;
    const size = typeof item.size === "number" ? item.size : 0;
    if (size <= 0 || size > MAX_GLB_BYTES) continue;

    const cleanName = item.name.replace(/\.glb$/i, "").replace(/[_-]+/g, " ").trim();
    const encoded = encodeURIComponent(item.name);
    const cand: Candidate = {
      rawUrl: `https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/${encoded}`,
      title: cleanText(cleanName, 100),
      author: "Three.js Contributors",
      license: "MIT",
      sourceUrl:
        typeof item.html_url === "string" && item.html_url.startsWith("https://")
          ? item.html_url
          : `https://github.com/mrdoob/three.js/blob/dev/examples/models/gltf/${encoded}`,
      provider: "Three.js Examples",
      providerRank: 16,
      knownSize: size,
      matchText: cleanName,
    };
    if (scoreCandidate(cand, subjectTokens, coreTokens) > 0) {
      candidates.push(cand);
    }
  }
  return candidates;
}

const KHRONOS_EXCLUDED = new Set([
  "BrainStem",
  "CesiumMan",
  "RiggedFigure",
  "RiggedSimple",
  "RecursiveSkeletons",
]);

// Source 5: Khronos glTF-Sample-Assets — CC0 / CC-BY-4.0 GLBs
async function searchKhronosModels(
  subjectTokens: string[],
  coreTokens: string[]
): Promise<Candidate[]> {
  const data = await fetchJsonWithTimeout(
    "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/model-index.json"
  );
  if (!Array.isArray(data)) return [];

  const candidates: Candidate[] = [];
  for (const raw of data) {
    if (!raw || typeof raw !== "object") continue;
    const entry = raw as {
      name?: string;
      label?: string;
      tags?: string[];
      variants?: Record<string, string>;
    };
    if (typeof entry.name !== "string" || !entry.variants) continue;
    if (KHRONOS_EXCLUDED.has(entry.name)) continue;
    if (Array.isArray(entry.tags) && entry.tags.includes("testing")) continue;
    const glbVariant =
      entry.variants["glTF-Binary"] ?? entry.variants["glTF-Binary-KTX-ETC1S-Draco"];
    if (typeof glbVariant !== "string" || !glbVariant.toLowerCase().endsWith(".glb")) {
      continue;
    }

    const title = cleanText(entry.label || entry.name, 100);
    const rawUrl = `https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/${encodeURIComponent(
      entry.name
    )}/glTF-Binary/${encodeURIComponent(glbVariant)}`;

    const cand: Candidate = {
      rawUrl,
      title,
      author: "Khronos Group glTF Sample Assets",
      license: "CC0 / CC-BY-4.0",
      sourceUrl: `https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/${encodeURIComponent(
        entry.name
      )}`,
      provider: "Khronos glTF-Sample-Assets",
      providerRank: 14,
      matchText: `${entry.label ?? ""} ${entry.name}`,
    };
    if (scoreCandidate(cand, subjectTokens, coreTokens) > 0) {
      candidates.push(cand);
    }
  }
  return candidates;
}

// Source 6 (optional env key): Poly Pizza — CC0 / CC-BY low-poly GLBs
async function searchPolyPizza(
  searchString: string,
  subjectTokens: string[],
  coreTokens: string[]
): Promise<Candidate[]> {
  const key = process.env.POLY_PIZZA_API_KEY?.trim();
  if (!key || !searchString) return [];

  const data = (await fetchJsonWithTimeout(
    `https://api.poly.pizza/v1.1/search/${encodeURIComponent(searchString)}`,
    { headers: { "x-auth-token": key } }
  )) as { results?: Array<Record<string, unknown>> } | null;
  const results = Array.isArray(data?.results) ? data.results : [];

  const candidates: Candidate[] = [];
  for (const item of results) {
    const download = typeof item?.Download === "string" ? item.Download.trim() : "";
    const license = cleanText(item?.Licence ?? item?.License, 60);
    const upperLicense = license.toUpperCase();
    if (!upperLicense.includes("CC0") && !upperLicense.includes("CC-BY")) continue;
    let allowedHost = false;
    try {
      const u = new URL(download);
      allowedHost =
        u.protocol === "https:" &&
        u.hostname === "static.poly.pizza" &&
        u.pathname.toLowerCase().endsWith(".glb");
    } catch {
      allowedHost = false;
    }
    if (!allowedHost) continue;

    const title = cleanText(item?.Title, 100) || "Poly Pizza Model";
    const author = cleanText(item?.Creator, 80) || "Poly Pizza Creator";
    const id = typeof item?.ID === "string" ? item.ID : "";
    const cand: Candidate = {
      rawUrl: download,
      title,
      author,
      license,
      sourceUrl: id ? `https://poly.pizza/m/${encodeURIComponent(id)}` : "https://poly.pizza/",
      provider: "Poly Pizza",
      providerRank: 12,
      matchText: title,
    };
    if (scoreCandidate(cand, subjectTokens, coreTokens) > 0) {
      candidates.push(cand);
    }
  }
  return candidates;
}

export async function resolveExternal3dAsset(rawQuery: string): Promise<ExternalAssetResult> {
  const { coreTokens, subjectTokens, searchString } = extractQueryTerms(rawQuery);
  if (subjectTokens.length === 0 || !searchString) {
    return { found: false, checkedSources: [] };
  }

  const sources: Array<{ name: string; run: () => Promise<Candidate[]> }> = [
    {
      name: "Human Reference Atlas",
      run: () => searchHumanAtlas(subjectTokens, coreTokens),
    },
    {
      name: "NASA 3D Resources",
      run: () => searchNasa3d(subjectTokens, coreTokens),
    },
    {
      name: "Smithsonian Open Access",
      run: () => searchSmithsonian(searchString, subjectTokens, coreTokens),
    },
    {
      name: "Three.js Examples",
      run: () => searchThreeJsModels(subjectTokens, coreTokens),
    },
    {
      name: "Khronos glTF-Sample-Assets",
      run: () => searchKhronosModels(subjectTokens, coreTokens),
    },
  ];

  if (process.env.POLY_PIZZA_API_KEY?.trim()) {
    sources.push({
      name: "Poly Pizza",
      run: () => searchPolyPizza(searchString, subjectTokens, coreTokens),
    });
  }

  const settled = await Promise.allSettled(sources.map((s) => s.run()));
  const checkedSources = sources.map((s) => s.name);

  const allCandidates: Array<{ cand: Candidate; score: number }> = [];
  for (const outcome of settled) {
    if (outcome.status !== "fulfilled") continue;
    for (const cand of outcome.value) {
      const score = scoreCandidate(cand, subjectTokens, coreTokens);
      if (score > 0) {
        allCandidates.push({ cand, score });
      }
    }
  }

  allCandidates.sort((a, b) => b.score - a.score);

  for (const { cand } of allCandidates.slice(0, 5)) {
    const okSize = await headSizeWithinLimit(cand.rawUrl, cand.knownSize);
    if (!okSize) continue;
    return {
      found: true,
      assetUrl: `/api/assets/file?url=${encodeURIComponent(cand.rawUrl)}`,
      title: cand.title,
      author: cand.author,
      license: cand.license,
      sourceUrl: cand.sourceUrl,
      provider: cand.provider,
      checkedSources,
    };
  }

  return { found: false, checkedSources };
}
