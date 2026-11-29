// nlu/intents.ts — yes/no, commands, struggling vs curious, topic extraction (spec §8.3)

import type { CommandKind, IntentKind } from "@/lib/types";
import { normalize } from "@/lib/nlu/normalize";
import { stripFillers } from "@/lib/nlu/topics";

const YES_PHRASES = [
  "ji haan", "ji ha", "haan ji", "hanji", "han ji", "bilkul sahi",
  "haan", "haa", "ha", "han", "हाँ", "हां", "हाँ जी",
  "ji", "जी", "जी हाँ", "sahi", "सही", "theek", "thik", "ठीक",
  "ok", "okay", "yes", "yess", "yeah", "yep", "yup", "ya", "yah",
  "correct", "bilkul", "बिल्कुल", "sure", "go ahead", "of course",
];

const NO_PHRASES = [
  "nahi", "nahin", "nai", "na", "naa", "nah", "नहीं", "ना",
  "no", "nope", "galat", "गलत", "not", "mat", "cancel",
];

const COMMAND_PATTERNS: Array<{ cmd: CommandKind; phrases: string[] }> = [
  {
    cmd: "stop",
    phrases: ["ruk jao", "ek minute", "ruko", "ruk", "रुको", "रुक", "stop", "wait", "thehro", "ठहरो", "pause"],
  },
  {
    cmd: "repeat",
    phrases: ["phir se bolo", "fir se bolo", "ek baar aur", "phir se", "fir se", "dobara", "फिर से", "दोबारा", "repeat", "again"],
  },
  {
    cmd: "next",
    phrases: ["aage badho", "aage", "आगे", "next", "agla", "अगला", "continue", "chalo", "चलो"],
  },
  {
    cmd: "slower",
    phrases: ["dheere bolo", "dheere", "धीरे", "slow", "slower", "slowly"],
  },
];

const STRUGGLE_PHRASES = [
  "samajh nahi", "samajh nhi", "dikkat", "mushkil", "nahi aata", "nahi aati",
  "nahi aate", "confuse", "confused", "doubt", "समझ नहीं", "समझ नही", "मुश्किल",
  "दिक्कत", "नहीं आता", "नहीं आती", "difficult", "hard", "dont understand",
  "don t understand", "do not understand", "not getting", "help",
];

/**
 * Detect yes / no / unclear.
 * Spec §8.3: if both yes and no appear in one utterance, the last one wins.
 */
export function detectYesNo(utterance: string): IntentKind {
  const norm = normalize(utterance);
  if (!norm) return "unclear";

  let lastIdx = -1;
  let result: IntentKind = "unclear";

  const scan = (phrases: string[], kind: "yes" | "no") => {
    for (const p of phrases) {
      const re = new RegExp(`(?:^|\\s)${escapeRegExp(p)}(?=\\s|$)`, "g");
      let m: RegExpExecArray | null;
      while ((m = re.exec(norm)) !== null) {
        if (m.index > lastIdx) {
          lastIdx = m.index;
          result = kind;
        }
      }
    }
  };

  scan(YES_PHRASES, "yes");
  scan(NO_PHRASES, "no");

  return result;
}

/** Check primary transcript first, then fallback to STT recognition alternatives. */
export function detectYesNoAcross(
  transcript: string,
  alternatives?: Array<{ transcript: string }>
): IntentKind {
  const primary = detectYesNo(transcript);
  if (primary !== "unclear") return primary;
  if (alternatives) {
    for (const alt of alternatives) {
      const intent = detectYesNo(alt.transcript);
      if (intent !== "unclear") return intent;
    }
  }
  return "unclear";
}

/** Detect playback / navigation voice command. */
export function detectCommand(utterance: string): CommandKind | undefined {
  const norm = normalize(utterance);
  if (!norm) return undefined;

  for (const { cmd, phrases } of COMMAND_PATTERNS) {
    for (const p of phrases) {
      const re = new RegExp(`(?:^|\\s)${escapeRegExp(p)}(?=\\s|$)`);
      if (re.test(norm)) return cmd;
    }
  }
  return undefined;
}

/** Detect if the child is struggling with a topic vs curious. */
export function isStruggling(utterance: string): boolean {
  const norm = normalize(utterance);
  return STRUGGLE_PHRASES.some((p) => norm.includes(p));
}

/** Extract a 1–4 word candidate topic label after stripping filler words. */
export function extractTopicLabel(utterance: string): string {
  const words = stripFillers(utterance);
  return words.slice(0, 4).join(" ");
}

/** Detect choice after completing a question ("harder" vs "new topic"). */
export function detectPostCorrectChoice(
  utterance: string
): "harder" | "new" | undefined {
  const norm = normalize(utterance);
  if (!norm) return undefined;

  if (
    /\b(mushkil|harder|hard|tough|difficult|try)\b/.test(norm) ||
    norm.includes("मुश्किल") ||
    norm.includes("कठिन")
  ) {
    return "harder";
  }

  if (
    /\b(naya|new|topic|aur|doosra|dusra|next|change)\b/.test(norm) ||
    norm.includes("नया") ||
    norm.includes("टॉपिक") ||
    norm.includes("दूसरा")
  ) {
    return "new";
  }

  return undefined;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

