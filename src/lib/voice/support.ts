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
function waitForVoices(timeoutMs = 1500): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    const voices = speechSynthesis.getVoices();
    if (voices.length > 0) {
      resolve(voices);
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    const handler = () => {
      clearTimeout(timer);
      resolve(speechSynthesis.getVoices());
    };
    speechSynthesis.addEventListener("voiceschanged", handler, { once: true });
    // Fallback: resolve after timeout even if voiceschanged never fires
    timer = setTimeout(() => {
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
    // Exact locale match first
    const exact = voices.find((v) => v.lang === pref);
    if (exact) return exact;
    // Prefix match (e.g. "hi" matches "hi-IN-Standard-A")
    const prefix = voices.find((v) =>
      v.lang.startsWith(pref.split("-")[0]!)
    );
    if (prefix) return prefix;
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
