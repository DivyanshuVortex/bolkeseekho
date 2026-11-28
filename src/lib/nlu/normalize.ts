// nlu/normalize.ts — text normalization for Hindi, Hinglish, and English

const DEVANAGARI_DIGITS: Record<string, string> = {
  "०": "0",
  "१": "1",
  "२": "2",
  "३": "3",
  "४": "4",
  "५": "5",
  "६": "6",
  "७": "7",
  "८": "8",
  "९": "9",
};

/**
 * Normalize text:
 *  - NFC normalize
 *  - Lowercase
 *  - Devanagari digits → ASCII digits
 *  - Strip punctuation and danda (replace with spaces so words don't merge)
 *  - Collapse whitespace
 */
export function normalize(text: string): string {
  const nfc = text.normalize("NFC").toLowerCase();
  const withAsciiDigits = nfc.replace(/[०-९]/g, (d) => DEVANAGARI_DIGITS[d] ?? d);
  // Keep letters (including Devanagari combining marks \p{M}), digits, and spaces.
  // Replace punctuation and danda (। ॥) with spaces.
  const stripped = withAsciiDigits.replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ");
  return stripped.replace(/\s+/g, " ").trim();
}

/**
 * Lighter normalization that preserves `/` for fraction parsing like "2/8" or "२/८".
 */
export function normalizeKeepSlash(text: string): string {
  const nfc = text.normalize("NFC").toLowerCase();
  const withAsciiDigits = nfc.replace(/[०-९]/g, (d) => DEVANAGARI_DIGITS[d] ?? d);
  const stripped = withAsciiDigits.replace(/[^\p{L}\p{M}\p{N}\s/]/gu, " ");
  return stripped.replace(/\s*\/\s*/g, "/").replace(/\s+/g, " ").trim();
}

