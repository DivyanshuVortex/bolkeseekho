// lib/visuals/capability.ts — device capability detection for adaptive 3D vs 2D rendering

export type DeviceTier = "high" | "low";

export interface DeviceCapability {
  tier: DeviceTier;
  can3d: boolean;
  reason: string;
}

export interface DeviceSignals {
  hasWebGL: boolean;
  isSoftwareRenderer: boolean;
  maxTextureSize: number;
  cores?: number;
  memoryGb?: number;
  saveData?: boolean;
}

const SOFTWARE_RENDERER_RE =
  /swiftshader|llvmpipe|softpipe|microsoft basic render|mesa offscreen/i;

/**
 * Pure classifier: decides whether the device can smoothly handle
 * advanced 3D models & WebGL scenes, or should use lightweight 2D zoom/pan visuals.
 */
export function classifyDeviceCapability(signals: DeviceSignals): DeviceCapability {
  if (signals.saveData) {
    return { tier: "low", can3d: false, reason: "save-data" };
  }
  if (!signals.hasWebGL) {
    return { tier: "low", can3d: false, reason: "no-webgl" };
  }
  if (signals.maxTextureSize > 0 && signals.maxTextureSize < 1024) {
    return { tier: "low", can3d: false, reason: "low-texture-limit" };
  }
  if (typeof signals.memoryGb === "number" && signals.memoryGb > 0 && signals.memoryGb < 2) {
    return { tier: "low", can3d: false, reason: "low-memory" };
  }
  if (typeof signals.cores === "number" && signals.cores > 0 && signals.cores < 2) {
    return { tier: "low", can3d: false, reason: "low-cpu-cores" };
  }
  if (
    signals.isSoftwareRenderer &&
    ((typeof signals.memoryGb === "number" && signals.memoryGb < 4) ||
      (typeof signals.cores === "number" && signals.cores < 4))
  ) {
    return { tier: "low", can3d: false, reason: "software-webgl-low-spec" };
  }
  return { tier: "high", can3d: true, reason: "hardware-3d-ready" };
}

/**
 * Browser-only detector: probes hardware concurrency, memory, save-data,
 * and WebGL support without loading Three.js.
 * Does NOT pass failIfMajorPerformanceCaveat: true so desktop Chrome/ANGLE works reliably.
 */
export function detectDeviceCapability(): DeviceCapability {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { tier: "low", can3d: false, reason: "ssr" };
  }

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };

  let hasWebGL = false;
  let isSoftwareRenderer = false;
  let maxTextureSize = 0;

  try {
    const canvas = document.createElement("canvas");
    const gl =
      (canvas.getContext("webgl2") as WebGL2RenderingContext | null) ??
      (canvas.getContext("webgl") as WebGLRenderingContext | null) ??
      (canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);

    if (gl) {
      hasWebGL = true;
      maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 0;
      const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
      if (debugInfo) {
        const renderer = String(
          gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) ?? ""
        );
        isSoftwareRenderer = SOFTWARE_RENDERER_RE.test(renderer);
      }
      const loseCtx = gl.getExtension("WEBGL_lose_context");
      loseCtx?.loseContext();
    }
  } catch {
    hasWebGL = false;
  }

  return classifyDeviceCapability({
    hasWebGL,
    isSoftwareRenderer,
    maxTextureSize,
    cores: typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : undefined,
    memoryGb: typeof nav.deviceMemory === "number" ? nav.deviceMemory : undefined,
    saveData: nav.connection?.saveData === true,
  });
}
