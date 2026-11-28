// voice/echoGuard.ts — interrupt and echo suppression (spec §6.4)
// Decides whether an interim transcript during speech is a real barge-in
// (child is talking) or the app hearing its own speaker output.

/** Tokenize to skeleton words for echo matching. */
function toTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .split(/\s+/)
    .filter((t) => t.length > 0);
}

/**
 * Decide whether a heard transcript during TTS is an echo of what's being spoken.
 *
 * Heuristic (spec §6.4):
 *   - If the transcript has fewer than 2 words → ignore (too short to act on)
 *   - If 50% or more of its skeleton tokens appear in the currently-speaking line → echo, ignore
 *   - Otherwise → real barge-in, the child is talking
 */
export function isEcho(
  heard: string,
  currentlySpeaking: string
): boolean {
  const heardTokens = toTokens(heard);
  if (heardTokens.length < 2) return true; // too short, ignore

  const speakingTokens = new Set(toTokens(currentlySpeaking));
  if (speakingTokens.size === 0) return false;

  const overlap = heardTokens.filter((t) => speakingTokens.has(t)).length;
  const overlapRatio = overlap / heardTokens.length;

  // If half or more of what was heard is in the spoken line, it's likely echo
  return overlapRatio >= 0.5;
}

export type InterruptMode = "full-duplex" | "command-window";

/**
 * Decide whether to treat an interim result as a user barge-in.
 * Returns "barge-in" | "command" | "ignore".
 *
 * "command" — the transcript matches a known command keyword
 * "barge-in" — it's genuinely the child talking
 * "ignore" — it's echo or too short
 */
export function classifyInterrupt(
  heard: string,
  currentlySpeaking: string,
  mode: InterruptMode
): "command" | "barge-in" | "ignore" {
  const lower = heard.toLowerCase().trim();

  // Check for commands first regardless of mode
  if (isCommand(lower)) return "command";

  if (mode === "command-window") {
    // In command-window mode only commands are accepted during speech
    return "ignore";
  }

  // full-duplex: check echo
  if (isEcho(heard, currentlySpeaking)) return "ignore";

  return "barge-in";
}

/** Known command keywords (spec §8.3). */
function isCommand(text: string): boolean {
  const commands = [
    "ruko", "ruk", "stop", "wait", "thehro",
    "phir se bolo", "phir se", "dobara", "fir se", "repeat", "again",
    "aage", "aage badho", "next", "agla", "continue", "chalo",
    "dheere", "slow", "dheere bolo",
  ];
  return commands.some((c) => text.includes(c));
}

