// answers/numbers.ts — parse Hindi/Hinglish/English numbers and fractions (spec §8.6)

import { normalizeKeepSlash } from "@/lib/nlu/normalize";

export interface ParsedFraction {
  num: number;
  den: number;
}

export interface ParsedValues {
  fractions: ParsedFraction[];
  numbers: number[];
}

const SINGLE_WORDS: Record<string, number> = {
  // English
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
  thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  hundred: 100,
  // Hinglish
  shunya: 0, sifar: 0, ek: 1, ik: 1, do: 2, teen: 3, tin: 3,
  char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, chhah: 6, che: 6,
  saat: 7, sat: 7, aath: 8, ath: 8, nau: 9, das: 10,
  gyarah: 11, gyara: 11, barah: 12, bara: 12, terah: 13, tera: 13,
  chaudah: 14, chauda: 14, pandrah: 15, pandra: 15, solah: 16, sola: 16,
  satrah: 17, satra: 17, atharah: 18, athara: 18, unnis: 19, bees: 20,
  // Devanagari
  शून्य: 0, एक: 1, दो: 2, तीन: 3, चार: 4, पाँच: 5, पांच: 5,
  छह: 6, छः: 6, सात: 7, आठ: 8, नौ: 9, दस: 10,
  ग्यारह: 11, बारह: 12, तेरह: 13, चौदह: 14, पंद्रह: 15, पन्द्रह: 15,
  सोलह: 16, सत्रह: 17, अठारह: 18, उन्नीस: 19, बीस: 20,
};

const ORDINAL_DENOMINATORS: Record<string, number> = {
  half: 2, halves: 2,
  third: 3, thirds: 3,
  fourth: 4, fourths: 4, quarter: 4, quarters: 4,
  fifth: 5, fifths: 5,
  sixth: 6, sixths: 6,
  seventh: 7, sevenths: 7,
  eighth: 8, eighths: 8,
  ninth: 9, ninths: 9,
  tenth: 10, tenths: 10,
  twelfth: 12, twelfths: 12,
};

const WORD_FRACTIONS: Array<{ phrases: string[]; num: number; den: number }> = [
  { phrases: ["three fourth", "three fourths", "three quarters", "paun", "pauna", "पौन", "तीन चौथाई"], num: 3, den: 4 },
  { phrases: ["two thirds", "two third", "do tihai", "दो तिहाई"], num: 2, den: 3 },
  { phrases: ["ek chauthai", "chauthai", "chautha hissa", "one fourth", "a fourth", "quarter", "चौथाई", "एक चौथाई"], num: 1, den: 4 },
  { phrases: ["ek tihai", "tihai", "one third", "a third", "तिहाई", "एक तिहाई"], num: 1, den: 3 },
  { phrases: ["aadha", "adha", "half", "one half", "a half", "आधा"], num: 1, den: 2 },
  { phrases: ["two eighths", "two eighth"], num: 2, den: 8 },
  { phrases: ["three twelfths", "three twelfth"], num: 3, den: 12 },
];

/** Convert a single numeric/word token (including Devanagari digits) to a number, or null. */
export function parseNumberToken(token: string): number | null {
  const clean = normalizeKeepSlash(token);
  if (!clean) return null;
  if (/^\d+$/.test(clean)) {
    return Number(clean);
  }
  if (clean in SINGLE_WORDS) {
    return SINGLE_WORDS[clean]!;
  }
  return null;
}

/**
 * Parse candidate numbers and fractions from a spoken Hindi/Hinglish/English answer.
 */
