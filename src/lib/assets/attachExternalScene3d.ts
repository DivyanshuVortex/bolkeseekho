import { clampVisualSpec } from "@/lib/lessons/schema";
import {
  resolveExternal3dAsset,
  type ExternalAssetResult,
} from "@/lib/assets/resolveExternal3d";
import type { ExternalModelPromptInfo } from "@/lib/llm/prompts";
import type { Lesson, VisualSpec } from "@/lib/types";

export type Scene3DVisual = Extract<VisualSpec, { type: "scene3d" }>;

const VALID_SCENE3D_THEMES = new Set<Scene3DVisual["theme"]>([
  "space",
  "sky",
  "lab",
  "studio",
]);

function pickScene3dTheme(vis: VisualSpec | undefined): Scene3DVisual["theme"] {
  const rawTheme =
    vis?.type === "bundle"
      ? vis.diagram2d.theme
      : vis?.type === "diagram2d" || vis?.type === "scene3d"
      ? vis.theme
      : "studio";
  return rawTheme && VALID_SCENE3D_THEMES.has(rawTheme as Scene3DVisual["theme"])
    ? (rawTheme as Scene3DVisual["theme"])
    : "studio";
}

export async function resolveExternalModelForInputs(
  ...candidates: Array<string | undefined>
): Promise<ExternalAssetResult> {
  let lastResult: ExternalAssetResult = { found: false, checkedSources: [] };
  const tried = new Set<string>();
  for (const raw of candidates) {
    const clean = typeof raw === "string" ? raw.trim() : "";
    if (clean.length < 2 || tried.has(clean.toLowerCase())) continue;
    tried.add(clean.toLowerCase());
    const res = await resolveExternal3dAsset(clean);
    if (res.found && res.assetUrl) return res;
    lastResult = res;
  }
  return lastResult;
}

export function toExternalModelPromptInfo(
  asset: ExternalAssetResult,
  fallbackTitle: string
): ExternalModelPromptInfo | undefined {
  if (!asset.found || !asset.assetUrl) return undefined;
  return {
    title: asset.title || fallbackTitle,
    author: asset.author || "External Source",
    license: asset.license || "Open License",
    provider: asset.provider || "External 3D Source",
  };
}

export function buildExternalScene3d(
  asset: ExternalAssetResult,
  theme: Scene3DVisual["theme"] = "studio"
): Scene3DVisual {
  return clampVisualSpec({
    type: "scene3d",
    theme,
    title: (asset.title || "External 3D Model").slice(0, 60),
    objects: [
      {
        id: "external-model",
        shape: "sphere",
        position: [0, 0, 0],
        radius: 1.45,
        color: "#94a3b8",
        assetUrl: asset.assetUrl,
        assetMeta: {
          title: asset.title,
          author: asset.author,
          license: asset.license,
          sourceUrl: asset.sourceUrl,
          provider: asset.provider,
        },
        spin: 0.2,
      },
    ],
  }) as Scene3DVisual;
}

export function mergeExternalAssetIntoVisual(
  vis: VisualSpec | undefined,
  asset: ExternalAssetResult
): VisualSpec {
  const externalScene = buildExternalScene3d(asset, pickScene3dTheme(vis));
  if (!vis) return externalScene;
  if (vis.type === "diagram2d") {
    return { type: "bundle", diagram2d: vis, scene3d: externalScene };
  }
  if (vis.type === "bundle") {
    return { type: "bundle", diagram2d: vis.diagram2d, scene3d: externalScene };
  }
  if (vis.type === "scene3d") {
    return externalScene;
  }
  return vis;
}

export function attachExternalScene3dToLesson(
  lesson: Lesson,
  asset: ExternalAssetResult
): Lesson {
  if (!asset.found || !asset.assetUrl) return lesson;

  const externalScene = buildExternalScene3d(
    asset,
    pickScene3dTheme(lesson.baseVisual)
  );

  const mergeVisual = (vis: VisualSpec | undefined): VisualSpec | undefined => {
    if (!vis) return undefined;
    if (vis.type === "diagram2d") {
      return { type: "bundle", diagram2d: vis, scene3d: externalScene };
    }
    if (vis.type === "bundle") {
      return { type: "bundle", diagram2d: vis.diagram2d, scene3d: externalScene };
    }
    if (vis.type === "scene3d") {
      return externalScene;
    }
    return vis;
  };

  return {
    ...lesson,
    baseVisual: lesson.baseVisual ? mergeVisual(lesson.baseVisual) : undefined,
    steps: lesson.steps.map((step) => ({
      ...step,
      visual: step.visual ? mergeVisual(step.visual) : undefined,
      focusPerSentence: undefined,
      visualPatch: step.visualPatch
        ? {
            dimOthers: step.visualPatch.dimOthers,
            cameraHint: step.visualPatch.cameraHint,
            badge: step.visualPatch.badge,
            layoutActiveId: step.visualPatch.layoutActiveId,
          }
        : undefined,
      control: step.control
        ? {
            ...step.control,
            bind: {
              ...step.control.bind,
              targetId: "external-model",
            },
          }
        : undefined,
    })),
  };
}

