// BolKeSeekho — core data contracts (spec §5)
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
// Visuals
// ---------------------------------------------------------------------------

export interface Scene3DObject {
  id: string;
  shape: "sphere" | "box" | "cylinder" | "cone" | "torus";
  position: [number, number, number];
  radius?: number;
  scale?: [number, number, number];
  color: string;
  texture?: "solid" | "earth" | "sun" | "banded" | "pizza" | "chocolate" | "leaf" | "water" | "glow";
  ringColor?: string;
  label?: string;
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

export type VisualSpec =
  | { type: "pizza"; slices: number; lit: number[]; label?: string; pulseParts?: boolean }
  | { type: "bar"; parts: number; lit: number[]; label?: string }
  | { type: "numberline"; divisions: number; hopTo?: number; label?: string }
  | { type: "roti"; pieces: number; people: number }
  | { type: "orbit"; focus: "all" | "sun" | "earth"; labels: boolean }
  | { type: "lightray"; scene: "straight" | "shadow" | "mirror" }
  | {
      type: "leaf";
      show: Array<"sun" | "water" | "co2" | "o2" | "glucose">;
    }
  | {
      type: "watercycle";
      stage: "evaporation" | "condensation" | "rain" | "all";
    }
  | {
      type: "scene3d";
      title?: string;
      objects: Scene3DObject[];
      arrows?: Scene3DArrow[];
    };

// ---------------------------------------------------------------------------
// Lesson
// ---------------------------------------------------------------------------

export interface LessonStep {
  id: string;
  visual: VisualSpec;
  say: Line;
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
  steps: LessonStep[]; // 4 or 5 steps
  question: Question;
  reteach: [Reteach, Reteach]; // exactly 2 alternate pictures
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
// API contracts (spec §5 / §11)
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