export function parseNumbersAndFractions(utterance: string): ParsedValues {
  const rawNorm = normalizeKeepSlash(utterance);
  // Separate glued Hindi fraction words like "3बटे8" -> "3 बटे 8"
  const norm = rawNorm.replace(/(\d)(बटे|बटा|बट्टा)(\d)/g, "$1 $2 $3");
  const fractions: ParsedFraction[] = [];
  const numbers: number[] = [];

  if (!norm) return { fractions, numbers };

  // 1. Named word fractions ("aadha", "one fourth", "ek chauthai", "paun", etc.)
  for (const wf of WORD_FRACTIONS) {
    for (const p of wf.phrases) {
      if (norm.includes(p)) {
        fractions.push({ num: wf.num, den: wf.den });
        break;
      }
    }
  }

  // 2. Explicit slash fractions like "2/8"
  const slashMatches = norm.matchAll(/\b(\d+)\/(\d+)\b/g);
  for (const m of slashMatches) {
    const num = Number(m[1]);
    const den = Number(m[2]);
    if (den !== 0) {
      fractions.push({ num, den });
    }
  }

  // Tokenize without slashes for phrase pattern matching
  const tokens = norm.replace(/\//g, " ").split(/\s+/).filter(Boolean);

  // Merge compound English tens+ones (e.g. "twenty four" -> "24")
  const collapsedTokens: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const cur = tokens[i]!;
    const next = tokens[i + 1];
    const curVal = parseNumberToken(cur);
    const nextVal = next ? parseNumberToken(next) : null;
    if (
      curVal !== null &&
      curVal >= 20 &&
      curVal <= 90 &&
      curVal % 10 === 0 &&
      nextVal !== null &&
      nextVal >= 1 &&
      nextVal <= 9
    ) {
      collapsedTokens.push(String(curVal + nextVal));
      i++;
    } else {
      collapsedTokens.push(cur);
    }
  }

  // 3. "<num> (by|upon|over|out of|bata|batta|bate|बटा|बटे|बट्टा) <den>"
  const FRAC_PREPOSITIONS = new Set([
    "by", "upon", "over", "bata", "batta", "bate", "बटा", "बटे", "बट्टा",
  ]);

  for (let i = 0; i < collapsedTokens.length; i++) {
    const tok = collapsedTokens[i]!;
    const leftVal = parseNumberToken(tok);

    // "<num> out of <den>"
    if (
      leftVal !== null &&
      collapsedTokens[i + 1] === "out" &&
      collapsedTokens[i + 2] === "of" &&
      collapsedTokens[i + 3]
    ) {
      const den = parseNumberToken(collapsedTokens[i + 3]!);
      if (den && den > 0) {
        fractions.push({ num: leftVal, den });
      }
    }

    // "<num> <prep> <den>"
    if (
      leftVal !== null &&
      collapsedTokens[i + 1] &&
      FRAC_PREPOSITIONS.has(collapsedTokens[i + 1]!) &&
      collapsedTokens[i + 2]
    ) {
      const den = parseNumberToken(collapsedTokens[i + 2]!);
      if (den && den > 0) {
        fractions.push({ num: leftVal, den });
      }
    }

    // "<den> mein se <num>" / "<den> me se <num>" / "<den> में से <num>"
    if (
      leftVal !== null &&
      leftVal > 0 &&
      (collapsedTokens[i + 1] === "mein" ||
        collapsedTokens[i + 1] === "me" ||
        collapsedTokens[i + 1] === "में") &&
      (collapsedTokens[i + 2] === "se" || collapsedTokens[i + 2] === "से") &&
      collapsedTokens[i + 3]
    ) {
      const num = parseNumberToken(collapsedTokens[i + 3]!);
      if (num !== null) {
        fractions.push({ num, den: leftVal });
      }
    }

    // "<den> ka <num>" / "<den> का <num>"
    if (
      leftVal !== null &&
      leftVal > 0 &&
      (collapsedTokens[i + 1] === "ka" || collapsedTokens[i + 1] === "का") &&
      collapsedTokens[i + 2]
    ) {
      const num = parseNumberToken(collapsedTokens[i + 2]!);
      if (num !== null) {
        fractions.push({ num, den: leftVal });
      }
    }

    // "<num> <ordinal>" e.g. "two eighths"
    if (
      leftVal !== null &&
      collapsedTokens[i + 1] &&
      collapsedTokens[i + 1]! in ORDINAL_DENOMINATORS
    ) {
      const den = ORDINAL_DENOMINATORS[collapsedTokens[i + 1]!]!;
      fractions.push({ num: leftVal, den });
    }
  }

  // 4. Plain numbers
  for (const tok of collapsedTokens) {
    const val = parseNumberToken(tok);
    if (val !== null) {
      numbers.push(val);
    }
  }

  return { fractions, numbers };
}

