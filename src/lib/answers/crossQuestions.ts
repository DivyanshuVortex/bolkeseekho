// answers/crossQuestions.ts — offline Q&A knowledge base (10 core Class 6-8 topics)
// All live dynamic deep-dives are answered dynamically via /api/ask.

import type { Line, VisualSpec } from "@/lib/types";
import { normalize } from "@/lib/nlu/normalize";

export interface CrossAnswer {
  answer: Line;
  visual?: VisualSpec;
  matched: boolean;
}

interface QaRule {
  topicId: string;
  topicAliases?: RegExp[];
  patterns: RegExp[];
  answer: Line;
  visual?: VisualSpec;
}

const QA_RULES: QaRule[] = [
  // --- 1. SOLAR SYSTEM SHOWCASE ---
  {
    topicId: "solar-system",
    patterns: [
      /\b(big|bigger|biggest|largest|huge|bada|sabse bada|zyada bada)\b/i,
      /बड़ा|विशाल/,
    ],
    answer: {
      hi: "Jupiter यानी बृहस्पति हमारे सौरमंडल का सबसे बड़ा ग्रह है। यह इतना बड़ा है कि इसमें 1,300 से ज़्यादा धरती समा सकती हैं!",
      roman:
        "Jupiter yaani Brihaspati hamare solar system ka sabse bada planet hai. Yeh itna bada hai ki ismein 1,300 se zyada Earth sama sakti hain!",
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
      roman:
        "Mercury yaani Budh sabse chhota planet hai, aur yeh Suraj ke sabse paas bhi hai. Yeh hamare Moon se bas thoda hi bada hai!",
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
      roman:
        "Venus 465°C ke saath sabse garam planet hai kyunki uske ghane CO2 clouds green-house effect se heat ko andar lock kar lete hain!",
      en: "Venus is the hottest planet at 465 °C because its ultra-thick carbon dioxide clouds trap heat like a heavy greenhouse blanket!",
    },
  },
  {
    topicId: "solar-system",
    patterns: [/\b(ring|rings|saturn|shani|chhalla)\b/i, /शनि|छल्ले/],
    answer: {
      hi: "Saturn के छल्ले पानी की बर्फ़ और चट्टानों के अरबों छोटे-बड़े टुकड़ों से बने हैं जो इसके चारों ओर घूमते हैं!",
      roman:
        "Saturn ke rings water ice aur rocky dust ke karodon chhote-bade tukdon se bane hain jo bahut tezi se orbit karte hain!",
      en: "Saturn's bright rings are made of billions of chunks of pure water ice and dust orbiting at high speed!",
    },
  },
  {
    topicId: "solar-system",
    patterns: [/\b(season|seasons|tilt|year|neptune|moon|shine|life|oxygen)\b/i, /मौसम|चाँद|जीवन/],
    answer: {
      hi: "पृथ्वी का 23.5° झुकाव और 365 दिन की परिक्रमा मौसम बदलती है, जबकि चाँद सूरज की रोशनी को reflect करके चमकता है।",
      roman:
        "Earth ki 23.5° tilted orbit seasons banati hai, aur Moon Suraj ki light ko reflect karke raat mein chamakta hai.",
      en: "Earth's 23.5-degree tilted orbit creates seasons over 365 days, while our Moon shines purely by reflecting sunlight!",
    },
  },

  // --- 2. FRACTIONS SHOWCASE ---
  {
    topicId: "fractions",
    patterns: [
      /\b(big|bigger|small|smaller|greater|less|bada|chhota|compare|1\/2|1\/4)\b/i,
      /बड़ा|छोटा/,
    ],
    answer: {
      hi: "एक ही पिज़्ज़ा को जितने ज़्यादा टुकड़ों में काटोगे, हर टुकड़ा उतना छोटा होगा! इसलिए 1/2 बड़ा है और 1/4 उससे छोटा।",
      roman:
        "Ek hi pizza ko jitne zyada tukdon mein kaatoge, har tukda utna chhota hoga! Isliye 1/2 bada hai aur 1/4 usse chhota.",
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
      roman:
        "Denominator kabhi 0 nahi ho sakta, kyunki kisi whole cheez ko 0 barabar tukdon mein divide karna impossible hai!",
      en: "The denominator can never be 0 because you cannot split one whole pizza into zero equal pieces!",
    },
  },
  {
    topicId: "fractions",
    patterns: [/\b(equivalent|4\/4|2\/8|equal|barabar|whole)\b/i, /बराबर/],
    answer: {
      hi: "1/4 और 2/8 बराबर (equivalent) हैं, और जब numerator व denominator एक जैसे हों (जैसे 4/4) तो वह पूरा 1 whole बन जाता है!",
      roman:
        "1/4 aur 2/8 equivalent fractions hain kyunki dono same hissa dikhate hain, aur 4/4 milkar poora 1 whole ban jaata hai!",
      en: "1/4 and 2/8 are equivalent fractions showing the exact same portion, and when top equals bottom (like 4/4), you have 1 complete whole!",
    },
  },

  // --- 3. PHOTOSYNTHESIS ---
  {
    topicId: "photosynthesis",
    topicAliases: [/photosynthesis|प्रकाश\s*संश्लेषण|plant\s*food/i],
    patterns: [/\b(chlorophyll|green|leaf|leaves|hara|patta|patte|sunlight|glucose|oxygen)\b/i, /क्लोरोफिल|पत्ता|पत्ती|धूप/],
    answer: {
      hi: "पत्तों में हरा chlorophyll सूरज की रोशनी सोखता है। फिर पौधा पानी और CO₂ मिलाकर अपने लिए glucose (खाना) बनाता है और oxygen बाहर छोड़ता है!",
      roman:
        "Patton mein hara chlorophyll sunlight ko absorb karta hai. Phir plant water aur CO2 milakar glucose (food) banata hai aur oxygen release karta hai!",
      en: "Green chlorophyll inside leaves captures sunlight energy, then combines water and carbon dioxide into glucose sugar while releasing oxygen!",
    },
    visual: {
      type: "bundle",
      diagram2d: {
        type: "diagram2d",
        theme: "lab",
        title: "Photosynthesis Energy Flow",
        subtitle: "Light energy turns water and CO2 into glucose and oxygen",
        layout: {
          kind: "flow",
          direction: "lr",
          nodes: [
            { id: "sun", label: "Sunlight", color: "#fbbf24", icon: "☀️" },
            { id: "leaf", label: "Chlorophyll", color: "#22c55e", icon: "🌿" },
            { id: "glucose", label: "Glucose", color: "#f59e0b", icon: "⚡" },
            { id: "o2", label: "O2 Released", color: "#38bdf8", icon: "💨" },
          ],
          edges: [
            { from: "sun", to: "leaf", label: "energy" },
            { from: "leaf", to: "glucose", label: "makes" },
            { from: "leaf", to: "o2", label: "releases", dashed: true },
          ],
          activeId: "leaf",
        },
      },
      scene3d: {
        type: "scene3d",
        theme: "lab",
        title: "Leaf Food Factory",
        objects: [
          { id: "sun", shape: "sphere", position: [-2.2, 1.4, 0], radius: 0.52, color: "#fbbf24", texture: "sun", label: "Sunlight" },
          { id: "leaf", shape: "plane", position: [0.3, -0.2, 0], scale: [2.6, 0.2, 1.6], color: "#22c55e", label: "Chlorophyll Leaf" },
        ],
        arrows: [{ from: [-1.6, 1.0, 0], to: [0.1, 0.1, 0], color: "#fde047", label: "Light Energy" }],
        particles: [{ kind: "rising", origin: [0.4, 0.1, 0], spread: 1.0, color: "#38bdf8", count: 14 }],
      },
    },
  },
  {
    topicId: "photosynthesis",
    topicAliases: [/photosynthesis|प्रकाश\s*संश्लेषण/i],
    patterns: [/\b(stomata|pores|co2|carbon dioxide|night|raat)\b/i, /स्टोमेटा|रंध्र|रात/],
    answer: {
      hi: "पत्तों के नीचे छोटे-छोटे छेद (stomata) होते हैं जिनसे CO₂ अंदर आती है और oxygen बाहर जाती है। रात में धूप न होने से photosynthesis रुक जाता है।",
      roman:
        "Patton ke niche chhote pores (stomata) hote hain jinse CO2 andar aati hai aur oxygen bahar jaati hai. Raat mein sunlight na hone se photosynthesis ruk jaata hai.",
      en: "Tiny leaf pores called stomata take in CO2 and let oxygen out. At night without sunlight, photosynthesis pauses until morning!",
    },
  },

  // --- 4. WATER CYCLE ---
  {
    topicId: "water-cycle",
    topicAliases: [/water cycle|jal chakra|जल\s*चक्र|rain|evaporation|condensation/i],
    patterns: [/\b(evaporation|condensation|precipitation|cloud|clouds|rain|baadal|baarish|bhap)\b/i, /वाष्पीकरण|संघनन|बादल|बारिश|भाप/],
    answer: {
      hi: "सूरज की गर्मी से पानी भाप (evaporation) बनकर ऊपर जाता है, ठंडा होकर बादल (condensation) बनता है, और फिर बारिश (precipitation) बनकर लौट आता है!",
      roman:
        "Suraj ki garmi se paani bhap (evaporation) bankar upar jaata hai, thanda hokar cloud (condensation) banta hai, aur baarish (precipitation) bankar wapas aata hai!",
      en: "Sun heat turns liquid water into vapor (evaporation), cool sky air forms clouds (condensation), and droplets fall back as rain (precipitation)!",
    },
    visual: {
      type: "bundle",
      diagram2d: {
        type: "diagram2d",
        theme: "sky",
        title: "The Continuous Water Cycle",
        layout: {
          kind: "cycle",
          nodes: [
            { id: "evap", label: "Evaporation", color: "#fbbf24", icon: "☀️" },
            { id: "cond", label: "Condensation", color: "#a5b4fc", icon: "☁️" },
            { id: "prec", label: "Precipitation", color: "#38bdf8", icon: "🌧️" },
            { id: "coll", label: "Collection", color: "#34d399", icon: "🌊" },
          ],
          activeId: "cond",
        },
      },
      scene3d: {
        type: "scene3d",
        theme: "sky",
        title: "Water Vapor & Rain",
        objects: [
          { id: "ocean", shape: "plane", position: [0, -1.3, 0], scale: [4.5, 0.2, 2.5], color: "#0284c7", label: "Ocean" },
          { id: "cloud", shape: "sphere", position: [0.4, 1.3, 0], radius: 0.72, scale: [1.8, 0.7, 1.0], color: "#e2e8f0", label: "Cloud", bob: true },
        ],
        particles: [
          { kind: "rising", origin: [-1.0, -1.1, 0], spread: 0.9, color: "#bae6fd", count: 12 },
          { kind: "falling", origin: [0.5, 1.0, 0], spread: 0.9, color: "#38bdf8", count: 12 },
        ],
      },
    },
  },

  // --- 5. HUMAN HEART ---
  {
    topicId: "human-heart",
    topicAliases: [/heart|dil|हृदय|दिल|blood circulation/i],
    patterns: [/\b(chamber|chambers|artery|arteries|vein|veins|pump|beat|oxygenated|blood)\b/i, /धमनी|शिरा|चेंबर|खून|धड़कन/],
    answer: {
      hi: "हमारा दिल 4 chambers से बना एक मजबूत पंप है। Arteries ऑक्सीजन वाला लाल खून दिल से शरीर तक ले जाती हैं, और veins खून को वापस लाती हैं।",
      roman:
        "Hamara heart 4 chambers wala strong pump hai. Arteries oxygen-rich blood ko heart se body tak le jaati hain, aur veins blood ko wapas laati hain.",
      en: "Your heart is a 4-chambered muscle pump: arteries carry oxygen-rich blood away from the heart, while veins bring blood back!",
    },
    visual: {
      type: "diagram2d",
      theme: "warm",
      title: "Arteries vs Veins",
      layout: {
        kind: "compare",
        left: {
          title: "Arteries",
          color: "#ef4444",
          points: ["Carry blood away from heart", "Rich in oxygen (bright red)", "Thick, elastic muscular walls"],
        },
        right: {
          title: "Veins",
          color: "#3b82f6",
          points: ["Carry blood back to heart", "Low oxygen, carries CO2", "Have valves to stop backflow"],
        },
        shared: ["Both part of circulatory system", "Connect through tiny capillaries"],
      },
    },
  },

  // --- 6. LIGHT & OPTICS ---
  {
    topicId: "light-optics",
    topicAliases: [/light|optics|reflection|refraction|prism|rainbow|प्रकाश|परावर्तन|अपवर्तन/i],
    patterns: [/\b(refraction|bend|bending|prism|rainbow|dispersion|reflection|mirror)\b/i, /प्रिज़्म|इंद्रधनुष|दर्पण|मुड़/],
    answer: {
      hi: "जब प्रकाश हवा से पानी या काँच (prism) में जाता है, तो उसकी रफ़्तार बदलती है और वह मुड़ जाता है — इसे refraction कहते हैं! Prism सफेद रोशनी को 7 रंगों में बाँट देता है।",
      roman:
        "Jab light air se water ya glass prism mein jaati hai toh speed badalne se bend ho jaati hai — ise refraction kehte hain! Prism white light ko 7 colors mein tod deta hai.",
      en: "When light enters water or a glass prism, changing speed bends the wave (refraction)! A prism splits white light into all 7 rainbow colors.",
    },
    visual: {
      type: "scene3d",
      theme: "studio",
      title: "Light Wave & Glass Prism",
      objects: [
        { id: "beam", shape: "wave", position: [-2.1, 0, 0], radius: 0.45, scale: [0.8, 1, 1], amplitude: 0.25, frequency: 2.8, color: "#fef08a", label: "White Light" },
        { id: "prism", shape: "wedge", position: [0, 0, 0], scale: [1.3, 1.3, 1.2], color: "#38bdf8", texture: "glass", label: "Glass Prism" },
        { id: "spectrum", shape: "wave", position: [2.0, -0.15, 0], radius: 0.4, scale: [0.8, 1, 1], amplitude: 0.35, frequency: 3.5, color: "#f472b6", label: "Dispersion" },
      ],
      arrows: [{ from: [-1.1, 0, 0], to: [1.1, -0.15, 0], color: "#fde047", label: "Bends" }],
    },
  },

  // --- 7. NEWTON'S LAWS ---
  {
    topicId: "newtons-laws",
    topicAliases: [/newton|force|motion|inertia|gravity|न्यूटन|बल|गति|जड़त्व/i],
    patterns: [/\b(inertia|first law|second law|third law|action|reaction|mass|acceleration|force)\b/i, /जड़त्व|क्रिया|प्रतिक्रिया|पहला नियम|तीसरा नियम/],
    answer: {
      hi: "Newton का पहला नियम (Inertia): रुकी चीज़ रुकी रहना चाहती है। दूसरा नियम: Force = Mass × Acceleration। तीसरा नियम: हर action का बराबर और उल्टा reaction होता है!",
      roman:
        "Newton's 1st law (Inertia): object apni state change nahi karna chahta. 2nd law: Force = Mass × Acceleration. 3rd law: har action ka equal aur opposite reaction hota hai!",
      en: "1st Law (Inertia): objects resist motion change. 2nd Law: Force = Mass × Acceleration. 3rd Law: every action has an equal and opposite reaction!",
    },
  },

  // --- 8. PERIODIC TABLE & ATOMS ---
  {
    topicId: "periodic-table",
    topicAliases: [/periodic table|atom|atoms|element|proton|electron|परमाणु|आवर्त/i],
    patterns: [/\b(proton|neutron|electron|atomic number|metal|nonmetal|noble gas|atom|nucleus)\b/i, /प्रोटॉन|इलेक्ट्रॉन|नाभिक|धातु/],
    answer: {
      hi: "हर परमाणु के केंद्र (nucleus) में protons और neutrons होते हैं, और चारों ओर electrons चक्कर लगाते हैं। Protons की गिनती ही किसी तत्व का Atomic Number तय करती है!",
      roman:
        "Har atom ke center (nucleus) mein protons aur neutrons hote hain, aur electrons bahar orbit karte hain. Protons ki ginti hi element ka Atomic Number hoti hai!",
      en: "Every atom has protons and neutrons in its central nucleus with electrons orbiting outside. The proton count defines an element's Atomic Number!",
    },
    visual: {
      type: "scene3d",
      theme: "space",
      title: "Atomic Structure",
      objects: [
        { id: "nucleus", shape: "sphere", position: [0, 0, 0], radius: 0.62, color: "#ef4444", texture: "glow", label: "Nucleus (p+ & n0)" },
        { id: "e1", shape: "sphere", position: [1.8, 0, 0], radius: 0.2, color: "#38bdf8", orbitRadius: 1.8, orbitSpeed: 1.6, label: "Electron (e-)" },
        { id: "e2", shape: "sphere", position: [-1.8, 0.3, 0], radius: 0.2, color: "#38bdf8", orbitRadius: 2.3, orbitSpeed: -1.2 },
      ],
    },
  },

  // --- 9. HUMAN DIGESTIVE SYSTEM ---
  {
    topicId: "digestion",
    topicAliases: [/digestion|digestive|stomach|intestine|पाचन|पेट|आंत/i],
    patterns: [/\b(stomach|acid|saliva|intestine|villi|enzyme|digestion|food)\b/i, /लार|अमाशय|आमाशय|आँत|पाचन/],
    answer: {
      hi: "पाचन मुँह की लार (saliva) से शुरू होता है। पेट (stomach) में acid खाने को घोलता है, और छोटी आँत (small intestine) की villi पोषक तत्वों को खून में सोखती हैं!",
      roman:
        "Digestion muh ki saliva se shuru hota hai. Stomach ka acid bacteria maarta hai, aur small intestine ki villi nutrients ko blood mein absorb karti hain!",
      en: "Digestion starts with saliva in the mouth! Stomach acid breaks food down further, and tiny villi in the small intestine absorb nutrients into blood.",
    },
    visual: {
      type: "diagram2d",
      theme: "lab",
      title: "Digestive Pathway",
      layout: {
        kind: "flow",
        direction: "lr",
        nodes: [
          { id: "mouth", label: "Mouth + Saliva", color: "#fbbf24" },
          { id: "stomach", label: "Stomach Acid", color: "#f97316" },
          { id: "small", label: "Small Intestine", color: "#22c55e" },
          { id: "blood", label: "Bloodstream", color: "#ef4444" },
        ],
        activeId: "small",
      },
    },
  },

  // --- 10. ELECTRICITY & CIRCUITS ---
  {
    topicId: "electricity",
    topicAliases: [/electricity|circuit|voltage|current|battery|bulb|बिजली|परिपथ|बैटरी/i],
    patterns: [/\b(current|voltage|series|parallel|conductor|insulator|electron|switch|bulb|circuit)\b/i, /धारा|वोल्टेज|स्विच|चालक|कुचालक/],
    answer: {
      hi: "Closed circuit में battery electrons को धक्का देती है जिससे current बहता है। Parallel circuit में हर बल्ब का अपना रास्ता होता है, इसलिए एक बंद हो तो बाकी जलते रहते हैं!",
      roman:
        "Closed circuit mein battery electrons ko push karti hai. Parallel circuit mein har bulb ka apna rasta hota hai, isliye ek fuse hone par bhi baaki jalte rehte hain!",
      en: "In a closed circuit, a battery pushes electrons along a loop. In a parallel circuit, each bulb has its own branch, so others stay lit if one breaks!",
    },
    visual: {
      type: "diagram2d",
      theme: "lab",
      title: "Series vs Parallel Circuits",
      layout: {
        kind: "compare",
        left: {
          title: "Series Circuit",
          color: "#f59e0b",
          points: ["Only 1 shared current loop", "One break stops all bulbs", "Bulbs share voltage (dimmer)"],
        },
        right: {
          title: "Parallel Circuit",
          color: "#38bdf8",
          points: ["Multiple separate branches", "Other bulbs stay lit on break", "Every branch gets full voltage"],
        },
        shared: ["Need closed loop", "Powered by voltage source"],
      },
    },
  },
];

