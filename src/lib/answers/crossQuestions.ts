// answers/crossQuestions.ts — rich offline follow-up Q&A knowledge base for all 5 topics
// Used when no AI key is set or as an instant fallback.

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
  // --- SOLAR SYSTEM ---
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
      title: "Planet Size Comparison",
      objects: [
        { id: "mercury", shape: "sphere", position: [-3.2, 0, 0], radius: 0.22, color: "#cbd5e1", label: "Mercury" },
        { id: "earth", shape: "sphere", position: [-1.8, 0, 0], radius: 0.42, color: "#38bdf8", texture: "earth", label: "Earth", spin: 0.6 },
        { id: "saturn", shape: "sphere", position: [0.3, 0, 0], radius: 1.05, color: "#fde047", texture: "banded", ringColor: "#fef3c7", label: "Saturn" },
        { id: "jupiter", shape: "sphere", position: [2.7, 0, 0], radius: 1.45, color: "#fb923c", texture: "banded", label: "Jupiter (Biggest)", bob: true },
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
      title: "Smallest vs Earth",
      objects: [
        { id: "mercury", shape: "sphere", position: [-1.6, 0, 0], radius: 0.26, color: "#cbd5e1", label: "Mercury (Smallest)", bob: true },
        { id: "earth", shape: "sphere", position: [1.4, 0, 0], radius: 0.68, color: "#38bdf8", texture: "earth", label: "Earth", spin: 0.6 },
      ],
    },
  },
  {
    topicId: "solar-system",
    patterns: [
      /\b(hot|hottest|warm|garam|sabse garam|temperature)\b/i,
      /गर्म|तापमान/,
    ],
    answer: {
      hi: "Venus यानी शुक्र सबसे गर्म ग्रह है — Mercury से भी ज़्यादा गर्म! इसके घने बादल सूरज की गर्मी को बाहर जाने नहीं देते।",
      roman: "Venus yaani Shukra sabse garam planet hai — Mercury se bhi zyada! Iske ghane baadal Suraj ki garmi ko andar rok lete hain.",
      en: "Venus is the hottest planet — even hotter than Mercury! Its thick clouds trap heat like a blanket.",
    },
    visual: { type: "orbit", focus: "all", labels: true },
  },
  {
    topicId: "solar-system",
    patterns: [
      /\b(far|farthest|cold|coldest|door|sabse door|thanda)\b/i,
      /दूर|ठंडा/,
    ],
    answer: {
      hi: "Neptune सूरज से सबसे दूर 8वाँ ग्रह है। यह बर्फीला, नीला और बहुत ठंडा है!",
      roman: "Neptune Suraj se sabse door 8th planet hai. Yeh barfeela, neela aur bahut thanda hai!",
      en: "Neptune is the 8th and farthest planet from the Sun. It is icy blue, freezing cold, and super windy!",
    },
    visual: { type: "orbit", focus: "all", labels: true },
  },
  {
    topicId: "solar-system",
    patterns: [
      /\b(ring|rings|saturn|shani|chhalla|chhalle)\b/i,
      /शनि|छल्ले/,
    ],
    answer: {
      hi: "Saturn यानी शनि के चारों ओर खूबसूरत छल्ले (rings) हैं। ये असल में बर्फ़ और चट्टानों के करोड़ों छोटे टुकड़ों से बने हैं!",
      roman: "Saturn yaani Shani ke charon or khoobsurat rings hain. Yeh asal mein barf aur chattanon ke karodon chhote tukdon se bane hain!",
      en: "Saturn is famous for its bright rings. They are made of billions of pieces of ice and rock orbiting the planet!",
    },
    visual: { type: "orbit", focus: "all", labels: true },
  },
  {
    topicId: "solar-system",
    patterns: [
      /\b(red|mars|mangal|laal)\b/i,
      /मंगल|लाल/,
    ],
    answer: {
      hi: "Mars यानी मंगल को लाल ग्रह कहते हैं क्योंकि इसकी मिट्टी में लोहे का जंग (iron oxide) बहुत ज़्यादा है।",
      roman: "Mars yaani Mangal ko Red Planet kehte hain kyunki iski mitti mein iron oxide (jang) bahut zyada hai.",
      en: "Mars is called the Red Planet because its dusty surface is full of rusty iron oxide.",
    },
    visual: { type: "orbit", focus: "all", labels: true },
  },
  {
    topicId: "solar-system",
    patterns: [
      /\b(sun|suraj|star|taara|tara)\b/i,
      /सूरज|सूर्य|तारा/,
    ],
    answer: {
      hi: "सूरज एक तारा है, ग्रह नहीं! यह धरती से करीब 109 गुना चौड़ा है और इसकी रोशनी धरती तक आने में 8 मिनट लेती है।",
      roman: "Suraj ek star hai, planet nahi! Yeh Earth se lagbhag 109 guna chauda hai aur iski roshni Earth tak aane mein 8 minute leti hai.",
      en: "The Sun is a star, not a planet! It is about 109 times wider than Earth, and its light takes 8 minutes to reach us.",
    },
    visual: { type: "orbit", focus: "sun", labels: true },
  },
  {
    topicId: "solar-system",
    patterns: [
      /\b(pluto|nine|9|kitne|how many|order|size|compare)\b/i,
      /प्लूटो|कितने/,
    ],
    answer: {
      hi: "सौरमंडल में 8 मुख्य ग्रह हैं। छोटे से बड़े क्रम में: Mercury, Mars, Venus, Earth, Neptune, Uranus, Saturn और सबसे बड़ा Jupiter!",
      roman: "Solar system mein 8 main planets hain. Chhote se bade order mein: Mercury, Mars, Venus, Earth, Neptune, Uranus, Saturn aur sabse bada Jupiter!",
      en: "There are 8 main planets. From smallest to biggest: Mercury, Mars, Venus, Earth, Neptune, Uranus, Saturn, and Jupiter!",
    },
    visual: { type: "orbit", focus: "all", labels: true },
  },

  // --- FRACTIONS ---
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
    visual: { type: "pizza", slices: 4, lit: [0, 1], label: "2/4" },
  },
  {
    topicId: "fractions",
    patterns: [
      /\b(zero|0|shunya)\b/i,
      /शून्य|जीरो/,
    ],
    answer: {
      hi: "Denominator कभी 0 नहीं हो सकता, क्योंकि तुम किसी पिज़्ज़ा को 0 बराबर टुकड़ों में नहीं बाँट सकते!",
      roman: "Denominator kabhi 0 nahi ho sakta, kyunki tum kisi pizza ko 0 barabar tukdon mein nahi baant sakte!",
      en: "The denominator can never be 0, because you cannot split a whole pizza into zero equal pieces!",
    },
  },
  {
    topicId: "fractions",
    patterns: [
      /\b(equivalent|same|equal|barabar|numerator|denominator)\b/i,
      /बराबर/,
    ],
    answer: {
      hi: "1/2, 2/4 और 4/8 बराबर हैं — इन सबको equivalent fractions कहते हैं क्योंकि पिज़्ज़ा का उतना ही हिस्सा मिलता है!",
      roman: "1/2, 2/4 aur 4/8 barabar hain — inhein equivalent fractions kehte hain kyunki pizza ka utna hi hissa milta hai!",
      en: "1/2, 2/4, and 4/8 are equivalent fractions because they all give you the exact same amount of pizza!",
    },
    visual: { type: "bar", parts: 8, lit: [0, 1, 2, 3], label: "4/8" },
  },

  // --- LIGHT ---
  {
    topicId: "light",
    patterns: [
      /\b(fast|speed|tez|kitni|shadow|big|small|badi|chhoti)\b/i,
      /तेज़|स्पीड|बड़ी|छोटी/,
    ],
    answer: {
      hi: "Light 1 सेकंड में 3 लाख किलोमीटर चलती है! और जब हाथ टॉर्च के पास होता है, तो दीवार पर परछाई बड़ी बनती है।",
      roman: "Light 1 second mein 3 lakh km chalti hai! Aur jab haath torch ke paas hota hai, toh deewar par parchhai badi banti hai.",
      en: "Light travels 300,000 km per second! Also, moving your hand closer to the torch makes the shadow bigger.",
    },
    visual: { type: "lightray", scene: "shadow" },
  },
  {
    topicId: "light",
    patterns: [
      /\b(mirror|aaina|darpan|reflection|spoon|shiny)\b/i,
      /आईना|दर्पण/,
    ],
    answer: {
      hi: "चिकनी और चमकदार सतह जैसे आईना या नई चम्मच light को एक दिशा में वापस लौटाती है — इसी से चेहरा दिखता है!",
      roman: "Chikni aur chamakdaar satah jaise mirror ya nayi chammach light ko ek disha mein wapas lautati hai — isi se chehra dikhta hai!",
      en: "Smooth shiny surfaces like a mirror bounce light cleanly in one direction, letting us see our reflection!",
    },
    visual: { type: "lightray", scene: "mirror" },
  },

  // --- PHOTOSYNTHESIS ---
  {
    topicId: "photosynthesis",
    patterns: [
      /\b(green|hara|chlorophyll|night|raat)\b/i,
      /हरा|क्लोरोफिल|रात/,
    ],
    answer: {
      hi: "पत्ते हरे इसलिए होते हैं क्योंकि उनमें chlorophyll होता है। रात में धूप नहीं होती, इसलिए पौधे खाना बनाना रोककर हमारी तरह साँस लेते हैं।",
      roman: "Patte hare isliye hote hain kyunki unmein chlorophyll hota hai. Raat mein dhoop nahi hoti, toh paudhe khana banana rok dete hain.",
      en: "Leaves are green because of chlorophyll, which catches sunlight. At night without sun, plants pause making food.",
    },
    visual: { type: "leaf", show: ["sun", "co2", "o2"] },
  },

  // --- WATER CYCLE ---
  {
    topicId: "water-cycle",
    patterns: [
      /\b(salt|salty|namkeen|snow|ice|barf|finish|khatam)\b/i,
      /नमक|बर्फ|खत्म/,
    ],
    answer: {
      hi: "समुद्र का पानी खारा है पर भाप सिर्फ़ साफ़ पानी की बनती है — नमक नीचे ही रह जाता है! इसलिए बारिश का पानी मीठा होता है।",
      roman: "Samudra ka paani khara hai par bhaap sirf saaf paani ki banti hai — namak neeche reh jaata hai! Isliye baarish ka paani meetha hota hai.",
      en: "Sea water is salty, but only pure water evaporates into vapour — the salt stays behind, so rain is fresh water!",
    },
    visual: { type: "watercycle", stage: "all" },
  },
];

