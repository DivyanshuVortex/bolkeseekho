// nlu/fuzzy.ts — phonetic skeleton folding and fuzzy matching (spec §8.1)

import { normalize } from "@/lib/nlu/normalize";
import { romanize } from "@/lib/nlu/romanize";

/**
 * Convert a single word or short phrase into a phonetic consonant skeleton:
 *  1. Normalize + romanize Devanagari
 *  2. Fold digraphs: ction/tion/sion -> shn, ph -> f, c(?!h) -> k, w -> v, z -> j, q -> k
 *  3. Drop vowels (a, e, i, o, u) and y
 *  4. Collapse repeated consecutive letters
 *  5. Drop a trailing s (if length > 1)
 */
export function skeleton(text: string): string {
  const rom = romanize(normalize(text));
  if (!rom) return "";

  const tokens = rom.split(/\s+/).filter(Boolean);
  const folded = tokens.map((tok) => {
    // Keep pure numbers untouched
    if (/^\d+$/.test(tok)) return tok;

    let s = tok
      .replace(/ction/g, "kshn")
      .replace(/(?:tion|sion)/g, "shn")
      .replace(/ph/g, "f")
      // Fold c -> k except before h (so 'ch' stays 'ch' as in 'chauthai'/'chakra')
      .replace(/c(?!h)/g, "k")
      .replace(/w/g, "v")
      .replace(/z/g, "j")
      .replace(/q/g, "k");

    // Drop vowels and y
    s = s.replace(/[aeiouy]/g, "");

    // Collapse repeated consecutive letters
    s = s.replace(/(.)\1+/g, "$1");

    // Drop trailing s (plurals like fractions -> frkshn)
    if (s.length > 1 && s.endsWith("s")) {
      s = s.slice(0, -1);
    }

    return s || tok;
  });

  return folded.join(" ");
}

/** Standard Levenshtein edit distance. */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  const curr = new Array<number>(b.length + 1);

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j]! + 1,
        curr[j - 1]! + 1,
        prev[j - 1]! + cost
      );
    }
    for (let j = 0; j <= b.length; j++) {
      prev[j] = curr[j]!;
    }
  }

  return prev[b.length]!;
}

/** Normalized Levenshtein similarity in [0, 1] computed on phonetic skeletons. */
export function skeletonSimilarity(a: string, b: string): number {
  const sa = skeleton(a).replace(/\s+/g, "");
  const sb = skeleton(b).replace(/\s+/g, "");
  if (!sa && !sb) return 1;
  if (!sa || !sb) return 0;
  if (sa === sb) return 1;
  const maxLen = Math.max(sa.length, sb.length);
  const dist = levenshtein(sa, sb);
  return Math.max(0, 1 - dist / maxLen);
}
