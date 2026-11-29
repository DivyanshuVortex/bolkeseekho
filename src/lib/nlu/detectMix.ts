// nlu/detectMix.ts — detect Hindi vs Hinglish vs English from child's speech (spec §8.4)

import type { Lang } from "@/lib/types";
import { normalize } from "@/lib/nlu/normalize";

const HINGLISH_FUNCTION_WORDS = new Set([
  "hai", "hain", "kya", "ka", "ki", "ke", "mein", "nahi", "nahin",
  "karo", "samajh", "batao", "kaise", "mujhe", "tum", "tumhe", "haan",
  "achha", "accha", "ruko", "aage", "phir", "dobara", "dheere",
  "bata", "aur", "toh", "yeh", "woh", "kitna", "hissa", "tukde", "khaya",
  "khaye", "aaj", "seekhna", "padhni", "padhna", "aa", "raha", "rahe",
  "rahi", "aata", "ek", "teen", "char", "paanch", "chhe", "saat",
  "aath", "nau", "das", "gyarah", "barah", "bataa", "chauthai",
  "samjhao", "sikhao", "kyon", "kyunki", "kaunsa", "kaun", "chhota", "bada",
]);

// Words that exist in both English and Romanized Hindi ("me", "do", "ha", "na")
const AMBIGUOUS_HINGLISH_WORDS = new Set(["me", "do", "ha", "na"]);

const ENGLISH_STOPWORDS = new Set([
  "the", "is", "are", "was", "were", "am", "what", "how", "why", "which",
  "who", "where", "when", "explain", "tell", "me", "about", "please",
  "understand", "dont", "do", "not", "want", "to", "learn", "of", "in",
  "for", "with", "that", "this", "one", "two", "three", "four", "fourth",
  "half", "quarter", "by", "upon", "over", "out", "yes", "no", "okay",
  "harder", "new", "topic", "repeat", "next", "stop", "wait", "work", "works",
]);

/**
 * Detect language mix of an utterance.
 *  - Mostly Devanagari -> 'hi'
 *  - Latin with unambiguous Hinglish words -> 'hinglish'
 *  - Latin with English stopwords & no unambiguous Hinglish words -> 'en'
 *  - Otherwise preserves fallbackLang
 */
export function detectMix(utterance: string, fallbackLang: Lang = "hinglish"): Lang {
  const devanagariMatches = utterance.match(/[\u0900-\u097F]/g) ?? [];
  const latinMatches = utterance.match(/[a-zA-Z]/g) ?? [];

  const devCount = devanagariMatches.length;
  const latCount = latinMatches.length;

  if (devCount === 0 && latCount === 0) {
    return fallbackLang;
  }

  // Mostly Devanagari (with optional English technical terms) -> hi
  if (devCount > 0 && devCount >= latCount * 0.5) {
    return "hi";
  }

  const tokens = normalize(utterance).split(/\s+/).filter(Boolean);
  let strongHinglishHits = 0;
  let weakHinglishHits = 0;
  let englishHits = 0;

  for (const t of tokens) {
    if (HINGLISH_FUNCTION_WORDS.has(t)) strongHinglishHits++;
    else if (AMBIGUOUS_HINGLISH_WORDS.has(t)) weakHinglishHits++;
    if (ENGLISH_STOPWORDS.has(t)) englishHits++;
  }

  if (strongHinglishHits > 0) {
    return "hinglish";
  }

  if (englishHits > 0 && devCount === 0) {
    return "en";
  }

  if (weakHinglishHits > 0 && fallbackLang !== "en") {
    return "hinglish";
  }

  if (devCount > 0 && latCount > 0) {
    return "hinglish";
  }

  return fallbackLang;
}
