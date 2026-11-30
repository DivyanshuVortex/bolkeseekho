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
  /** True for short 1-word answers (yes/no/commands) so Chrome settles rapidly. */
  singleUtterance?: boolean;
  /** Optional abort signal so the effect runner can stop Chrome STT immediately on cleanup. */
  signal?: AbortSignal;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type SpeechRecognitionCtor = new () => SpeechRecognition;

/** Track when the last SpeechRecognition.abort() ran so Chrome can release the mic before next start(). */
let _lastAbortMs = 0;

function getSpeechRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as SpeechRecognitionCtor | null;
}

function localeFor(lang: Lang, flipped = false): string {
  const primary = lang === "en" ? "en-IN" : "hi-IN";
  if (!flipped) return primary;
  return primary === "hi-IN" ? "en-IN" : "hi-IN";
}

function pickBestAlt(result: SpeechRecognitionResult): SpeechRecognitionAlternative | undefined {
  let best = result[0];
  let bestConf = best?.confidence ?? 0;
  for (let j = 1; j < result.length; j++) {
    const candidate = result[j];
    if (candidate && candidate.confidence > bestConf) {
      best = candidate;
      bestConf = candidate.confidence;
    }
  }
  return best;
}

// ---------------------------------------------------------------------------
// listen() — single turn
// ---------------------------------------------------------------------------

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
    recognition.maxAlternatives = 5;
    recognition.continuous = !opts.singleUtterance;

    const startedAt = Date.now();
    const maxWaitMs = opts.timeoutMs ?? NO_SPEECH_MS;
    let finished = false;
    let restarting = false;
    let watchdog: ReturnType<typeof setTimeout> | null = null;
    let finalSettleTimer: ReturnType<typeof setTimeout> | null = null;
    let postSpeechTimer: ReturnType<typeof setTimeout> | null = null;
    let restartTimer: ReturnType<typeof setTimeout> | null = null;
    let gotInterim = false;
    let lastTranscript = "";
    let lastAlternatives: Alternative[] = [];

    const clearTimers = () => {
      if (watchdog) clearTimeout(watchdog);
      if (finalSettleTimer) clearTimeout(finalSettleTimer);
      if (postSpeechTimer) clearTimeout(postSpeechTimer);
      if (restartTimer) clearTimeout(restartTimer);
    };

    const done = (result: ListenResult) => {
      if (finished) return;
      finished = true;
      clearTimers();
      opts.signal?.removeEventListener("abort", onAbortSignal);
      try {
        _lastAbortMs = Date.now();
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

    const startWatchdog = () => {
      if (watchdog) clearTimeout(watchdog);
      watchdog = setTimeout(() => {
        if (!gotInterim) {
          done({ kind: "silence" });
        }
      }, maxWaitMs);
    };

    const resetPostSpeechTimer = () => {
      if (postSpeechTimer) clearTimeout(postSpeechTimer);
      postSpeechTimer = setTimeout(() => {
        if (lastTranscript.trim()) {
          done({
            kind: "transcript",
            transcript: lastTranscript.trim(),
            alternatives:
              lastAlternatives.length > 0
                ? lastAlternatives
                : [{ transcript: lastTranscript.trim(), confidence: 0 }],
          });
        }
      }, 1350);
    };

    recognition.onstart = () => {
      restarting = false;
      if (!gotInterim) startWatchdog();
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      if (!gotInterim) {
        gotInterim = true;
        if (watchdog) clearTimeout(watchdog);
      }

      // Collect confidence-weighted full transcript from index 0
      const parts: string[] = [];
      let allFinal = event.results.length > 0;
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        if (!result) continue;
        if (!result.isFinal) allFinal = false;
        const best = pickBestAlt(result);
        const seg = best?.transcript.trim();
        if (seg) parts.push(seg);
      }

      const combined = parts.join(" ").replace(/\s+/g, " ").trim();
      if (combined) {
        lastTranscript = combined;
        opts.onInterim?.(lastTranscript);
        resetPostSpeechTimer();
      }

      const lastResult = event.results[event.results.length - 1];
      if (lastResult) {
        const alts: Alternative[] = [];
        for (let i = 0; i < lastResult.length; i++) {
          const alt = lastResult[i];
          if (alt) {
            alts.push({
              transcript: alt.transcript,
              confidence: alt.confidence,
            });
          }
        }
        // Sort hypotheses by descending confidence when available
        alts.sort((a, b) => b.confidence - a.confidence);
        if (alts.length > 0) lastAlternatives = alts;

        if (finalSettleTimer) {
          clearTimeout(finalSettleTimer);
          finalSettleTimer = null;
        }

        if (allFinal && (combined || lastAlternatives[0]?.transcript)) {
          const finalText = combined || lastAlternatives[0]!.transcript.trim();
          const settleMs = opts.singleUtterance ? 220 : 600;
          finalSettleTimer = setTimeout(() => {
            done({
              kind: "transcript",
              transcript: finalText,
              alternatives:
                lastAlternatives.length > 0
                  ? lastAlternatives
                  : [{ transcript: finalText, confidence: 0 }],
            });
          }, settleMs);
        }
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      const e = event.error;
      if (e === "no-speech") {
        if (lastTranscript.trim()) {
          done({
            kind: "transcript",
            transcript: lastTranscript.trim(),
            alternatives: lastAlternatives,
          });
        } else if (!opts.singleUtterance && Date.now() - startedAt < maxWaitMs - 900) {
          // Chrome threw early no-speech before watchdog elapsed: allow smooth restart
          restarting = true;
        } else {
          done({ kind: "silence" });
        }
      } else if (e === "audio-capture" || e === "not-allowed" || e === "service-not-allowed") {
        done({ kind: "no-mic", error: e });
      } else if (e === "network") {
        done({ kind: "network-error", error: e });
      } else if (e === "aborted") {
        done({ kind: "silence" });
      } else if (e === "language-not-supported") {
        done({ kind: "error", error: "language-not-supported" });
      } else {
        done({ kind: "error", error: e });
      }
    };

    recognition.onend = () => {
      if (finished) return;
      if (lastTranscript.trim()) {
        done({
          kind: "transcript",
          transcript: lastTranscript.trim(),
          alternatives:
            lastAlternatives.length > 0
              ? lastAlternatives
              : [{ transcript: lastTranscript.trim(), confidence: 0 }],
        });
      } else if (restarting && Date.now() - startedAt < maxWaitMs - 600) {
        restarting = false;
        restartTimer = setTimeout(() => {
          if (!finished) startNow(false);
        }, 80);
      } else {
        done({ kind: "silence" });
      }
    };

    const startNow = (retried = false) => {
      if (finished) return;
      try {
        recognition.start();
      } catch (err) {
        if (!retried) {
          setTimeout(() => startNow(true), 100);
        } else {
          done({ kind: "error", error: String(err) });
        }
      }
    };

    const sinceAbort = Date.now() - _lastAbortMs;
    if (sinceAbort < 60) {
      setTimeout(() => startNow(false), 60 - sinceAbort);
    } else {
      startNow(false);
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
  recognition.continuous = true;

  let aborted = false;
  let fatalError = false;
  let segmentStart = 0;
  let lastCombined = "";
  let lastAlternatives: Alternative[] = [];
  let finalizeTimer: ReturnType<typeof setTimeout> | null = null;
  let restartTimer: ReturnType<typeof setTimeout> | null = null;

  const clearTimers = () => {
    if (finalizeTimer) {
      clearTimeout(finalizeTimer);
      finalizeTimer = null;
    }
    if (restartTimer) {
      clearTimeout(restartTimer);
      restartTimer = null;
    }
  };

  const flushFinal = (nextStart: number) => {
    const text = lastCombined.trim();
    segmentStart = nextStart;
    lastCombined = "";
    const alts =
      lastAlternatives.length > 0
        ? lastAlternatives
        : text
          ? [{ transcript: text, confidence: 0 }]
          : [];
    lastAlternatives = [];
    if (finalizeTimer) {
      clearTimeout(finalizeTimer);
      finalizeTimer = null;
    }
    if (text && !aborted) {
      cb.onFinal({
        kind: "transcript",
        transcript: text,
        alternatives: alts,
      });
    }
  };

  recognition.onresult = (event: SpeechRecognitionEvent) => {
    const parts: string[] = [];
    let allFinal = event.results.length > segmentStart;
    let latestAlts: Alternative[] = [];

    for (let i = segmentStart; i < event.results.length; i++) {
      const result = event.results[i];
      if (!result) continue;
      const alt = result[0];
      if (!alt) continue;

      const t = alt.transcript.trim();
      if (t) parts.push(t);
      if (!result.isFinal) allFinal = false;

      if (i === event.results.length - 1) {
        latestAlts = [];
        for (let j = 0; j < result.length; j++) {
          const a = result[j];
          if (a) latestAlts.push({ transcript: a.transcript, confidence: a.confidence });
        }
      }
    }

    const combined = parts.join(" ").trim();
    if (!combined) return;

    lastCombined = combined;
    lastAlternatives = latestAlts;
    cb.onInterim(combined);

    if (finalizeTimer) {
      clearTimeout(finalizeTimer);
      finalizeTimer = null;
    }

    if (allFinal) {
      // Wait briefly in case Chrome splits a phrase across consecutive final chunks
      const nextIdx = event.results.length;
      finalizeTimer = setTimeout(() => flushFinal(nextIdx), 450);
    } else {
      // Fallback if Chrome keeps delivering interim without marking isFinal
      const nextIdx = event.results.length;
      finalizeTimer = setTimeout(() => flushFinal(nextIdx), 1800);
    }
  };

  recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
    if (event.error === "aborted" || event.error === "no-speech") {
      // Normal during TTS playback when child listens quietly or TTS yields;
      // must NOT trigger BARGE_IN_ERROR or disable full-duplex barge-in.
      return;
    }
    if (
      event.error === "not-allowed" ||
      event.error === "service-not-allowed" ||
      event.error === "audio-capture"
    ) {
      fatalError = true;
    }
    cb.onFinal({ kind: "error", error: event.error });
  };

  recognition.onend = () => {
    if (lastCombined.trim() && !aborted) {
      flushFinal(0);
    } else {
      segmentStart = 0;
    }
    if (!aborted && !fatalError) {
      restartTimer = setTimeout(() => {
        if (aborted || fatalError) return;
        try {
          recognition.start();
        } catch {
          // ignore InvalidStateError if already restarting
        }
      }, 150);
    }
  };

  const sinceAbort = Date.now() - _lastAbortMs;
  const startTimer = setTimeout(
    () => {
      if (aborted) return;
      try {
        recognition.start();
      } catch {
        // ignore
      }
    },
    sinceAbort < 120 ? 120 - sinceAbort : 0
  );

  return () => {
    aborted = true;
    clearTimeout(startTimer);
    clearTimers();
    try {
      _lastAbortMs = Date.now();
      recognition.abort();
    } catch {
      // ignore
    }
  };
}
