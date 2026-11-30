// BolKeSeekho — string keys and the Strings type
// All user-facing copy lives here. Never put strings inline in components.

import type { Lang, Line } from "@/lib/types";

export interface Strings {
  greeting: Line;
  confirmStruggling: Line; // {topic} placeholder
  confirmCurious: Line; // {topic} placeholder
  confirmNo: Line;
  notHeard: Line;
  thinkingPause: Line;
  wrongReteach: Line;
  correct: Line[];   // rotate 3 variants
  retry: Line[];     // rotate 3 variants
  offerAfterCorrect: Line;
  gracefulExit: Line;
  offTopicSteer: Line;
  selfHarmHelp: Line;
  aiNotSetNote: Line;
  buildingLesson: Line;
  pictureFallback: Line;
  micPermissionDenied: Line;
  unsupportedBrowser: Line;
  checkInternet: Line;
  soundUnavailable: Line;
  haaYaNahi: Line;
  ui: {
    chooseLang: string;
    tapToSpeak: string;
    listening: string;
    speaking: string;
    thinking: string;
    blocked: string;
    ruko: string;
    phirSe: string;
    aage: string;
    play: string;
    tryAgain: string;
    goSlower: string;
    comeBackLater: string;
    harderQuestion: string;
    newTopic: string;
    chooseTopic: string;
    typePlaceholder: string;
    send: string;
    askDoubt: string;
    askDoubtPrompt: string;
    backToLesson: string;
    askPlaceholder: string;
    dragHint3d: string;
    aiLabel: string;
    offlineLabel: string;
    insecureContextHelp: string;
    tapAndSpeakNote: string;
    typeFieldLabel: string;
    askFieldLabel: string;
    keyFactsTitle: string;
    tapToInterrupt: string;
    no3dModelTitle: string;
    no3dModelBody: string;
    cancelBuild: string;
    topicsLearnedOne: string;
    topicsLearnedMany: string;
    micSteps: [string, string, string];
    buildStages: [string, string, string, string];
  };
}

/** Fill {topic} placeholder. */
export function fmt(template: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce(
    (s, [k, v]) => s.replace(new RegExp(`\\{${k}\\}`, "g"), v),
    template
  );
}

/** Rotate through an array of variants using a simple counter. */
export function rotate<T>(arr: T[], n: number): T {
  return arr[n % arr.length]!;
}

/** Get display text from a Line for the given language. */
export function showLine(line: Line, lang: Lang): string {
  if (lang === "hi") return line.hi ?? line.roman ?? line.en ?? "";
  if (lang === "hinglish") return line.roman ?? line.hi ?? line.en ?? "";
  return line.en ?? line.roman ?? line.hi ?? "";
}

/** Get speech text from a Line for the given language. */
export function sayLine(line: Line, lang: Lang): string {
  if (lang === "en") return line.en ?? line.hi ?? "";
  return line.hi ?? line.en ?? "";
}

