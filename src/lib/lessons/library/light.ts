// lessons/library/light.ts — Lesson 2: Light, Shadow, Reflection (spec §9)
// TODO(hindi-review): verify natural Hindi phrasing for "परछाई" and "परावर्तन" in steps 3–5.

import type { Lesson } from "@/lib/types";

export const lightLesson: Lesson = {
  id: "light-v1",
  topicId: "light",
  source: "library",
  title: {
    hi: "प्रकाश और परछाई (Light)",
    roman: "Light (Roshni)",
    en: "Light",
  },
  steps: [
    {
      id: "light-step-1",
      visual: { type: "lightray", scene: "straight" },
      say: {
        hi: "टॉर्च से निकलने वाली light हमेशा सीधी रेखा में चलती है। यह कभी अपने आप मुड़ती नहीं।",
        roman: "Torch se nikalne wali light hamesha seedhi rekha mein chalti hai. Yeh kabhi apne aap mudti nahi.",
        en: "Light from a torch always travels in a straight line. It never bends on its own.",
      },
    },
    {
      id: "light-step-2",
      visual: { type: "lightray", scene: "shadow" },
      say: {
        hi: "अगर तुम टॉर्च और दीवार के बीच हाथ रखो, तो हाथ light को रोक लेता है।",
        roman: "Agar tum torch aur deewar ke beech haath rakho, toh haath light ko rok leta hai.",
        en: "If you place your hand between a torch and a wall, your hand blocks the light.",
      },
    },
    {
      id: "light-step-3",
      visual: { type: "lightray", scene: "shadow" },
      say: {
        // TODO(hindi-review): check "गहरा अंधेरा हिस्सा" vs "काला धब्बा"
        hi: "जहाँ light नहीं पहुँच पाती, वहाँ दीवार पर गहरा हिस्सा बनता है। इसे परछाई यानी shadow कहते हैं।",
        roman: "Jahan light nahi pahunch paati, wahan deewar par gehra hissa banta hai. Ise parchhai yaani shadow kehte hain.",
        en: "Where light cannot reach, a dark patch forms on the wall. This is called a shadow.",
      },
    },
    {
      id: "light-step-4",
      visual: { type: "lightray", scene: "mirror" },
      say: {
        hi: "जब light आईने यानी mirror से टकराती है, तो वह वापस लौट आती है। इसे reflection कहते हैं।",
        roman: "Jab light aaine yaani mirror se takrati hai, toh woh wapas laut aati hai. Ise reflection kehte hain.",
        en: "When light hits a mirror, it bounces back. This is called reflection.",
      },
    },
    {
      id: "light-step-5",
      visual: { type: "lightray", scene: "mirror" },
      say: {
        hi: "हम चीज़ों को तभी देख पाते हैं जब उन पर पड़ी light लौटकर हमारी आँखों में आती है।",
        roman: "Hum cheezon ko tabhi dekh paate hain jab un par padi light lautkar hamari aankhon mein aati hai.",
        en: "We see objects when light bounces off them and enters our eyes.",
      },
    },
  ],
  question: {
    ask: {
      hi: "अगर टॉर्च और दीवार के बीच तुम्हारा हाथ हो, तो दीवार पर क्या बनेगा?",
      roman: "Agar torch aur deewar ke beech tumhara haath ho, toh deewar par kya banega?",
      en: "If your hand is between a torch and a wall, what appears on the wall?",
    },
    hint: {
      hi: "जहाँ light रुक जाती है, वहाँ अँधेरा हिस्सा बनता है। उसे क्या कहते हैं?",
      roman: "Jahan light ruk jaati hai, wahan andhera hissa banta hai. Use kya kehte hain?",
      en: "Where light is blocked, a dark patch forms. What is it called?",
    },
    expected: {
      kind: "keywords",
      anyOf: ["parchhai", "shadow", "परछाई", "chhaya", "छाया"],
    },
    wrong: [
      {
        match: { kind: "keywords", anyOf: ["roshni", "light", "रोशनी", "prakash", "प्रकाश"] },
        misconception: "confused-light-with-shadow",
      },
    ],
    harder: {
      ask: {
        hi: "जब light किसी आईने से टकराकर वापस आती है, तो इसे क्या कहते हैं?",
        roman: "Jab light kisi aaine se takrakar wapas aati hai, toh ise kya kehte hain?",
        en: "When light bounces back off a mirror, what is this called?",
      },
      hint: {
        hi: "यह R से शुरू होता है, जैसे आईने में चेहरा दिखना।",
        roman: "Yeh R se shuru hota hai, jaise aaine mein chehra dikhna.",
        en: "It starts with R, like seeing your face in a mirror.",
      },
      expected: {
        kind: "keywords",
        anyOf: ["reflection", "paravartan", "परावर्तन", "रिफ्लेक्शन"],
      },
      wrong: [
        {
          match: { kind: "keywords", anyOf: ["parchhai", "shadow", "परछाई"] },
          misconception: "confused-reflection-with-shadow",
        },
      ],
    },
  },
  reteach: [
    {
      visual: { type: "leaf", show: ["sun"] },
      say: [
        {
          hi: "धूप में खड़े पेड़ को याद करो। पेड़ के पत्ते ऊपर से आने वाली धूप को रोक लेते हैं।",
          roman: "Dhoop mein khade ped ko yaad karo. Ped ke patte upar se aane wali dhoop ko rok lete hain.",
          en: "Think of a tree in the sun. Its leaves block the sunlight from above.",
        },
        {
          hi: "पेड़ के नीचे जो ठंडा अँधेरा हिस्सा बनता है, वही परछाई यानी shadow है।",
          roman: "Ped ke neeche jo thanda andhera hissa banta hai, wahi parchhai yaani shadow hai.",
          en: "The dark cool patch under the tree is its shadow.",
        },
      ],
      reask: {
        hi: "अब बताओ, हाथ रोशनी रोक दे तो दीवार पर क्या बनेगा?",
        roman: "Ab batao, haath roshni rok de toh deewar par kya banega?",
        en: "Now tell me: when your hand blocks the light, what forms on the wall?",
      },
    },
    {
      visual: { type: "orbit", focus: "earth", labels: false },
      say: [
        {
          hi: "धरती के जिस हिस्से पर सूरज की रोशनी नहीं पड़ती, वहाँ रात यानी बड़ी परछाई होती है।",
          roman: "Dharti ke jis hisse par suraj ki roshni nahi padti, wahan raat yaani badi parchhai hoti hai.",
          en: "On the side of Earth where sunlight is blocked, there is a big shadow called night.",
        },
        {
          hi: "इसी तरह टॉर्च के आगे हाथ रखने पर रोशनी रुकती है और shadow बनती है।",
          roman: "Isi tarah torch ke aage haath rakhne par roshni rukti hai aur shadow banti hai.",
          en: "In the same way, a hand in front of a torch blocks light and makes a shadow.",
        },
      ],
      reask: {
        hi: "एक बार और: दीवार पर बनने वाले अँधेरे हिस्से को क्या कहते हैं?",
        roman: "Ek baar aur: deewar par banne wale andhere hisse ko kya kehte hain?",
        en: "One more time: what do we call the dark patch on the wall?",
      },
    },
  ],
};

