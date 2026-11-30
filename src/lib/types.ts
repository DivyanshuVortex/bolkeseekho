// BolKeSeekho — core data contracts (generic 2D & 3D visuals + lessons)
// Keep this file pure: no imports from react, next or browser APIs.

// ---------------------------------------------------------------------------
// Language
// ---------------------------------------------------------------------------

export type Lang = "hi" | "hinglish" | "en";

/** A single user-facing string in all three renderings. */
export interface Line {
  hi?: string;
  roman?: string;
  en?: string;
}

/**
 * Returns the display string for a Line given the active language.
 * hi   → line.hi
 * hinglish → line.roman
 * en   → line.en
 */
export function show(line: Line, lang: Lang): string {
  if (lang === "hi") return line.hi ?? line.roman ?? line.en ?? "";
  if (lang === "hinglish") return line.roman ?? line.hi ?? line.en ?? "";
  return line.en ?? line.roman ?? line.hi ?? "";
}

/**
 * Returns the speech string for a Line given the active language.
 * hi/hinglish → line.hi (Devanagari voices pronounce it better)
 * en          → line.en
 */
export function say(line: Line, lang: Lang): string {
  if (lang === "en") return line.en ?? line.hi ?? "";
  return line.hi ?? line.en ?? "";
}

// ---------------------------------------------------------------------------
// Generic Visuals (2D SVG Engine + 3D Scene Engine)
// ---------------------------------------------------------------------------

export type DiagramAnim = "none" | "pulse" | "float" | "flow" | "spin" | "pop";
export type DiagramTheme = "space" | "sky" | "lab" | "blueprint" | "warm";

export type Diagram2DElement =
  | {
      kind: "rect";
      x: number;
      y: number;
      w: number;
      h: number;
      rx?: number;
      fill: string;
      fillTo?: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
      rotate?: number;
      animate?: DiagramAnim;
      label?: string;
    }
  | {
      kind: "circle";
      cx: number;
      cy: number;
      r: number;
      fill: string;
      fillTo?: string;
      stroke?: string;
      strokeWidth?: number;
      dashed?: boolean;
      glow?: boolean;
      opacity?: number;
      animate?: DiagramAnim;
      label?: string;
    }
  | {
      kind: "ellipse";
      cx: number;
      cy: number;
      rx: number;
      ry: number;
      rotate?: number;
      fill: string;
      fillTo?: string;
      stroke?: string;
      strokeWidth?: number;
      dashed?: boolean;
      opacity?: number;
      animate?: DiagramAnim;
      label?: string;
    }
  | {
      kind: "wedge";
      cx: number;
      cy: number;
      r: number;
      startDeg: number;
      endDeg: number;
      fill: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
      animate?: DiagramAnim;
      label?: string;
    }
  | {
      kind: "polygon";
      points: Array<[number, number]>;
      fill: string;
      fillTo?: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
      animate?: DiagramAnim;
      label?: string;
    }
  | {
      kind: "path";
      d: string;
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      dashed?: boolean;
      opacity?: number;
      animate?: DiagramAnim;
      label?: string;
    }
  | {
      kind: "arrow";
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      cx?: number;
      cy?: number;
      color: string;
      strokeWidth?: number;
      dashed?: boolean;
      bidirectional?: boolean;
      animate?: DiagramAnim;
      label?: string;
    }
  | {
      kind: "callout";
      x: number;
      y: number;
      text: string;
      color?: string;
      bg?: string;
      targetX?: number;
      targetY?: number;
      animate?: DiagramAnim;
    };

export interface Diagram2DLayoutNode {
  id: string;
  label: string;
  color?: string;
  icon?: string;
}

export interface Diagram2DLayoutEdge {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
}

export interface Diagram2DLayerItem {
  id: string;
  label: string;
  value?: string;
  color: string;
}

export interface Diagram2DCompareSide {
  title: string;
  color: string;
  points: string[];
}