export function answerCrossQuestionOffline(
  topicId: string | undefined,
  question: string,
  topicLabel?: string
): CrossAnswer {
  const norm = normalize(question);
  const labelText = topicLabel ? normalize(topicLabel) : "";

  // Pass 1: exact topicId match (preserve showcase isolation like solar-system vs fractions)
  if (topicId && topicId !== "ai-topic") {
    for (const rule of QA_RULES) {
      if (rule.topicId !== topicId) continue;
      if (rule.patterns.some((re) => re.test(question) || re.test(norm))) {
        return { answer: rule.answer, visual: rule.visual, matched: true };
      }
    }
  }

  // Pass 2: match across expanded offline topics when topicId matches alias or is generic/absent
  for (const rule of QA_RULES) {
    if (
      topicId &&
      topicId !== "ai-topic" &&
      rule.topicId !== topicId &&
      !(rule.topicAliases?.some((re) => re.test(topicLabel ?? "") || re.test(labelText)))
    ) {
      continue;
    }
    if (rule.patterns.some((re) => re.test(question) || re.test(norm))) {
      return { answer: rule.answer, visual: rule.visual, matched: true };
    }
  }

  return {
    matched: false,
    answer: {
      hi: "बहुत अच्छा सवाल! इस बिंदु पर और गहरे जवाब व कस्टम 2D/3D मॉडल के लिए AI मोड सक्रिय रखें।",
      roman:
        "Bahut achha sawal! Har fact par deep explanation aur custom 2D/3D visuals ke liye AI key enable rakho.",
      en: "Great question! Enable AI mode to explore deep explanations and custom 2D/3D visuals for any follow-up question.",
    },
  };
}
