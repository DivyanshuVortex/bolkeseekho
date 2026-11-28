// nlu/romanize.ts — rough Devanagari → Roman transliteration
// Latin text passes through unchanged.

const VOWELS: Record<string, string> = {
  अ: "a",
  आ: "aa",
  इ: "i",
  ई: "ee",
  उ: "u",
  ऊ: "oo",
  ऋ: "ri",
  ए: "e",
  ऐ: "ai",
  ओ: "o",
  औ: "au",
  ऑ: "o",
  ऍ: "e",
};

const MATRAS: Record<string, string> = {
  "\u093E": "a",  // ा
  "\u093F": "i",  // ि
  "\u0940": "ee", // ी
  "\u0941": "u",  // ु
  "\u0942": "oo", // ू
  "\u0943": "ri", // ृ
  "\u0947": "e",  // े
  "\u0948": "ai", // ै
  "\u094B": "o",  // ो
  "\u094C": "au", // ौ
  "\u0949": "o",  // ॉ
  "\u0945": "e",  // ॅ
};

const CONSONANTS: Record<string, string> = {
  क: "k",
  ख: "kh",
  ग: "g",
  घ: "gh",
  ङ: "n",
  च: "ch",
  छ: "chh",
  ज: "j",
  झ: "jh",
  ञ: "n",
  ट: "t",
  ठ: "th",
  ड: "d",
  ढ: "dh",
  ण: "n",
  त: "t",
  थ: "th",
  द: "d",
  ध: "dh",
  न: "n",
  प: "p",
  फ: "ph",
  ब: "b",
  भ: "bh",
  म: "m",
  य: "y",
  र: "r",
  ल: "l",
  व: "v",
  श: "sh",
  ष: "sh",
  स: "s",
  ह: "h",
  ळ: "l",
  // Precomposed nukta forms
  क़: "q",
  ख़: "kh",
  ग़: "gh",
  ज़: "z",
  ड़: "r",
  ढ़: "rh",
  फ़: "f",
  य़: "y",
};

const NUKTA_MAP: Record<string, string> = {
  क: "q",
  ख: "kh",
  ग: "gh",
  ज: "z",
  ड: "r",
  ढ: "rh",
  फ: "f",
};

const VIRAMA = "\u094D"; // ्
const NUKTA = "\u093C"; // ़
const ANUSVARA = "\u0902"; // ं
const CHANDRABINDU = "\u0901"; // ँ
const VISARGA = "\u0903"; // ः

/**
 * Transliterates Devanagari runs to rough Roman script.
 * Latin characters, spaces, and digits pass through unchanged.
 */
export function romanize(input: string): string {
  const chars = Array.from(input);
  const out: string[] = [];

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]!;

    if (VOWELS[ch]) {
      out.push(VOWELS[ch]!);
      continue;
    }

    if (CONSONANTS[ch]) {
      let base = CONSONANTS[ch]!;
      let nextIdx = i + 1;

      // Handle decomposed nukta (consonant + ़)
      if (chars[nextIdx] === NUKTA) {
        base = NUKTA_MAP[ch] ?? base;
        nextIdx++;
        i++;
      }

      const following = chars[nextIdx];
      if (following === VIRAMA) {
        // Virama removes inherent 'a'
        out.push(base);
        i++;
      } else if (following && MATRAS[following]) {
        // Matra replaces inherent 'a'
        out.push(base + MATRAS[following]!);
        i++;
      } else {
        out.push(base + "a");
      }
      continue;
    }

    if (ch === ANUSVARA || ch === CHANDRABINDU) {
      out.push("n");
      continue;
    }

    if (ch === VISARGA) {
      out.push("h");
      continue;
    }

    if (MATRAS[ch]) {
      out.push(MATRAS[ch]!);
      continue;
    }

    if (ch === VIRAMA || ch === NUKTA) {
      continue;
    }

    out.push(ch);
  }

  return out.join("");
}