export type Diagram2DLayoutElement =
  | {
      kind: "cycle";
      nodes: Diagram2DLayoutNode[];
      activeId?: string;
    }
  | {
      kind: "layers";
      variant?: "concentric" | "stacked";
      layers: Diagram2DLayerItem[];
      activeId?: string;
    }
  | {
      kind: "flow";
      direction?: "lr" | "tb";
      nodes: Diagram2DLayoutNode[];
      edges?: Diagram2DLayoutEdge[];
      activeId?: string;
    }
  | {
      kind: "compare";
      left: Diagram2DCompareSide;
      right: Diagram2DCompareSide;
      shared?: string[];
    };

export interface Diagram2DSpec {
  type: "diagram2d";
  theme?: DiagramTheme;
  title?: string;
  subtitle?: string;
  /** Optional internet image URL for low-config 2D mode on dynamic topics. */
  imageUrl?: string;
  /** Optional sanitized custom vector SVG markup inside 960x540 space. */
  svg?: string;
  elements?: Diagram2DElement[];
  /** Optional semantic auto-layout macro (takes precedence over elements[] when set). */
  layout?: Diagram2DLayoutElement;
}

export type Scene3DTexture =
  | "solid"
  | "earth"
  | "sun"
  | "banded"
  | "metallic"
  | "glass"
  | "glow"
  | "striped";

export interface Scene3DObject {
  id: string;
  shape:
    | "sphere"
    | "box"
    | "cylinder"
    | "cone"
    | "torus"
    | "plane"
    | "wedge"
    | "tube"
    | "wave"
    | "helix"
    | "grid";
  position: [number, number, number];
  rotation?: [number, number, number];
  radius?: number;
  scale?: [number, number, number];
  points?: Array<[number, number, number]>;
  amplitude?: number;
  frequency?: number;
  turns?: number;
  gridW?: number;
  gridH?: number;
  color: string;
  texture?: Scene3DTexture;
  ringColor?: string;
  label?: string;
  /** Optional 1-3 word physical object name for runtime external 3D GLB lookup (never a URL/ID). */
  assetQuery?: string;
  /** Optional allowlisted runtime GLB URL (for direct/curated specs; never generated by LLM). */
  assetUrl?: string;
  /** Verified provider attribution metadata attached server-side for external GLB models. */
  assetMeta?: {
    title?: string;
    author?: string;
    license?: string;
    sourceUrl?: string;
    provider?: string;
  };
  spin?: number;
  bob?: boolean;
  orbitRadius?: number;
  orbitSpeed?: number;
}

export interface Scene3DArrow {
  from: [number, number, number];
  to: [number, number, number];
  color?: string;
  label?: string;
}

export interface Scene3DParticleSystem {
  kind: "rising" | "falling" | "orbit" | "spark";
  origin: [number, number, number];
  spread?: number;
  color: string;
  count?: number;
}

export interface Scene3DSpec {
  type: "scene3d";
  theme?: "space" | "sky" | "lab" | "studio";
  title?: string;
  objects: Scene3DObject[];
  arrows?: Scene3DArrow[];
  particles?: Scene3DParticleSystem[];
}

export interface VisualBundleSpec {
  type: "bundle";
  diagram2d: Diagram2DSpec;
  scene3d: Scene3DSpec;
}

export type VisualSpec = Diagram2DSpec | Scene3DSpec | VisualBundleSpec;

// ---------------------------------------------------------------------------
// Lesson
// ---------------------------------------------------------------------------

export interface QuickCheck {
  prompt: Line;
  choices: [Line, Line, Line];
  correctIndex: 0 | 1 | 2;
  feedback: Line;
}

export interface ZoomRegion {
  /** Normalized horizontal focus point (0 = left, 1 = right). */
  x: number;
  /** Normalized vertical focus point (0 = top, 1 = bottom). */
  y: number;
  /** Zoom magnification factor (clamped 1 to 3.2). */
  scale: number;
}

