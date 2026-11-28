// voice/echoGuard.ts — interrupt and echo suppression (spec §6.4)
// Decides whether an interim transcript during speech is a real barge-in
// (child is talking) or the app hearing its own speaker output.
// Uses normalize + romanize + skeleton so Hindi Devanagari TTS vs Roman/Devanagari STT match.

import { normalize } from "@/lib/nlu/normalize";
import { skeleton } from "@/lib/nlu/fuzzy";
import { detectCommand } from "@/lib/nlu/intents";

/** Tokenize to phonetic skeleton words for cross-script echo matching. */
function toTokens(text: string): string[] {
  const norm = normalize(text);
  if (!norm) return [];
  return norm
    .split(/\s+/)
    .map((w) => skeleton(w))
    .filter((t) => t.length > 0);
}

/**
 * Decide whether a heard transcript during TTS is an echo of what's being spoken.
 *
 * Heuristic (spec §6.4):
 *   - If the transcript has fewer than 2 words -> ignore (too short to act on)
 *   - If 50% or more of its skeleton tokens appear in the currently-speaking line -> echo, ignore
 *   - Otherwise -> real barge-in, the child is talking
 */
export function isEcho(
  heard: string,
  currentlySpeaking: string
): boolean {
  const heardTokens = toTokens(heard);
  // Require at least 2 non-command words before treating as a barge-in
  // to avoid accidental self-interruption from 1-word speaker echoes,
  // while still accepting 2-word topics like "solar system" or "water cycle".
  if (heardTokens.length < 2) return true;

  const speakingTokens = new Set(toTokens(currentlySpeaking));
  if (speakingTokens.size === 0) return false;

  const overlap = heardTokens.filter((t) => speakingTokens.has(t)).length;
  const overlapRatio = overlap / heardTokens.length;

  // If half or more of what was heard is in the spoken line, it's likely echo
  return overlapRatio >= 0.5;
}

export type InterruptMode = "full-duplex" | "command-window";

/**
 * Decide whether to treat an interim/final result during TTS as a user barge-in.
 * Returns "command" | "barge-in" | "ignore".
 */
export function classifyInterrupt(
  heard: string,
  currentlySpeaking: string,
  mode: InterruptMode
): "command" | "barge-in" | "ignore" {
  // Check for commands first regardless of mode (works in Hindi, Devanagari, Hinglish, English)
  if (detectCommand(heard)) return "command";

  if (mode === "command-window") {
    // In command-window mode only commands are accepted during speech
    return "ignore";
  }

  // full-duplex: check cross-script skeleton echo
  if (isEcho(heard, currentlySpeaking)) return "ignore";

  return "barge-in";
}

