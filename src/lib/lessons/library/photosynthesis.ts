// lessons/library/photosynthesis.ts — Lesson 4: Photosynthesis (spec §9)
// TODO(hindi-review): verify "क्लोरोफिल" mention not needed and "खाना बनाने की रसोई" phrasing sounds natural.

import type { Lesson } from "@/lib/types";

export const photosynthesisLesson: Lesson = {
  id: "photosynthesis-v1",
  topicId: "photosynthesis",
  source: "library",
  title: {
    hi: "प्रकाश संश्लेषण (Photosynthesis)",
    roman: "Photosynthesis",
    en: "Photosynthesis",
  },
  steps: [
    {
      id: "photo-step-1",
      visual: { type: "leaf", show: [] },
      say: {
        hi: "पौधे के हरे पत्ते उसकी रसोई होते हैं। पत्तों में ही पौधे अपना खाना बनाते हैं।",
        roman: "Paudhe ke hare patte uski rasoi hote hain. Patton mein hi paudhe apna khana banate hain.",
        en: "Green leaves are the plant's kitchen. Leaves are where plants make their food.",
      },
    },
    {
      id: "photo-step-2",
      visual: { type: "leaf", show: ["sun"] },
      say: {
        hi: "खाना पकाने के लिए सूरज से रोशनी यानी sunlight आती है। यही इस रसोई की ऊर्जा है।",
        roman: "Khana pakane ke liye Suraj se roshni yaani sunlight aati hai. Yahi is rasoi ki oorja hai.",
        en: "Sunlight arrives at the leaf. That gives the kitchen energy to cook.",
      },
    },
    {
      id: "photo-step-3",
      visual: { type: "leaf", show: ["sun", "water"] },
      say: {
        hi: "जड़ों से पानी ऊपर तने के रास्ते पत्तों तक पहुँचता है।",
        roman: "Jadon se paani upar tane ke raaste patton tak pahunchta hai.",
        en: "Water travels up from the roots into the leaves.",
      },
    },
    {
      id: "photo-step-4",
      visual: { type: "leaf", show: ["sun", "water", "co2"] },
      say: {
        hi: "पत्तों के छोटे छेदों से हवा की carbon dioxide गैस अंदर आती है।",
        roman: "Patton ke chhote chhedon se hawa ki carbon dioxide gas andar aati hai.",
        en: "Carbon dioxide gas enters the leaf from the air through tiny holes.",
      },
    },
    {
      id: "photo-step-5",
      visual: { type: "leaf", show: ["sun", "water", "co2", "glucose", "o2"] },
      say: {
        hi: "सब मिलकर glucose यानी खाना बनाते हैं और oxygen बाहर निकलती है। इस प्रक्रिया को photosynthesis कहते हैं।",
        roman: "Sab milkar glucose yaani khana banate hain aur oxygen bahar nikalti hai. Is process ko photosynthesis kehte hain.",
        en: "Together they make food called glucose, and oxygen goes out. This process is called photosynthesis.",
      },
    },
  ],
  question: {
    ask: {
      hi: "खाना बनाने के लिए पत्ते हवा से कौन-सी गैस अंदर लेते हैं?",
      roman: "Khana banane ke liye patte hawa se kaun-si gas andar lete hain?",
      en: "Which gas do leaves take in from the air to make food?",
    },
    hint: {
      hi: "हम जो गैस साँस में बाहर छोड़ते हैं, पौधे वही अंदर लेते हैं। नाम C से शुरू होता है।",
      roman: "Hum jo gas saans mein bahar chhodte hain, paudhe wahi andar lete hain. Naam C se shuru hota hai.",
      en: "It is the gas we breathe out. Its name starts with C.",
    },
    expected: {
      kind: "keywords",
      anyOf: ["carbon dioxide", "co2", "कार्बन डाइऑक्साइड", "कार्बन"],
    },
    wrong: [
      {
        match: { kind: "keywords", anyOf: ["oxygen", "o2", "ऑक्सीजन"] },
        misconception: "mixed-up-intake-and-output",
      },
    ],
    harder: {
      ask: {
        hi: "खाना बनने के बाद पत्ते हवा में कौन-सी गैस बाहर छोड़ते हैं?",
        roman: "Khana banne ke baad patte hawa mein kaun-si gas bahar chhodte hain?",
        en: "Which gas do leaves release into the air after making food?",
      },
      hint: {
        hi: "यही गैस हम साँस लेने के लिए अंदर लेते हैं, नाम O से शुरू होता है।",
        roman: "Yahi gas hum saans lene ke liye andar lete hain, naam O se shuru hota hai.",
        en: "It is the gas humans breathe in, starting with O.",
      },
      expected: {
        kind: "keywords",
        anyOf: ["oxygen", "o2", "ऑक्सीजन"],
      },
      wrong: [
        {
          match: { kind: "keywords", anyOf: ["carbon dioxide", "co2", "कार्बन डाइऑक्साइड"] },
          misconception: "mixed-up-intake-and-output",
        },
      ],
    },
  },
  reteach: [
    {
      visual: { type: "roti", pieces: 3, people: 1 },
      say: [
        {
          hi: "रोटी बनाने के लिए 3 चीज़ें चाहिए: आटा, पानी और आग।",
          roman: "Roti banane ke liye 3 cheezein chahiye: aata, paani aur aag.",
          en: "To make a roti, you need three things: flour, water, and fire.",
        },
        {
          hi: "वैसे ही पत्ते को चाहिए: धूप, पानी और हवा से carbon dioxide।",
          roman: "Waise hi patte ko chahiye: dhoop, paani aur hawa se carbon dioxide.",
          en: "In the same way, a leaf needs sunlight, water, and carbon dioxide from the air.",
        },
      ],
      reask: {
        hi: "अब बताओ, पत्ता हवा से कौन-सी गैस अंदर लेता है?",
        roman: "Ab batao, patta hawa se kaun-si gas andar leta hai?",
        en: "Now tell me: which gas does the leaf take in from the air?",
      },
    },
    {
      visual: { type: "watercycle", stage: "rain" },
      say: [
        {
          hi: "याद रखो: पौधा जड़ों से पानी लेता है, और हवा से carbon dioxide लेता है।",
          roman: "Yaad rakho: paudha jadon se paani leta hai, aur hawa se carbon dioxide leta hai.",
          en: "Remember: plants take water from roots, and take carbon dioxide in from the air.",
        },
        {
          hi: "और हमें साँस लेने के लिए oxygen बाहर देता है।",
          roman: "Aur humein saans lene ke liye oxygen bahar deta hai.",
          en: "And they give out oxygen for us to breathe.",
        },
      ],
      reask: {
        hi: "एक बार और: अंदर आने वाली गैस का नाम क्या है?",
        roman: "Ek baar aur: andar aane wali gas ka naam kya hai?",
        en: "One more time: what is the name of the gas going in?",
      },
    },
  ],
};

