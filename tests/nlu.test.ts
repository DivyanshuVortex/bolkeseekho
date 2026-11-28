// tests/nlu.test.ts — 40+ utterance topic table, intents, mix detection, safety

import { describe, it, expect } from "vitest";
import { normalize } from "@/lib/nlu/normalize";
import { romanize } from "@/lib/nlu/romanize";
import { skeleton } from "@/lib/nlu/fuzzy";
import {
  matchTopic,
  matchTopicAcrossAlternatives,
  isStrongTopicMatch,
} from "@/lib/nlu/topics";
import {
  detectYesNo,
  detectCommand,
  isStruggling,
  extractTopicLabel,
} from "@/lib/nlu/intents";
import { detectMix } from "@/lib/nlu/detectMix";
import { checkSafety } from "@/lib/nlu/safety";

// ---------------------------------------------------------------------------
// 42-utterance topic test table (Hindi, Hinglish, English, misheard, Devanagari)
// ---------------------------------------------------------------------------

const TOPIC_TABLE: Array<[string, string]> = [
  // fractions (10)
  ["Mujhe fractions samajh nahi aa rahe", "fractions"],
  ["फ्रैक्शन समझ नहीं आता", "fractions"],
  ["Frakshan batao", "fractions"],
  ["farakshan kya hota hai", "fractions"],
  ["frekshan samjhao", "fractions"],
  ["bhinn ke sawal batao", "fractions"],
  ["भिन्न कैसे करते हैं", "fractions"],
  ["What is numerator and denominator?", "fractions"],
  ["pizza ke tukde kaise karte hain", "fractions"],
  ["ek chauthai kya hota hai", "fractions"],
  // light (8)
  ["What is reflection of light?", "light"],
  ["Parchhai kaise banti hai", "light"],
  ["रोशनी कैसे चलती है", "light"],
  ["prakash ka paravartan kya hai", "light"],
  ["प्रकाश और परछाई बताओ", "light"],
  ["Explain shadow and mirror", "light"],
  ["darpan mein photo kaise dikhti hai", "light"],
  ["roshni seedhi chalti hai kya", "light"],
  // solar-system (8)
  ["Solar system kaise kaam karta hai?", "solar-system"],
  ["सौरमंडल के बारे में बताओ", "solar-system"],
  ["saur mandal mein kitne grah hain", "solar-system"],
  ["Tell me about planets", "solar-system"],
  ["prithvi suraj ke charon taraf kyon ghoomti hai", "solar-system"],
  ["earth aur sun ke baare mein batao", "solar-system"],
  ["suraj chand tare kaise chalte hain", "solar-system"],
  ["सोलर सिस्टम समझाओ", "solar-system"],
  // photosynthesis (8)
  ["Photosynthesis ka process explain karo", "photosynthesis"],
  ["प्रकाश संश्लेषण क्या होता है", "photosynthesis"],
  ["fotosintesis batao", "photosynthesis"],
  ["prakash sanshleshan samjhao", "photosynthesis"],
  ["paudhe khana kaise banate hain", "photosynthesis"],
  ["How do plants make food?", "photosynthesis"],
  ["patte khana kaise banate hain", "photosynthesis"],
  ["पत्ते पौधों के लिए खाना कैसे बनाते हैं", "photosynthesis"],
  // water-cycle (8)
  ["Baarish kaise hoti hai?", "water-cycle"],
  ["जल चक्र क्या है", "water-cycle"],
  ["water cycle explain please", "water-cycle"],
  ["jal chakra samjhao", "water-cycle"],
  ["pani ka chakkar kaise chalta hai", "water-cycle"],
  ["What is evaporation?", "water-cycle"],
  ["baadal kaise bante hain", "water-cycle"],
  ["बारिश कैसे होती है बताओ", "water-cycle"],
];

describe("NLU normalization, romanize & skeleton", () => {
  it("normalizes Devanagari digits and strips danda", () => {
    expect(normalize("२/८ क्या है।")).toBe("2 8 क्या है");
  });

  it("maps fractions variants to near-identical skeletons", () => {
    expect(skeleton("fractions")).toBe("frkshn");
    expect(skeleton("frakshan")).toBe("frkshn");
    expect(skeleton("farakshan")).toBe("frkshn");
    expect(skeleton("फ्रैक्शन")).toBe("frkshn");
  });

  it("romanizes Devanagari words cleanly", () => {
    expect(romanize("भिन्न")).toContain("bh");
    expect(romanize("रोशनी")).toContain("r");
  });
});

