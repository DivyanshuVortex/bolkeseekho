// lessons/library/waterCycle.ts — Lesson 5: Water Cycle (spec §9)
// TODO(hindi-review): check "भाप बनकर ऊपर उठता है" and "वाष्पीकरण" / "संघनन" pronunciation flow.

import type { Lesson } from "@/lib/types";

export const waterCycleLesson: Lesson = {
  id: "water-cycle-v1",
  topicId: "water-cycle",
  source: "library",
  title: {
    hi: "जल चक्र (Water Cycle)",
    roman: "Water Cycle (Jal Chakra)",
    en: "Water Cycle",
  },
  steps: [
    {
      id: "water-step-1",
      visual: { type: "watercycle", stage: "all" },
      say: {
        hi: "सूरज की गर्मी से समुद्र और नदियों का पानी गर्म होता है।",
        roman: "Suraj ki garmi se samudra aur nadiyon ka paani garm hota hai.",
        en: "Heat from the Sun warms up water in the sea and rivers.",
      },
    },
    {
      id: "water-step-2",
      visual: { type: "watercycle", stage: "evaporation" },
      say: {
        hi: "गर्म पानी भाप यानी vapour बनकर ऊपर आकाश में जाता है। इसे evaporation कहते हैं।",
        roman: "Garm paani bhaap yaani vapour bankar upar aakash mein jaata hai. Ise evaporation kehte hain.",
        en: "Warm water turns into vapour and rises into the sky. This is called evaporation.",
      },
    },
    {
      id: "water-step-3",
      visual: { type: "watercycle", stage: "condensation" },
      say: {
        hi: "ऊपर जाकर ठंडी हवा से भाप छोटी बूँदों में बदलकर बादल बनाती है। इसे condensation कहते हैं।",
        roman: "Upar jaakar thandi hawa se bhaap chhoti boondon mein badalkar baadal banati hai. Ise condensation kehte hain.",
        en: "High up, the vapour cools into tiny drops that form clouds. This is called condensation.",
      },
    },
    {
      id: "water-step-4",
      visual: { type: "watercycle", stage: "rain" },
      say: {
        hi: "जब बादल भारी हो जाते हैं, तो पानी बारिश बनकर नीचे गिरता है।",
        roman: "Jab baadal bhaari ho jaate hain, toh paani baarish bankar neeche girta hai.",
        en: "When clouds get heavy, water falls back down as rain.",
      },
    },
    {
      id: "water-step-5",
      visual: { type: "watercycle", stage: "all" },
      say: {
        hi: "नदियाँ फिर से इस पानी को समुद्र में ले जाती हैं। यह चक्र बार-बार चलता रहता है।",
        roman: "Nadiyan phir se is paani ko samudra mein le jaati hain. Yeh chakra baar-baar chalta rehta hai.",
        en: "Rivers carry the water back to the sea. This cycle repeats again and again.",
      },
    },
  ],
  question: {
    ask: {
      hi: "गर्म होकर पानी का भाप बनकर ऊपर उठना क्या कहलाता है?",
      roman: "Garm hokar paani ka bhaap bankar upar uthna kya kehlata hai?",
      en: "When heated water turns into vapour and rises up, what is this called?",
    },
    hint: {
      hi: "यह शब्द E से शुरू होता है, या हिंदी में वाष्प से वाष्पीकरण।",
      roman: "Yeh shabd E se shuru hota hai, ya Hindi mein vaashp se vaashpikaran.",
      en: "It starts with E, or in Hindi comes from vaashp (vapour).",
    },
    expected: {
      kind: "keywords",
      anyOf: ["evaporation", "vaashpikaran", "vashpikaran", "वाष्पीकरण"],
    },
    wrong: [
      {
        match: { kind: "keywords", anyOf: ["condensation", "sanghanan", "संघनन"] },
        misconception: "mixed-up-evaporation-condensation",
      },
    ],
    harder: {
      ask: {
        hi: "जब भाप ठंडी होकर बादल बनाती है, तो उसे क्या कहते हैं?",
        roman: "Jab bhaap thandi hokar baadal banati hai, toh use kya kehte hain?",
        en: "When water vapour cools down to form clouds, what is this called?",
      },
      hint: {
        hi: "बादल (Clouds) और यह शब्द दोनों C से शुरू होते हैं।",
        roman: "Clouds aur yeh shabd dono C se shuru hote hain.",
        en: "Just like Clouds, this word starts with C.",
      },
      expected: {
        kind: "keywords",
        anyOf: ["condensation", "sanghanan", "संघनन"],
      },
      wrong: [
        {
          match: { kind: "keywords", anyOf: ["evaporation", "vaashpikaran", "वाष्पीकरण"] },
          misconception: "mixed-up-evaporation-condensation",
        },
      ],
    },
  },
  reteach: [
    {
      visual: { type: "lightray", scene: "straight" },
      say: [
        {
          hi: "घर में पतीले में पानी उबलते देखा है? नीचे की गर्मी से पानी भाप बनकर ऊपर उड़ता है।",
          roman: "Ghar mein pateele mein paani ubalte dekha hai? Neeche ki garmi se paani bhaap bankar upar udta hai.",
          en: "Think of water boiling in a pot at home. Heat makes the water turn into steam and rise.",
        },
        {
          hi: "पानी का भाप बनकर ऊपर उड़ना ही evaporation कहलाता है।",
          roman: "Paani ka bhaap bankar upar udna hi evaporation kehlata hai.",
          en: "Water turning into vapour and rising up is evaporation.",
        },
      ],
      reask: {
        hi: "अब बताओ, पानी भाप बनकर ऊपर जाए तो इसे क्या कहते हैं?",
        roman: "Ab batao, paani bhaap bankar upar jaaye toh ise kya kehte hain?",
        en: "Now tell me: what is it called when water turns to vapour and rises?",
      },
    },
    {
      visual: { type: "leaf", show: ["sun", "water"] },
      say: [
        {
          hi: "धूप जब पानी को गर्म करती है, तो वह भाप बनता है। ठंडा होने पर पतीले के ढक्कन पर बूँदें बनती हैं, वह condensation है।",
          roman: "Dhoop jab paani ko garm karti hai, toh woh bhaap banta hai. Thanda hone par pateele ke dhakkan par boondein banti hain, woh condensation hai.",
          en: "When sun heats water, it evaporates upward. Cooling into drops on a pot lid is condensation.",
        },
        {
          hi: "पहले पानी ऊपर जाता है, इसे evaporation कहते हैं।",
          roman: "Pehle paani upar jaata hai, ise evaporation kehte hain.",
          en: "First the water rises up—that is evaporation.",
        },
      ],
      reask: {
        hi: "एक बार और: भाप बनकर ऊपर उठने को क्या कहते हैं?",
        roman: "Ek baar aur: bhaap bankar upar uthne ko kya kehte hain?",
        en: "One more time: what is rising up as vapour called?",
      },
    },
  ],
};

