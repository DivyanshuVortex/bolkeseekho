// answers/crossQuestions.ts — offline showcase Q&A knowledge base (Solar System & Fractions)
// All other topics and live deep-dives are answered dynamically via /api/ask.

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
  {
    topicId: "solar-system",
    patterns: [/\b(hot|hottest|venus|garam)\b/i, /गर्म|शुक्र/],
    answer: {
      hi: "Venus (शुक्र) 465°C तापमान के साथ सबसे गर्म ग्रह है क्योंकि इसके CO₂ बादल सूरज की गर्मी को बाहर निकलने नहीं देते!",
      roman: "Venus 465°C ke saath sabse garam planet hai kyunki uske ghane CO2 clouds green-house effect se heat ko andar lock kar lete hain!",
      en: "Venus is the hottest planet at 465 °C because its ultra-thick carbon dioxide clouds trap heat like a heavy greenhouse blanket!",
    },
  },
  {
    topicId: "solar-system",
    patterns: [/\b(ring|rings|saturn|shani|chhalla)\b/i, /शनि|छल्ले/],
    answer: {
      hi: "Saturn के छल्ले पानी की बर्फ़ और चट्टानों के अरबों छोटे-बड़े टुकड़ों से बने हैं जो इसके चारों ओर घूमते हैं!",
      roman: "Saturn ke rings water ice aur rocky dust ke karodon chhote-bade tukdon se bane hain jo bahut tezi se orbit karte hain!",
      en: "Saturn's bright rings are made of billions of chunks of pure water ice and dust orbiting at high speed!",
    },
  },
  {
    topicId: "solar-system",
    patterns: [/\b(season|seasons|tilt|year|neptune|moon|shine|life|oxygen)\b/i, /मौसम|चाँद|जीवन/],
    answer: {
      hi: "पृथ्वी का 23.5° झुकाव और 365 दिन की परिक्रमा मौसम बदलती है, जबकि चाँद सूरज की रोशनी को reflect करके चमकता है।",
      roman: "Earth ki 23.5° tilted orbit seasons banati hai, aur Moon Suraj ki light ko reflect karke raat mein chamakta hai.",
      en: "Earth's 23.5-degree tilted orbit creates seasons over 365 days, while our Moon shines purely by reflecting sunlight!",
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
  {
    topicId: "fractions",
    patterns: [/\b(zero|0|shunya|denominator)\b/i, /शून्य|जीरो/],
    answer: {
      hi: "Denominator कभी 0 नहीं हो सकता, क्योंकि तुम किसी पिज़्ज़ा को 0 बराबर टुकड़ों में नहीं बाँट सकते!",
      roman: "Denominator kabhi 0 nahi ho sakta, kyunki kisi whole cheez ko 0 barabar tukdon mein divide karna impossible hai!",
      en: "The denominator can never be 0 because you cannot split one whole pizza into zero equal pieces!",
    },
  },
  {
    topicId: "fractions",
    patterns: [/\b(equivalent|4\/4|2\/8|equal|barabar|whole)\b/i, /बराबर/],
    answer: {
      hi: "1/4 और 2/8 बराबर (equivalent) हैं, और जब numerator व denominator एक जैसे हों (जैसे 4/4) तो वह पूरा 1 whole बन जाता है!",
      roman: "1/4 aur 2/8 equivalent fractions hain kyunki dono same hissa dikhate hain, aur 4/4 milkar poora 1 whole ban jaata hai!",
      en: "1/4 and 2/8 are equivalent fractions showing the exact same portion, and when top equals bottom (like 4/4), you have 1 complete whole!",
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
      hi: "बहुत अच्छा सवाल! इस बिंदु पर और गहरे जवाब व कस्टम 2D/3D मॉडल के लिए AI मोड सक्रिय रखें।",
      roman: "Bahut achha sawal! Har fact par deep explanation aur custom 2D/3D visuals ke liye AI key enable rakho.",
      en: "Great question! Enable AI mode to explore deep explanations and custom 2D/3D visuals for any follow-up question.",
    },
  };
}
