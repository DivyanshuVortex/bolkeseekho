// BolKeSeekho — English language pack
import type { Strings } from "@/lib/i18n/strings";

export const en: Strings = {
  greeting: {
    en: "Hello, what would you like to learn today?",
  },
  confirmStruggling: {
    en: "Okay, you are finding {topic} difficult, right?",
  },
  confirmCurious: {
    en: "Okay, you want to learn about {topic}, right?",
  },
  confirmNo: {
    en: "No problem, please say it again.",
  },
  notHeard: {
    en: "I could not hear you properly, please come a little closer.",
  },
  thinkingPause: {
    en: "No problem, take your time. Do you want a hint?",
  },
  wrongReteach: {
    en: "Good try! Let us look at it another way.",
  },
  correct: [
    { en: "Well done! That is correct!" },
    { en: "Excellent! Absolutely right!" },
    { en: "Wonderful! You got it right!" },
  ],
  retry: [
    { en: "Good try! Let us look at it another way." },
    { en: "Nice try! Let us understand it differently." },
    { en: "Great effort! Let us try a different approach." },
  ],
  offerAfterCorrect: {
    en: "Lesson complete! Ask any question about this visual, or pick a new topic.",
  },
  gracefulExit: {
    en: "That is okay, this one is a bit tricky. We can go slower, or come back later.",
  },
  offTopicSteer: {
    en: "That does not sound like schoolwork. Let us learn something!",
  },
  selfHarmHelp: {
    en: "If you are hurting or upset, please talk to a trusted grown-up like a parent or teacher. You can also call CHILDLINE at 1098.",
  },
  aiNotSetNote: {
    en: "AI lessons are off because the key is not set. Pick a topic below!",
  },
  buildingLesson: {
    en: "One moment, getting your lesson ready.",
  },
  pictureFallback: {
    en: "Okay, just tap a picture.",
  },
  micPermissionDenied: {
    en: "The microphone is blocked. Tap the mic or lock icon near the address bar, choose Allow, then reload the page.",
  },
  unsupportedBrowser: {
    en: "This app works in Chrome. Please open Chrome.",
  },
  checkInternet: {
    en: "Please check your internet and try again.",
  },
  soundUnavailable: {
    en: "Sound is not available on this device.",
  },
  haaYaNahi: {
    en: "Yes or no?",
  },
  ui: {
    chooseLang: "Choose your language",
    tapToSpeak: "Tap to speak",
    listening: "Listening...",
    speaking: "Speaking...",
    thinking: "Thinking...",
    blocked: "Mic blocked",
    ruko: "Pause",
    phirSe: "Repeat",
    aage: "Next",
    play: "Resume",
    tryAgain: "Try again",
    goSlower: "Go slower",
    comeBackLater: "Come back later",
    harderQuestion: "Harder question",
    newTopic: "New topic",
    chooseTopic: "Pick a topic",
    typePlaceholder: "Or type your message here...",
    send: "Send",
    askDoubt: "Ask Doubt",
    askDoubtPrompt: "Ask anything about this visual! E.g. which is bigger or smaller?",
    backToLesson: "Back to lesson",
    askPlaceholder: "Ask any follow-up question (e.g. which is biggest?)",
    dragHint3d: "Drag to rotate 3D",
    aiLabel: "AI",
    offlineLabel: "Offline",
    insecureContextHelp: "Open on localhost or https to use the microphone.",
    tapAndSpeakNote: "Tap and speak!",
    typeFieldLabel: "Type topic",
    askFieldLabel: "Ask question",
    keyFactsTitle: "Key Facts (Tap any to ask deeper)",
    tapToInterrupt: "Speaking — tap mic to ask",
    no3dModelTitle: "No 3D model for this yet",
    no3dModelBody:
      'We could not generate an interactive 3D visual for "{topic}" right now. Try asking in your own words or pick another topic below.',
    cancelBuild: "Cancel",
    topicsLearnedOne: "1 topic learned",
    topicsLearnedMany: "{n} topics learned",
    micSteps: [
      "1. Tap the lock (🔒) or mic icon in the address bar",
      "2. Set Microphone to 'Allow'",
      "3. Tap 'Try again' below",
    ],
    buildStages: [
      "Understanding your topic in depth...",
      "Designing the 3D interactive model...",
      "Drawing labeled 2D diagrams...",
      "Preparing examples & check-in questions...",
    ],
  },
};

