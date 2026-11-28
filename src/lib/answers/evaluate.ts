// answers/evaluate.ts — check child's spoken answer against expected + wrong patterns

import { STRONG_MATCH } from "@/lib/constants";
import type { EvalResult, Expected, WrongPattern } from "@/lib/types";
import { parseNumbersAndFractions } from "@/lib/answers/numbers";
import { normalize } from "@/lib/nlu/normalize";
import { skeleton, skeletonSimilarity } from "@/lib/nlu/fuzzy";

function matchesExpected(utterance: string, expected: Expected): boolean {
  if (expected.kind === "fraction") {
    const { fractions } = parseNumbersAndFractions(utterance);
    return fractions.some((f) => {
      if (expected.acceptEquivalent) {
        return f.num * expected.den === expected.num * f.den;
      }
      return f.num === expected.num && f.den === expected.den;
    });
  }

  if (expected.kind === "number") {
    const { fractions, numbers } = parseNumbersAndFractions(utterance);
    // Do not treat "2/8" as plain number 2 when checking a number pattern
    if (fractions.length > 0 && numbers.length <= 2) {
      // Wait: if someone said "2/8", fractions=[2/8] and numbers=[2,8].
      // For expected number (e.g. wrong pattern value: 2), we only match plain numbers
      // if no fraction was parsed!
      return false;
    }
    return numbers.some((n) => n === expected.value);
  }

  // Keywords: match on romanized skeletons across 1..3 word n-grams and full utterance
  const norm = normalize(utterance);
  if (!norm) return false;
  const words = norm.split(/\s+/).filter(Boolean);
  const candidates = new Set<string>([norm]);
  for (let i = 0; i < words.length; i++) {
    for (let len = 1; len <= 3 && i + len <= words.length; len++) {
      candidates.add(words.slice(i, i + len).join(" "));
    }
  }

  for (const kw of expected.anyOf) {
    const kwSkel = skeleton(kw).replace(/\s+/g, "");
    if (!kwSkel) continue;

    for (const cand of candidates) {
      const candSkel = skeleton(cand).replace(/\s+/g, "");
      if (!candSkel) continue;
      if (candSkel === kwSkel || skeletonSimilarity(cand, kw) >= STRONG_MATCH) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Evaluate a child's utterance against the question's expected answer first,
 * then each known misconception pattern in order.
 */
export function evaluate(
  utterance: string,
  expected: Expected,
  wrong: WrongPattern[]
): EvalResult {
  if (!utterance.trim()) {
    return { verdict: "unknown" };
  }

  if (matchesExpected(utterance, expected)) {
    return { verdict: "correct" };
  }

  for (const pattern of wrong) {
    if (matchesExpected(utterance, pattern.match)) {
      return { verdict: "wrong", misconception: pattern.misconception };
    }
  }

  return { verdict: "unknown" };
}

