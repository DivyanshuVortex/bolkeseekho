// BolKeSeekho — Hinglish language pack (Roman script, same content as hi)
// Speech uses the hi (Devanagari) text since hi-IN voices pronounce it better.
import { hi } from "@/lib/i18n/packs/hi";
import type { Strings } from "@/lib/i18n/strings";

// Hinglish pack shares all Devanagari speech text with hi,
// and uses Roman UI labels for buttons.
export const hinglish: Strings = {
  ...hi,
  ui: {
    chooseLang: "Apni bhasha chuno",
    tapToSpeak: "Bolne ke liye dabao",
    listening: "Sun raha hoon...",
    speaking: "Bol raha hoon...",
    thinking: "Soch raha hoon...",
    blocked: "Mic band hai",
    ruko: "Ruko",
    phirSe: "Phir se",
    aage: "Aage",
    play: "Chalu karo",
    tryAgain: "Phir se koshish karo",
    goSlower: "Dheere chalo",
    comeBackLater: "Baad mein aao",
    harderQuestion: "Thoda mushkil sawal",
    newTopic: "Naya topic",
    chooseTopic: "Koi topic chuno",
    typePlaceholder: "Yahan likhkar bhi pooch sakte ho...",
    send: "Bhejo",
    askDoubt: "Sawal Poocho",
    askDoubtPrompt: "Is tasveer ke baare mein kuch bhi poochho! Jaise: kaun bada ya chhota hai?",
    backToLesson: "Lesson par wapas",
    askPlaceholder: "Koi bhi cross-question poochho (e.g. sabse bada kaunsa hai?)",
    dragHint3d: "3D ghoomane ke liye drag karo",
    aiLabel: "AI",
    offlineLabel: "Offline",
    insecureContextHelp: "Mic ke liye localhost ya https par kholo.",
    tapAndSpeakNote: "Tap aur bolo!",
    typeFieldLabel: "Topic likho",
    askFieldLabel: "Sawal likho",
    keyFactsTitle: "Zaroori baatein (kisi bhi point par dabakar poochho)",
    tapToInterrupt: "Bol raha hoon — bolne ke liye mic dabao",
    no3dModelTitle: "Iska 3D model abhi available nahi hai",
    no3dModelBody:
      'Abhi "{topic}" ke liye 3D model nahi ban paaya. Mic dabakar dobara poochho ya neeche se doosra topic chuno.',
    cancelBuild: "Cancel",
    topicsLearnedOne: "1 topic seekha",
    topicsLearnedMany: "{n} topics seekhe",
    micSteps: [
      "1. Upar address bar mein lock (🔒) ya mic icon dabao",
      "2. Microphone ko 'Allow' chuno",
      "3. Neeche 'Phir se koshish karo' dabao",
    ],
    buildStages: [
      "Topic ko gehrai se samajh rahe hain...",
      "Interactive 3D model design ho raha hai...",
      "2D diagram aur labels taiyaar ho rahe hain...",
      "Aasaan examples aur sawal ban rahe hain...",
    ],
  },
};

