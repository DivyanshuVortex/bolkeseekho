// answers/crossQuestions.ts — minimal showcase offline follow-up Q&A (only 2 showcase topics)
// Every other topic is answered dynamically by /api/ask with custom 2D/3D visuals.

import type { Line, VisualSpec } from "@/lib/types";
import { normalize } from "@/lib/nlu/normalize";

export interface CrossAnswer {
  answer: Line;
  visual?: VisualSpec;
  matched: boolean;
}

interface QaRule {
  topicId: string;
  patterns: RegExp[];
  answer: Line;
  visual?: VisualSpec;
}

const QA_RULES: QaRule[] = [
  // --- SOLAR SYSTEM SHOWCASE ---
  {
    topicId: "solar-system",
    patterns: [
      /\b(big|bigger|biggest|largest|huge|bada|sabse bada|zyada bada)\b/i,
      /बड़ा|विशाल/,
    ],
    answer: {
      hi: "Jupiter यानी बृहस्पति हमारे सौरमंडल का सबसे बड़ा ग्रह है। यह इतना बड़ा है कि इसमें 1,300 से ज़्यादा धरती समा सकती हैं!",
      roman: "Jupiter yaani Brihaspati hamare solar system ka sabse bada planet hai. Yeh itna bada hai ki ismein 1,300 se zyada Earth sama sakti hain!",
      en: "Jupiter is the biggest planet in our solar system. It is so huge that over 1,300 Earths could fit inside it!",
    },
    visual: {
      type: "scene3d",
      theme: "space",
      title: "Planet Size Comparison",
      objects: [
        { id: "mercury", shape: "sphere", position: [-3.2, 0, 0], radius: 0.22, color: "#cbd5e1", label: "Mercury" },
        { id: "earth", shape: "sphere", position: [-1.7, 0, 0], radius: 0.42, color: "#38bdf8", texture: "earth", label: "Earth", spin: 0.6 },
        { id: "saturn", shape: "sphere", position: [0.35, 0, 0], radius: 1.05, color: "#fde047", texture: "banded", ringColor: "#fef3c7", label: "Saturn" },
        { id: "jupiter", shape: "sphere", position: [2.75, 0, 0], radius: 1.45, color: "#fb923c", texture: "banded", label: "Jupiter (Biggest)", bob: true },
      ],
    },
  },
  {
    topicId: "solar-system",
    patterns: [
      /\b(small|smaller|smallest|tiny|chhota|chota|sabse chhota|sabse chota)\b/i,
      /छोटा/,
    ],
    answer: {
      hi: "Mercury यानी बुध सबसे छोटा ग्रह है, और यह सूरज के सबसे पास भी है। यह हमारे चाँद से बस थोड़ा-सा बड़ा है!",
      roman: "Mercury yaani Budh sabse chhota planet hai, aur yeh Suraj ke sabse paas bhi hai. Yeh hamare Moon se bas thoda hi bada hai!",
      en: "Mercury is the smallest planet, and also the closest to the Sun. It is only a little bigger than our Moon!",
    },
    visual: {
      type: "scene3d",
      theme: "space",
      title: "Mercury vs Earth",
      objects: [
        { id: "mercury", shape: "sphere", position: [-1.6, 0, 0], radius: 0.26, color: "#cbd5e1", label: "Mercury (Smallest)", bob: true },
        { id: "earth", shape: "sphere", position: [1.4, 0, 0], radius: 0.68, color: "#38bdf8", texture: "earth", label: "Earth", spin: 0.6 },
      ],
    },
  },

  // --- FRACTIONS SHOWCASE ---
  {
    topicId: "fractions",
    patterns: [
      /\b(big|bigger|small|smaller|greater|less|bada|chhota|compare|1\/2|1\/4)\b/i,
      /बड़ा|छोटा/,
    ],
    answer: {
      hi: "एक ही पिज़्ज़ा को जितने ज़्यादा टुकड़ों में काटोगे, हर टुकड़ा उतना छोटा होगा! इसलिए 1/2 बड़ा है और 1/4 उससे छोटा।",
      roman: "Ek hi pizza ko jitne zyada tukdon mein kaatoge, har tukda utna chhota hoga! Isliye 1/2 bada hai aur 1/4 usse chhota.",
      en: "The more slices you cut one pizza into, the smaller each slice gets! That is why 1/2 is bigger than 1/4.",
    },
    visual: {
      type: "diagram2d",
      theme: "warm",
      title: "1/2 is Bigger Than 1/4",
      elements: [
        { kind: "wedge", cx: 300, cy: 280, r: 120, startDeg: 0, endDeg: 180, fill: "#f59e0b", stroke: "#fef3c7", strokeWidth: 3, label: "1/2" },
        { kind: "wedge", cx: 300, cy: 280, r: 120, startDeg: 180, endDeg: 360, fill: "#1e293b", stroke: "#475569", strokeWidth: 2 },
        { kind: "wedge", cx: 660, cy: 280, r: 120, startDeg: 0, endDeg: 90, fill: "#38bdf8", stroke: "#e0f2fe", strokeWidth: 3, label: "1/4" },
        { kind: "wedge", cx: 660, cy: 280, r: 120, startDeg: 90, endDeg: 360, fill: "#1e293b", stroke: "#475569", strokeWidth: 2 },
      ],
    },
  },
];

export function answerCrossQuestionOffline(
  topicId: string | undefined,
  question: string
): CrossAnswer {
  const norm = normalize(question);

  for (const rule of QA_RULES) {
    if (topicId && rule.topicId !== topicId) continue;
    if (rule.patterns.some((re) => re.test(question) || re.test(norm))) {
      return { answer: rule.answer, visual: rule.visual, matched: true };
    }
  }

  return {
    matched: false,
    answer: {
      hi: "बहुत अच्छा सवाल! इस टॉपिक के गहरे सवालों के लिए ऊपर AI key सेट करो, फिर मैं किसी भी टॉपिक का जवाब 2D और 3D मॉडल के साथ दूँगा।",
      roman: "Bahut achha sawal! Har topic ke deep sawalon ke liye AI key enable rakho, toh main kisi bhi topic ka jawab 2D aur 3D diagram ke saath dunga.",
      en: "Great question! With AI mode active, I can answer deep questions and draw custom 2D and 3D diagrams for any topic.",
    },
  };
}