export interface VisualPatch {
  focusIds?: string[];
  hiddenIds?: string[];
  dimOthers?: boolean;
  cameraHint?: [number, number, number];
  zoomRegion?: ZoomRegion;
  badge?: string;
  layoutActiveId?: string;
}

export interface StepControl {
  kind: "slider" | "toggle";
  label: Line;
  min?: number;
  max?: number;
  default?: number;
  unit?: string;
  onLabel?: Line;
  offLabel?: Line;
  defaultOn?: boolean;
  bind: {
    targetId: string;
    property: "rate" | "opacity" | "spin" | "size" | "active";
  };
}

export interface LessonStep {
  id: string;
  visual?: VisualSpec;
  visualPatch?: VisualPatch;
  say: Line;
  /** 4-5 concise key facts for deep detail & tap-to-question exploration. */
  facts?: Line[];
  /** Suggested cross-question chips for this step. */
  suggestedQuestions?: Line[];
  /** Lightweight per-step 3-choice check-in. */
  quickCheck?: QuickCheck;
  /** Scene3D object IDs to highlight per sentence during narration. */
  focusPerSentence?: string[][];
  /** Optional single-control interactive micro-simulation. */
  control?: StepControl;
}

export type Expected =
  | { kind: "fraction"; num: number; den: number; acceptEquivalent: boolean }
  | { kind: "number"; value: number }
  | { kind: "keywords"; anyOf: string[] }; // matched on romanized skeletons

export interface WrongPattern {
  match: Expected;
  misconception: string;
}

export interface Question {
  ask: Line;
  hint: Line;
  expected: Expected;
  wrong: WrongPattern[];
  harder?: Question;
}

export interface Reteach {
  visual: VisualSpec;
  say: Line[];
  reask: Line;
}

export interface Lesson {
  id: string;
  topicId: string;
  title: Line;
  /** Shared visual reused across steps when steps supply visualPatch. */
  baseVisual?: VisualSpec;
  steps: LessonStep[]; // 3 to 8 steps
  question?: Question;
  reteach?: [Reteach, Reteach];
  source: "library" | "ai";
}

export interface TopicMeta {
  id: string;
  title: Line;
  icon: string;
  aliases: string[];
}

// ---------------------------------------------------------------------------
// Voice / capabilities
// ---------------------------------------------------------------------------

export interface Capabilities {
  hasSTT: boolean;
  hasTTS: boolean;
  isSecure: boolean;
  ttsMode: "voice" | "captions-only";
  sttLocale: string; // e.g. "hi-IN"
  voiceName?: string;
}

// ---------------------------------------------------------------------------
// NLU
// ---------------------------------------------------------------------------

export type IntentKind = "yes" | "no" | "unclear";
export type CommandKind = "stop" | "repeat" | "next" | "slower";

export interface NluResult {
  intent: IntentKind;
  command?: CommandKind;
  topicId?: string;
  topicLabel?: string;
  struggling: boolean;
  safe: boolean;
  onTopic: boolean;
  activeLang: Lang;
}

// ---------------------------------------------------------------------------
// Answer evaluation
// ---------------------------------------------------------------------------

export type Verdict = "correct" | "wrong" | "unknown";

export interface EvalResult {
  verdict: Verdict;
  misconception?: string;
}

// ---------------------------------------------------------------------------
// API contracts
// ---------------------------------------------------------------------------

export interface HealthResponse {
  ok: true;
  ai: boolean;
}

export interface UnderstandRequest {
  utterance: string;
  lang: Lang;
}

export interface UnderstandResponse {
  knownTopicId?: string;
  topicLabel: string;
  struggling: boolean;
  onTopic: boolean;
  safe: boolean;
}

export interface LessonRequest {
  topicId?: string;
  topicLabel: string;
  lang: Lang;
  avoid?: string[];
}

export interface LessonResponse {
  lesson: Lesson;
}

export interface JudgeRequest {
  lessonId: string;
  question: Question;
  utterance: string;
  lang: Lang;
}

export interface JudgeResponse {
  correct: boolean;
  misconception?: string;
  feedback?: string;
}