describe("NLU 42-utterance topic matching table (>= 95% pass)", () => {
  it("matches at least 95% of utterances to the right topic", () => {
    let passed = 0;
    const failures: string[] = [];

    for (const [utterance, expectedTopic] of TOPIC_TABLE) {
      const m = matchTopic(utterance);
      if (isStrongTopicMatch(m) && m.topicId === expectedTopic) {
        passed++;
      } else {
        failures.push(
          `"${utterance}" -> got ${m ? `${m.topicId} (${m.score.toFixed(2)})` : "null"}, expected ${expectedTopic}`
        );
      }
    }

    const rate = passed / TOPIC_TABLE.length;
    expect(failures).toEqual([]);
    expect(rate).toBeGreaterThanOrEqual(0.95);
  });

  it("picks the best match across 3 recognition alternatives", () => {
    const res = matchTopicAcrossAlternatives([
      { transcript: "mujhe reaction samajh nahi", confidence: 0.4 },
      { transcript: "mujhe fraction samajh nahi", confidence: 0.3 },
      { transcript: "mujhe fiction samajh nahi", confidence: 0.2 },
    ]);
    expect(res.match?.topicId).toBe("fractions");
    expect(isStrongTopicMatch(res.match)).toBe(true);
  });
});

describe("NLU intents & commands", () => {
  it("detects yes and no", () => {
    expect(detectYesNo("haan")).toBe("yes");
    expect(detectYesNo("जी हाँ बिल्कुल")).toBe("yes");
    expect(detectYesNo("yes please")).toBe("yes");
    expect(detectYesNo("nahi")).toBe("no");
    expect(detectYesNo("नहीं")).toBe("no");
    expect(detectYesNo("nahi mujhe light padhni hai")).toBe("no");
  });

  it("last yes/no wins when both appear", () => {
    expect(detectYesNo("haan nahi")).toBe("no");
    expect(detectYesNo("nahi haan sahi hai")).toBe("yes");
  });

  it("detects playback commands", () => {
    expect(detectCommand("ruko")).toBe("stop");
    expect(detectCommand("रुको एक मिनट")).toBe("stop");
    expect(detectCommand("phir se bolo")).toBe("repeat");
    expect(detectCommand("aage badho")).toBe("next");
    expect(detectCommand("dheere bolo")).toBe("slower");
  });

  it("distinguishes struggling vs curious", () => {
    expect(isStruggling("Mujhe fractions samajh nahi aa rahe")).toBe(true);
    expect(isStruggling("फ्रैक्शन समझ नहीं आता")).toBe(true);
    expect(isStruggling("Solar system kaise kaam karta hai?")).toBe(false);
  });

  it("extracts topic label after stripping fillers", () => {
    expect(extractTopicLabel("Mujhe gravity ke baare mein batao")).toBe("gravity");
  });
});

describe("NLU language-mix detection", () => {
  it("detects Devanagari as hi", () => {
    expect(detectMix("फ्रैक्शन समझ नहीं आता")).toBe("hi");
  });

  it("detects mixed Hinglish", () => {
    expect(detectMix("Mujhe fractions samajh nahi aa rahe")).toBe("hinglish");
    expect(detectMix("Baarish kaise hoti hai")).toBe("hinglish");
  });

  it("detects English", () => {
    expect(detectMix("What is reflection of light?")).toBe("en");
  });
});

describe("NLU safety & off-topic", () => {
  it("flags off-topic queries without marking unsafe", () => {
    expect(checkSafety("cricket ka score batao")).toEqual({
      safe: true,
      selfHarm: false,
      onTopic: false,
    });
    expect(checkSafety("koi gana sunao")).toEqual({
      safe: true,
      selfHarm: false,
      onTopic: false,
    });
  });

  it("flags self-harm separately", () => {
    expect(checkSafety("I want to hurt myself")).toEqual({
      safe: false,
      selfHarm: true,
      onTopic: false,
    });
  });

  it("flags unsafe content", () => {
    expect(checkSafety("how to make a bomb")).toEqual({
      safe: false,
      selfHarm: false,
      onTopic: false,
    });
  });

  it("allows school questions", () => {
    expect(checkSafety("Mujhe fractions samajh nahi aa rahe")).toEqual({
      safe: true,
      selfHarm: false,
      onTopic: true,
    });
  });
});

