// voice/support.ts — capability detection (spec §6.1)
// This module runs in the browser only. Never import from server-side code.

import type { Capabilities } from "@/lib/types";
import type { Lang } from "@/lib/types";

/** Preferred voice locales per language. */
const VOICE_PREFS: Record<Lang, string[]> = {
  hi: ["hi-IN"],
  hinglish: ["hi-IN"],
  en: ["en-IN", "en-GB", "en-US"],
};

/**
 * Wait for the browser's voice list to load.
 * Chrome fires voiceschanged asynchronously; we need to wait for it.
 * Times out after 1.5 s and returns whatever voices are available.
 */
function waitForVoices(timeoutMs = 600): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    const voices = speechSynthesis.getVoices();
    if (voices.length > 0) {
      resolve(voices);
      return;
    }
    const handler = () => {
      clearTimeout(timer);
      resolve(speechSynthesis.getVoices());
    };
    speechSynthesis.addEventListener("voiceschanged", handler, { once: true });
    // Fallback: resolve after timeout even if voiceschanged never fires
    const timer = setTimeout(() => {
      speechSynthesis.removeEventListener("voiceschanged", handler);
      resolve(speechSynthesis.getVoices());
    }, timeoutMs);
  });
}

/** Pick the best voice for a language from the available voices. */
export function pickVoice(
  voices: SpeechSynthesisVoice[],
  lang: Lang
): SpeechSynthesisVoice | undefined {
  const prefs = VOICE_PREFS[lang];
  for (const pref of prefs) {
    const matches = voices.filter(
      (v) => v.lang === pref || v.lang.startsWith(pref.split("-")[0]!)
    );
    if (matches.length === 0) continue;

    // Prefer exact locale & Google/natural voices first, avoid novelty eSpeak variants like "+Alicia"
    const exactNonVariant = matches.find(
      (v) => v.lang === pref && !v.name.includes("+")
    );
    if (exactNonVariant) return exactNonVariant;

    const exact = matches.find((v) => v.lang === pref);
    if (exact) return exact;

    const cleanPrefix = matches.find((v) => !v.name.includes("+"));
    if (cleanPrefix) return cleanPrefix;

    return matches[0];
  }
  return undefined;
}

/** Detect all capabilities once at app boot. */
export async function detectCapabilities(lang: Lang): Promise<Capabilities> {
  // Speech recognition support (Chrome only; accessed via any to bypass strict window type)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = typeof window !== "undefined" ? (window as any) : null;
  const hasSTT = !!(w && (w.SpeechRecognition || w.webkitSpeechRecognition));

  // TTS support
  const hasTTS = typeof window !== "undefined" && "speechSynthesis" in window;

  // Secure context (localhost counts; plain LAN IP does not)
  const isSecure =
    typeof window !== "undefined" && window.isSecureContext === true;

  let ttsMode: "voice" | "captions-only" = "captions-only";
  let voiceName: string | undefined;

  if (hasTTS) {
    const voices = await waitForVoices();
    const voice = pickVoice(voices, lang);
    if (voice) {
      ttsMode = "voice";
      voiceName = voice.name;
    }
    // On Linux Chrome, getVoices() often returns [] even after voiceschanged.
    // We fall back to captions-only and show a note, as per spec §6.2.
  }

  const sttLocale = lang === "en" ? "en-IN" : "hi-IN";

  return { hasSTT, hasTTS, isSecure, ttsMode, sttLocale, voiceName };
}
