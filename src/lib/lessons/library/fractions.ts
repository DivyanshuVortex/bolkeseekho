// lessons/library/fractions.ts — Lesson 1 (quality anchor, exact copy from spec §9)

import type { Lesson } from "@/lib/types";

export const fractionsLesson: Lesson = {
  id: "fractions-v1",
  topicId: "fractions",
  source: "library",
  title: {
    hi: "भिन्न (Fractions)",
    roman: "Fractions (Bhinn)",
    en: "Fractions",
  },
  steps: [
    {
      id: "fractions-step-1",
      visual: { type: "pizza", slices: 1, lit: [] },
      say: {
        hi: "यह एक पूरा पिज़्ज़ा है। इसे हम 1 whole कहते हैं।",
        roman: "Yeh ek poora pizza hai. Isse hum 1 whole kehte hain.",
        en: "This is one whole pizza. We call it 1 whole.",
      },
    },
    {
      id: "fractions-step-2",
      visual: { type: "pizza", slices: 4, lit: [] },
      say: {
        hi: "अब पिज़्ज़ा को 4 बराबर टुकड़ों में काटो। हर टुकड़ा बराबर है।",
        roman: "Ab pizza ko 4 barabar tukdon mein kaato. Har tukda barabar hai.",
        en: "Now cut the pizza into 4 equal slices. Every slice is the same size.",
      },
    },
    {
      id: "fractions-step-3",
      visual: { type: "pizza", slices: 4, lit: [0], label: "1/4" },
      say: {
        hi: "तुमने 1 टुकड़ा लिया। इसे हम 1/4 लिखते हैं, यानी एक-चौथाई। इसे fraction कहते हैं।",
        roman: "Tumne 1 tukda liya. Ise hum 1/4 likhte hain, yaani ek-chauthai. Ise fraction kehte hain.",
        en: "You took 1 slice. We write it as 1/4, one-fourth. This is called a fraction.",
      },
    },
    {
      id: "fractions-step-4",
      visual: { type: "pizza", slices: 4, lit: [0], label: "1/4", pulseParts: true },
      say: {
        hi: "नीचे की संख्या, यानी denominator, बताती है कि कुल कितने बराबर टुकड़े हैं। ऊपर की संख्या, यानी numerator, बताती है कि तुमने कितने लिए।",
        roman: "Neeche ki sankhya, yaani denominator, batati hai ki kul kitne barabar tukde hain. Upar ki sankhya, yaani numerator, batati hai ki tumne kitne liye.",
        en: "The bottom number, the denominator, tells how many equal slices there are. The top number, the numerator, tells how many you took.",
      },
    },
    {
      id: "fractions-step-5",
      visual: { type: "pizza", slices: 4, lit: [0, 1, 2], label: "3/4" },
      say: {
        hi: "अगर तुम 3 टुकड़े खा लो, तो 3/4 हुआ। यानी 4 बराबर हिस्सों में से 3 हिस्से।",
        roman: "Agar tum 3 tukde kha lo, toh 3/4 hua. Yaani 4 barabar hisson mein se 3 hisse.",
        en: "If you eat 3 slices, that is 3/4. That means 3 parts out of 4 equal parts.",
      },
    },
  ],
  question: {
    ask: {
      hi: "अगर पिज़्ज़ा 8 slice की है और तुमने 2 खाईं, तो कितना हिस्सा खाया?",
      roman: "Agar pizza 8 slice ki hai aur tumne 2 khayi, toh kitna hissa khaya?",
      en: "If a pizza has 8 slices and you ate 2, what fraction did you eat?",
    },
    hint: {
      hi: "सोचो, कुल कितने टुकड़े हैं और तुमने कितने खाए? कुल संख्या नीचे लिखते हैं।",
      roman: "Socho, kul kitne tukde hain aur tumne kitne khaye? Kul sankhya neeche likhte hain.",
      en: "Think: how many slices in total, and how many did you eat? The total goes at the bottom.",
    },
    expected: {
      kind: "fraction",
      num: 2,
      den: 8,
      acceptEquivalent: true,
    },
    wrong: [
      { match: { kind: "number", value: 10 }, misconception: "added-the-numbers" },
      { match: { kind: "number", value: 6 }, misconception: "subtracted-leftover-count" },
      { match: { kind: "number", value: 4 }, misconception: "divided-instead-of-fraction" },
      {
        match: { kind: "fraction", num: 8, den: 2, acceptEquivalent: false },
        misconception: "inverted-fraction",
      },
      { match: { kind: "number", value: 2 }, misconception: "gave-count-not-fraction" },
    ],
    harder: {
      ask: {
        hi: "अगर पिज़्ज़ा 12 slice की है और तुमने 3 खाईं, तो कितना हिस्सा खाया?",
        roman: "Agar pizza 12 slice ki hai aur tumne 3 khayi, toh kitna hissa khaya?",
        en: "If a pizza has 12 slices and you ate 3, what fraction did you eat?",
      },
      hint: {
        hi: "सोचो, कुल 12 टुकड़े हैं और तुमने 3 खाए। कुल संख्या नीचे आती है।",
        roman: "Socho, kul 12 tukde hain aur tumne 3 khaye. Kul sankhya neeche aati hai.",
        en: "Think: there are 12 slices in total and you ate 3. The total goes at the bottom.",
      },
      expected: {
        kind: "fraction",
        num: 3,
        den: 12,
        acceptEquivalent: true,
      },
      wrong: [
        { match: { kind: "number", value: 15 }, misconception: "added-the-numbers" },
        { match: { kind: "number", value: 9 }, misconception: "subtracted-leftover-count" },
        { match: { kind: "number", value: 4 }, misconception: "divided-instead-of-fraction" },
        {
          match: { kind: "fraction", num: 12, den: 3, acceptEquivalent: false },
          misconception: "inverted-fraction",
        },
        { match: { kind: "number", value: 3 }, misconception: "gave-count-not-fraction" },
      ],
    },
  },
  reteach: [
    {
      visual: { type: "bar", parts: 8, lit: [0, 1], label: "2/8" },
      say: [
        {
          hi: "चलो चॉकलेट से देखते हैं। इस चॉकलेट में 8 टुकड़े हैं। तुमने 2 खाए।",
          roman: "Chalo chocolate se dekhte hain. Is chocolate mein 8 tukde hain. Tumne 2 khaye.",
          en: "Let us use a chocolate bar. It has 8 pieces. You ate 2.",
        },
        {
          hi: "पूरी चॉकलेट के 8 हिस्सों में से 2 हिस्से, यानी 2/8।",
          roman: "Poori chocolate ke 8 hisson mein se 2 hisse, yaani 2/8.",
          en: "That is 2 parts out of 8 equal parts, so 2/8.",
        },
      ],
      reask: {
        hi: "अब बताओ, 8 टुकड़ों में से 2 खाए, तो कितना हिस्सा?",
        roman: "Ab batao, 8 tukdon mein se 2 khaye, toh kitna hissa?",
        en: "Now tell me: 2 out of 8 pieces, what fraction?",
      },
    },
    {
      visual: { type: "numberline", divisions: 8, hopTo: 2, label: "2/8" },
      say: [
        {
          hi: "यह number line है, 0 से 1 तक। इसमें 8 छोटी छलाँगें हैं।",
          roman: "Yeh number line hai, 0 se 1 tak. Ismein 8 chhoti chhalangein hain.",
          en: "This is a number line from 0 to 1 with 8 small jumps.",
        },
        {
          hi: "2 छलाँग चले, तो हम 2/8 पर पहुँचे।",
          roman: "2 chhalang chale, toh hum 2/8 par pahunche.",
          en: "We made 2 jumps, so we reached 2/8.",
        },
      ],
      reask: {
        hi: "एक बार और: 8 में से 2, तो fraction क्या हुआ?",
        roman: "Ek baar aur: 8 mein se 2, toh fraction kya hua?",
        en: "One more time: 2 out of 8, what is the fraction?",
      },
    },
  ],
};

