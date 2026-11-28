// voice/stt.ts — Speech recognition adapter (spec §6.3)
// Browser only. Never import in server components.

import { NO_SPEECH_MS } from "@/lib/constants";
import type { Lang } from "@/lib/types";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ListenResultKind =
  | "transcript"
  | "silence"
  | "error"
  | "no-mic"
  | "network-error"
  | "unsupported";

export interface Alternative {
  transcript: string;
  confidence: number;
}

export interface ListenResult {
  kind: ListenResultKind;
  transcript?: string;
  alternatives?: Alternative[];
  error?: string;
}

export interface ListenOptions {
  lang: Lang;
  onInterim?: (text: string) => void;
  /** If set, flip the locale on retry (hi-IN → en-IN, en-IN → hi-IN). */
  flippedLocale?: boolean;
  /** Override silence watchdog timeout in ms (defaults to NO_SPEECH_MS). */
  timeoutMs?: number;
  /** Optional abort signal so the effect runner can stop Chrome STT immediately on cleanup. */
  signal?: AbortSignal;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// Chrome's Speech Recognition constructor — accessed via the window to avoid
// TS "not defined at module scope" errors (the global is browser-only).
type SpeechRecognitionCtor = new () => SpeechRecognition;

function getSpeechRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as SpeechRecognitionCtor | null;
}

function localeFor(lang: Lang, flipped = false): string {
  const primary = lang === "en" ? "en-IN" : "hi-IN";
  if (!flipped) return primary;
  // Flip: hi-IN ↔ en-IN (helps children who speak mostly the other language)
  return primary === "hi-IN" ? "en-IN" : "hi-IN";
}

// ---------------------------------------------------------------------------
// listen() — single turn
// ---------------------------------------------------------------------------

/**
 * Listen for one turn.
 * Returns the best transcript across all alternatives, or a silence/error result.
 *
 * Notes:
 *  - Chrome often reports confidence=0 for interim and sometimes final results on Android.
 *    Treat 0 as unknown, never as "low confidence".
 *  - We score all 3 alternatives; the caller picks the best NLU score.
 *  - We never trust Chrome's own timeout; we maintain our own NO_SPEECH_MS watchdog.
 *  - Android plays a beep each time recognition starts; this cannot be suppressed.
 */
export function listen(opts: ListenOptions): Promise<ListenResult> {
  return new Promise((resolve) => {
    const SpeechRecognition = getSpeechRecognition();
    if (!SpeechRecognition) {
      resolve({ kind: "unsupported" });
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = localeFor(opts.lang, opts.flippedLocale);
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;
    recognition.continuous = false;

    let finished = false;
    let watchdog: ReturnType<typeof setTimeout> | null = null;
    let gotInterim = false;

    const done = (result: ListenResult) => {
      if (finished) return;
      finished = true;
      if (watchdog) clearTimeout(watchdog);
      opts.signal?.removeEventListener("abort", onAbortSignal);
      try {
        recognition.abort();
      } catch {
        // ignore
      }
      resolve(result);
    };

    const onAbortSignal = () => {
      done({ kind: "silence" });
    };
    if (opts.signal?.aborted) {
      done({ kind: "silence" });
      return;
    }
    opts.signal?.addEventListener("abort", onAbortSignal, { once: true });

    // Own watchdog: if no interim result within timeoutMs, treat as silence.
    // Chrome's built-in timeout is inconsistent across devices.
    const startWatchdog = () => {
      watchdog = setTimeout(() => {
        if (!gotInterim) {
          done({ kind: "silence" });
        }
      }, opts.timeoutMs ?? NO_SPEECH_MS);
    };

    recognition.onstart = () => {
      startWatchdog();
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      // Reset watchdog on first interim result
      if (!gotInterim) {
        gotInterim = true;
        if (watchdog) clearTimeout(watchdog);
      }

      // Collect interim text for live display
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (!result) continue;
        const alt = result[0];
        if (alt) {
          if (!result.isFinal) {
            interim += alt.transcript;
          }
        }
      }
      if (interim && opts.onInterim) opts.onInterim(interim);

      // Final result
      const lastResult = event.results[event.results.length - 1];
      if (lastResult?.isFinal) {
        const alternatives: Alternative[] = [];
        for (let i = 0; i < lastResult.length; i++) {
          const alt = lastResult[i];
          if (alt) {
            alternatives.push({
              transcript: alt.transcript,
              // Chrome often returns 0 for confidence; treat as unknown (not low)
              confidence: alt.confidence,
            });
          }
        }
        const best = alternatives[0]?.transcript ?? "";
        done({ kind: "transcript", transcript: best, alternatives });
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      const e = event.error;
      if (e === "no-speech") {
        done({ kind: "silence" });
      } else if (e === "audio-capture" || e === "not-allowed" || e === "service-not-allowed") {
        done({ kind: "no-mic", error: e });
      } else if (e === "network") {
        done({ kind: "network-error", error: e });
      } else if (e === "aborted") {
        // We caused this abort — ignore
        done({ kind: "silence" });
      } else if (e === "language-not-supported") {
        // Flip locale and try again implicitly via error result
        done({ kind: "error", error: "language-not-supported" });
      } else {
        done({ kind: "error", error: e });
      }
    };

    recognition.onend = () => {
      // If we haven't resolved yet (no result, no error), treat as silence
      done({ kind: "silence" });
    };

    try {
      recognition.start();
    } catch (err) {
      done({ kind: "error", error: String(err) });
    }
  });
}

// ---------------------------------------------------------------------------
// startBargeIn() — interrupt mode
// ---------------------------------------------------------------------------

export interface BargeInCallback {
  onInterim: (text: string) => void;
  onFinal: (result: ListenResult) => void;
}

/**
 * Start continuous recognition for interrupt detection (full-duplex mode).
 * Returns an abort function.
 *
 * We create a fresh recognition object (spec §6.3: always abort on cleanup).
 */
export function startBargeIn(
  lang: Lang,
  cb: BargeInCallback
): () => void {
  const SpeechRecognition = getSpeechRecognition();
  if (!SpeechRecognition) return () => {};

  const recognition = new SpeechRecognition();
  recognition.lang = localeFor(lang);
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;
  recognition.continuous = true; // keep running for barge-in

  let aborted = false;

  recognition.onresult = (event: SpeechRecognitionEvent) => {
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      if (!result) continue;
      const alt = result[0];
      if (!alt) continue;

      if (!result.isFinal) {
        cb.onInterim(alt.transcript);
      } else {
        const alternatives: Alternative[] = [];
        for (let j = 0; j < result.length; j++) {
          const a = result[j];
          if (a) alternatives.push({ transcript: a.transcript, confidence: a.confidence });
        }
        cb.onFinal({
          kind: "transcript",
          transcript: alt.transcript,
          alternatives,
        });
      }
    }
  };

  recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
    if (event.error === "aborted" && aborted) return; // we caused it
    cb.onFinal({ kind: "error", error: event.error });
  };

  recognition.onend = () => {
    // Restart unless we aborted intentionally (continuous mode on Chrome may auto-stop)
    if (!aborted) {
      try {
        recognition.start();
      } catch {
        // ignore
      }
    }
  };

  try {
    recognition.start();
  } catch {
    // ignore
  }

  return () => {
    aborted = true;
    try {
      recognition.abort();
    } catch {
      // ignore
    }
  };
}