/**
 * Answer a child's follow-up / cross-question locally using the built-in KB.
 */
export function answerCrossQuestionOffline(
  topicId: string | undefined,
  question: string
): CrossAnswer {
  const norm = normalize(question);

  // Check rules for the active topic first, then all topics
  const ordered = topicId
    ? [
        ...QA_RULES.filter((r) => r.topicId === topicId),
        ...QA_RULES.filter((r) => r.topicId !== topicId),
      ]
    : QA_RULES;

  for (const rule of ordered) {
    if (rule.patterns.some((re) => re.test(question) || re.test(norm))) {
      return { answer: rule.answer, visual: rule.visual, matched: true };
    }
  }

  return {
    matched: false,
    answer: {
      hi: "बहुत अच्छा सवाल है! अभी AI key नहीं लगी है, इसलिए मैं यह खुला सवाल नहीं खोज पा रहा हूँ। तुम lesson आगे बढ़ा सकते हो या ऊपर से दूसरा topic पूछ सकते हो!",
      roman: "Bahut achha sawal hai! Abhi AI key set nahi hai, isliye main is open sawal ka jawab nahi dhoondh pa raha. Tum lesson aage badha sakte ho ya upar se topic pooch sakte ho!",
      en: "Great question! The AI key is not set yet for open-ended questions, so I can answer the built-in topics best. Tap Next to continue or ask about another topic!",
    },
  };
}

