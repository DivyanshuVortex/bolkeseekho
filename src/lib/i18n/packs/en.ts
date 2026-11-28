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
    en: "Shall we try a slightly harder question, or a new topic?",
  },
  gracefulExit: {
    en: "That is okay, this one is a bit tricky. We can go slower, or come back later.",
  },
  offTopicSteer: {
    en: "That does not sound like schoolwork. Let us learn something!",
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
};
