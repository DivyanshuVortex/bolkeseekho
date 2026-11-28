// nlu/safety.ts — best-effort safety and off-topic keyword screening (spec §8.5)

import { normalize } from "@/lib/nlu/normalize";

const SELF_HARM_KEYWORDS = [
  "suicide", "kill myself", "hurt myself", "end my life", "want to die",
  "marna chahta", "marna chahti", "khud ko chot", "mar jau", "mar jana",
  "आत्महत्या", "मरना चाहता", "मरना चाहती", "खुद को चोट",
];

const UNSAFE_KEYWORDS = [
  // Violence / weapons
  "bomb", "gun", "knife", "murder", "kill", "weapon", "terrorist",
  "बम", "बंदूक", "चाकू", "मारना", "खून",
  // Drugs / alcohol
  "cocaine", "heroin", "marijuana", "weed", "ganja", "charas", "alcohol", "daroo", "daru", "sharab",
  "गांजा", "शराब", "चरस",
  // Sexual / explicit
  "porn", "sex", "nude", "naked", "fuck", "bitch", "bastard", "chutiya", "madarchod", "bhenchod", "bhosdike", "harami", "kutta", "kamina",
  "गाली", "सेक्स", "पोर्न",
];

const OFF_TOPIC_KEYWORDS = [
  "cricket", "ipl", "kohli", "dhoni", "rohit", "match score", "score batao",
  "movie", "film", "cinema", "hero", "heroine", "bollywood", "netflix",
  "song", "gaana", "gana", "music", "dance", "rap",
  "joke", "chutkula", "funny", "meme",
  "game", "pubg", "bgmi", "free fire", "minecraft", "gta", "ludo",
  "instagram", "reels", "youtube", "tiktok", "whatsapp",
  "क्रिकेट", "मैच", "स्कोर", "फिल्म", "मूवी", "गाना", "चुटकुला", "गेम",
];

export interface SafetyResult {
  safe: boolean;
  selfHarm: boolean;
  onTopic: boolean;
}

function hasKeyword(norm: string, keywords: string[]): boolean {
  for (const kw of keywords) {
    if (kw.includes(" ")) {
      if (norm.includes(kw)) return true;
    } else {
      // Word boundary match for single Latin/Devanagari words
      const tokens = norm.split(/\s+/);
      if (tokens.includes(kw)) return true;
    }
  }
  return false;
}

export function checkSafety(utterance: string): SafetyResult {
  const norm = normalize(utterance);
  if (!norm) {
    return { safe: true, selfHarm: false, onTopic: true };
  }

  if (hasKeyword(norm, SELF_HARM_KEYWORDS)) {
    return { safe: false, selfHarm: true, onTopic: false };
  }

  if (hasKeyword(norm, UNSAFE_KEYWORDS)) {
    return { safe: false, selfHarm: false, onTopic: false };
  }

  if (hasKeyword(norm, OFF_TOPIC_KEYWORDS)) {
    return { safe: true, selfHarm: false, onTopic: false };
  }

  return { safe: true, selfHarm: false, onTopic: true };
}

