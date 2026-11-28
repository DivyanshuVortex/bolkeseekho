// lessons/library/solarSystem.ts — Lesson 3: Solar System (spec §9)
// TODO(hindi-review): verify Devanagari planet names ("बुध", "शुक्र", "वरुण") and year/day phrasing.

import type { Lesson } from "@/lib/types";

export const solarSystemLesson: Lesson = {
  id: "solar-system-v1",
  topicId: "solar-system",
  source: "library",
  title: {
    hi: "सौरमंडल (Solar System)",
    roman: "Solar System (Saur Mandal)",
    en: "Solar System",
  },
  steps: [
    {
      id: "solar-step-1",
      visual: { type: "orbit", focus: "sun", labels: false },
      say: {
        hi: "हमारे solar system के बीच में सूरज है। यह आग का एक बहुत बड़ा गोला है।",
        roman: "Hamare solar system ke beech mein Suraj hai. Yeh aag ka ek bahut bada gola hai.",
        en: "At the centre of our solar system is the Sun. It is a giant ball of hot glowing gas.",
      },
    },
    {
      id: "solar-step-2",
      visual: { type: "orbit", focus: "all", labels: true },
      say: {
        hi: "सूरज के चारों तरफ 8 ग्रह यानी planets घूमते हैं। हर ग्रह अपने रास्ते पर चलता है।",
        roman: "Suraj ke charon taraf 8 grah yaani planets ghoomte hain. Har grah apne raaste par chalta hai.",
        en: "Eight planets go around the Sun. Each planet follows its own path.",
      },
    },
    {
      id: "solar-step-3",
      visual: { type: "orbit", focus: "sun", labels: true },
      say: {
        hi: "सूरज के सबसे पास वाला ग्रह Mercury यानी बुध है। सबसे दूर Neptune है।",
        roman: "Suraj ke sabse paas wala grah Mercury yaani Budh hai. Sabse door Neptune hai.",
        en: "Mercury is the planet nearest to the Sun. Neptune is the farthest.",
      },
    },
    {
      id: "solar-step-4",
      visual: { type: "orbit", focus: "earth", labels: true },
      say: {
        hi: "हमारी पृथ्वी यानी Earth तीसरे नंबर पर आती है। यहीं हवा, पानी और जीवन है।",
        roman: "Hamari Prithvi yaani Earth teesre number par aati hai. Yahin hawa, paani aur jeevan hai.",
        en: "Our Earth is the third planet from the Sun. It has air, water, and life.",
      },
    },
    {
      id: "solar-step-5",
      visual: { type: "orbit", focus: "all", labels: false },
      say: {
        hi: "पृथ्वी का सूरज के चारों ओर एक चक्कर 1 साल होता है। अपने अक्ष पर घूमने से दिन और रात बनते हैं।",
        roman: "Prithvi ka Suraj ke charon or ek chakkar 1 saal hota hai. Apne aksh par ghoomne se din aur raat bante hain.",
        en: "One trip around the Sun takes 1 year. Spinning on its axis gives us day and night.",
      },
    },
  ],
  question: {
    ask: {
      hi: "सूरज के सबसे पास कौन-सा planet है?",
      roman: "Suraj ke sabse paas kaun-sa planet hai?",
      en: "Which planet is nearest to the Sun?",
    },
    hint: {
      hi: "यह छोटा ग्रह है और हिंदी में इसे बुध कहते हैं। नाम M से शुरू होता है।",
      roman: "Yeh chhota grah hai aur Hindi mein ise Budh kehte hain. Naam M se shuru hota hai.",
      en: "It is a small planet starting with the letter M.",
    },
    expected: {
      kind: "keywords",
      anyOf: ["mercury", "budh", "बुध", "मरकरी"],
    },
    wrong: [
      {
        match: { kind: "keywords", anyOf: ["earth", "prithvi", "पृथ्वी", "dharti"] },
        misconception: "guessed-earth",
      },
      {
        match: { kind: "keywords", anyOf: ["venus", "shukra", "शुक्र", "वीनस"] },
        misconception: "guessed-venus",
      },
    ],
    harder: {
      ask: {
        hi: "सूरज से तीसरे नंबर पर कौन-सा ग्रह है, जहाँ हम रहते हैं?",
        roman: "Suraj se teesre number par kaun-sa grah hai, jahan hum rehte hain?",
        en: "Which planet is third from the Sun, where we live?",
      },
      hint: {
        hi: "यह हमारा अपना ग्रह है, जिसे हम पृथ्वी भी कहते हैं।",
        roman: "Yeh hamara apna grah hai, jise hum Prithvi bhi kehte hain.",
        en: "It is our home planet, starting with E.",
      },
      expected: {
        kind: "keywords",
        anyOf: ["earth", "prithvi", "पृथ्वी", "dharti", "अर्थ"],
      },
      wrong: [
        {
          match: { kind: "keywords", anyOf: ["mars", "mangal", "मंगल"] },
          misconception: "guessed-mars",
        },
      ],
    },
  },
  reteach: [
    {
      visual: { type: "lightray", scene: "straight" },
      say: [
        {
          hi: "सोचो सूरज से रोशनी सीधी निकलती है। सबसे पहले यह जिस ग्रह पर पहुँचती है, वह बहुत छोटा और पास है।",
          roman: "Socho Suraj se roshni seedhi nikalti hai. Sabse pehle yeh jis grah par pahunchti hai, woh bahut chhota aur paas hai.",
          en: "Imagine light travelling straight from the Sun. The very first planet it hits is small and close.",
        },
        {
          hi: "उस पहले ग्रह का नाम Mercury यानी बुध है।",
          roman: "Us pehle grah ka naam Mercury yaani Budh hai.",
          en: "That first planet is called Mercury.",
        },
      ],
      reask: {
        hi: "अब बताओ, सूरज के सबसे करीब कौन-सा ग्रह है?",
        roman: "Ab batao, Suraj ke sabse kareeb kaun-sa grah hai?",
        en: "Now tell me: which planet is closest to the Sun?",
      },
    },
    {
      visual: { type: "numberline", divisions: 8, hopTo: 1, label: "1st" },
      say: [
        {
          hi: "आठ ग्रहों को लाइन से याद करने की ट्रिक है: My Very Educated Mother Just Served Us Noodles।",
          roman: "Aath grahon ko line se yaad karne ki trick hai: My Very Educated Mother Just Served Us Noodles.",
          en: "A fun memory line for the 8 planets is: My Very Educated Mother Just Served Us Noodles.",
        },
        {
          hi: "पहला शब्द 'My' का M बताता है कि नंबर 1 पर Mercury है।",
          roman: "Pehla shabd 'My' ka M batata hai ki number 1 par Mercury hai.",
          en: "The first word 'My' starts with M, which stands for Mercury at number 1.",
        },
      ],
      reask: {
        hi: "तो बताओ, नंबर 1 पर सूरज के सबसे पास कौन है?",
        roman: "Toh batao, number 1 par Suraj ke sabse paas kaun hai?",
        en: "So who is at number 1, nearest to the Sun?",
      },
    },
  ],
};

