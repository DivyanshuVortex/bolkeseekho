// nlu/topics.ts — topic alias matching across recognition alternatives (spec §8.2)

import { STRONG_MATCH } from "@/lib/constants";
import { TOPICS } from "@/lib/lessons";
import { normalize } from "@/lib/nlu/normalize";
import { skeleton, skeletonSimilarity } from "@/lib/nlu/fuzzy";

const FILLER_WORDS = new Set([
  "mujhe", "mujhko", "mera", "meri", "mere", "hum", "hume", "tum",
  "kaise", "kya", "kyon", "kyunki", "batao", "bataiye", "samjhao", "sikhao",
  "explain", "teach", "tell", "about", "what", "is", "are", "how", "why",
  "does", "do", "not", "dont", "please", "karo", "karna", "karta", "karti",
  "karte", "hota", "hoti", "hote", "ka", "ke", "ki", "ko", "mein", "me",
  "se", "par", "hai", "hain", "ho", "raha", "rahe", "rahi", "aata", "aate",
  "aati", "samajh", "nahi", "nahin", "padhna", "padhni", "padhao", "seekhna",
  "seekhni", "baare", "bare", "process", "chapter", "lesson", "topic",
  "dikkat", "mushkil", "confuse", "confused", "doubt", "difficult", "hard",
  "understand", "want", "learn", "know", "the", "a", "an", "in", "of", "to",
  "मुझे", "क्या", "कैसे", "बताओ", "समझाओ", "सिखाओ", "करो", "करता", "करती",
  "होती", "होता", "का", "के", "की", "को", "में", "से", "पर", "है", "हैं",
  "रहा", "रहे", "रही", "आता", "आते", "आती", "समझ", "नहीं", "पढ़ना", "पढ़नी",
  "सीखना", "बारे", "दिक्कत", "मुश्किल", "आ",
]);

/** Remove filler words for cleaner n-gram extraction. */
export function stripFillers(utterance: string): string[] {
  const norm = normalize(utterance);
  if (!norm) return [];
  const tokens = norm.split(/\s+/).filter(Boolean);
  const filtered = tokens.filter((t) => !FILLER_WORDS.has(t));
  return filtered.length > 0 ? filtered : tokens;
}

export interface TopicMatch {
  topicId: string;
  score: number;
  matchedAlias: string;
}

// Precompute alias skeletons once at module load
const TOPIC_SKELETONS = TOPICS.map((t) => ({
  topicId: t.id,
  aliases: t.aliases.map((alias) => ({
    raw: alias,
    skel: skeleton(alias).replace(/\s+/g, ""),
  })),
}));

/**
 * Score a single utterance against all topic aliases using 1-to-3 word n-grams.
 */
export function matchTopic(utterance: string): TopicMatch | null {
  const words = stripFillers(utterance);
  if (words.length === 0) return null;

  // Also include raw tokens in case a topic alias contains a word that was stripped
  const rawWords = normalize(utterance).split(/\s+/).filter(Boolean);
  const candidatePhrases = new Set<string>();

  for (const list of [words, rawWords]) {
    for (let i = 0; i < list.length; i++) {
      for (let len = 1; len <= 3 && i + len <= list.length; len++) {
        candidatePhrases.add(list.slice(i, i + len).join(" "));
      }
    }
  }

  let best: TopicMatch | null = null;
  let bestWordCount = 0;
  let bestSkelLen = 0;

  for (const phrase of candidatePhrases) {
    const phraseSkel = skeleton(phrase).replace(/\s+/g, "");
    if (phraseSkel.length < 2) continue;
    const phraseWords = phrase.split(/\s+/).length;

    for (const topic of TOPIC_SKELETONS) {
      for (const alias of topic.aliases) {
        if (!alias.skel) continue;
        // Fast exact check first, then fuzzy similarity
        const score =
          phraseSkel === alias.skel
            ? 1
            : skeletonSimilarity(phrase, alias.raw);

        // Prefer higher score; on ties (within 0.02), prefer more specific multi-word / longer matches
        const isBetter =
          !best ||
          score > best.score + 0.02 ||
          (Math.abs(score - best.score) <= 0.02 &&
            (phraseWords > bestWordCount ||
              (phraseWords === bestWordCount && alias.skel.length > bestSkelLen)));

        if (isBetter) {
          best = { topicId: topic.topicId, score, matchedAlias: alias.raw };
          bestWordCount = phraseWords;
          bestSkelLen = alias.skel.length;
        }
      }
    }
  }

  return best;
}

/**
 * Score up to 3 STT recognition alternatives and return the best topic match.
 */
export function matchTopicAcrossAlternatives(
  alternatives: Array<{ transcript: string; confidence?: number }>
): { match: TopicMatch | null; bestAlternativeTranscript: string } {
  let bestMatch: TopicMatch | null = null;
  let bestTranscript = alternatives[0]?.transcript ?? "";

  for (const alt of alternatives) {
    const m = matchTopic(alt.transcript);
    if (m && (!bestMatch || m.score > bestMatch.score)) {
      bestMatch = m;
      bestTranscript = alt.transcript;
    }
  }

  return { match: bestMatch, bestAlternativeTranscript: bestTranscript };
}

export function isStrongTopicMatch(match: TopicMatch | null): match is TopicMatch {
  return match !== null && match.score >= STRONG_MATCH;
}
