// voice/tts.ts — Text-to-speech adapter (spec §6.2)
// This module must only run in the browser.

import {
  TTS_RATE,
  TTS_PITCH,
  TTS_WATCHDOG_EXTRA_MS,
  TTS_MS_PER_CHAR,
  CAPTIONS_MIN_MS,
  CAPTIONS_MS_PER_CHAR,
} from "@/lib/constants";
import type { Lang } from "@/lib/types";
import { pickVoice } from "@/lib/voice/support";

// ---------------------------------------------------------------------------
// Internal state
// ---------------------------------------------------------------------------

/** Whether the first user tap (or successful autoplay) has unlocked audio. */
let _userGestureReceived = false;
let _ttsMode: "voice" | "captions-only" = "captions-only";
let _muted = false;
let _lang: Lang = "hi";
let _cancelled = false;
let _lastCancelMs = 0;
let _cancelSleep: (() => void) | null = null;
let _voicesListenerAttached = false;

function sleepCancelable(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      if (_cancelSleep === finish) _cancelSleep = null;
      resolve();
    };
    _cancelSleep = finish;
    const timer = setTimeout(finish, ms);
  });
}

export function setTtsMode(mode: "voice" | "captions-only"): void {
  _ttsMode = mode;
}

export function setTtsMuted(muted: boolean): void {
  _muted = muted;
  if (muted) {
    cancel();
  }
}

export function isTtsMuted(): boolean {
  return _muted;
}

export function setTtsLang(lang: Lang): void {
  _lang = lang;
}

/** Call this once after the first user gesture (tap). */
export function notifyUserGesture(): void {
  _userGestureReceived = true;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Split text into chunks at sentence boundaries (danda ।, full stop, question mark).
 * Chrome bug: utterances longer than ~15 s stop silently.
 * We split and speak each chunk in sequence.
 */
export function splitSentences(text: string): string[] {
  const parts = text.split(/(?<=[।.?!])\s+/);
  const chunks: string[] = [];
  for (const raw of parts) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    if (trimmed.length <= 160) {
      chunks.push(trimmed);
      continue;
    }
    const subParts = trimmed.split(/(?<=[,;:])\s+/);
    let buf = "";
    for (const sub of subParts) {
      if (buf && buf.length + sub.length + 1 > 160) {
        chunks.push(buf.trim());
        buf = sub;
      } else {
        buf = buf ? `${buf} ${sub}` : sub;
      }
    }
    if (buf.trim()) chunks.push(buf.trim());
  }
  return chunks;
}

/** Estimated TTS duration in ms (used for watchdog). */
function estimateDuration(text: string): number {
  return Math.max(2500, text.length * TTS_MS_PER_CHAR);
}

/** Pick the voice for the current language from the browser's voice list. */
function getVoice(): SpeechSynthesisVoice | undefined {
  if (typeof speechSynthesis === "undefined") return undefined;
  if (!_voicesListenerAttached) {
    _voicesListenerAttached = true;
    try {
      speechSynthesis.addEventListener("voiceschanged", () => {
        speechSynthesis.getVoices();
      });
    } catch {
      // ignore
    }
  }
  const voices = speechSynthesis.getVoices();
  return pickVoice(voices, _lang);
}

// ---------------------------------------------------------------------------
// Core speak
// ---------------------------------------------------------------------------

function isFirefoxBrowser(): boolean {
  return typeof navigator !== "undefined" && /firefox/i.test(navigator.userAgent);
}

/** Speak a single utterance chunk. Returns a promise that resolves on end/cancel. */
function speakChunk(
  text: string,
  rate: number,
  usePickedVoice = true
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (_cancelled) {
      resolve();
      return;
    }

    const firefox = isFirefoxBrowser();

    const startSpeech = () => {
      if (_cancelled) {
        resolve();
        return;
      }

      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = rate;
      utter.pitch = TTS_PITCH;
      utter.lang = _lang === "en" ? "en-IN" : "hi-IN";

      if (usePickedVoice) {
        const voice = getVoice();
        if (voice) utter.voice = voice;
      }

      let started = false;
      const cleanup = () => {
        clearTimeout(startWatchdog);
        clearTimeout(watchdog);
      };

      utter.onstart = () => {
        started = true;
        clearTimeout(startWatchdog);
      };

      utter.onend = () => {
        cleanup();
        resolve();
      };

      // Chrome/Firefox fires 'interrupted' or 'canceled' when we cancel mid-speech — treat as resolved.
      utter.onerror = (e) => {
        cleanup();
        if (e.error === "interrupted" || e.error === "canceled") {
          resolve();
        } else if (usePickedVoice) {
          // On Linux browsers, some picked cloud/dispatcher voices fail; retry once with default voice.
          speakChunk(text, rate, false).then(resolve, reject);
        } else {
          reject(new Error(`TTS error: ${e.error}`));
        }
      };

      const estimated = estimateDuration(text);
      // If speech-dispatcher/Firefox never starts speaking within 1.8s, don't hang for the full duration.
      const startWatchdog = setTimeout(() => {
        if (!started && !_cancelled) {
          cleanup();
          if (typeof speechSynthesis !== "undefined" && (speechSynthesis.speaking || speechSynthesis.pending)) {
            _lastCancelMs = Date.now();
            speechSynthesis.cancel();
          }
          resolve();
        }
      }, 1800);

      const watchdog = setTimeout(() => {
        cleanup();
        if (typeof speechSynthesis !== "undefined" && (speechSynthesis.speaking || speechSynthesis.pending)) {
          _lastCancelMs = Date.now();
          speechSynthesis.cancel();
        }
        resolve();
      }, estimated + TTS_WATCHDOG_EXTRA_MS);

      speechSynthesis.speak(utter);
    };

    // Chrome/Firefox speech-dispatcher bug: calling speak() right after cancel()
    // frequently swallows or stalls the new utterance. Wait 70ms (120ms on Firefox).
    const settleMs = firefox ? 120 : 70;
    const sinceCancel = Date.now() - _lastCancelMs;
    if (sinceCancel < settleMs) {
      setTimeout(startSpeech, settleMs - sinceCancel);
    } else {
      startSpeech();
    }
  });
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export interface SpeakOptions {
  /** If true, speak even if _userGestureReceived is false (attempt, then fall back). */
  force?: boolean;
  /** Override speech rate (e.g., 0.72 for slower mode). */
  rate?: number;
  /** Fired right before each sentence chunk begins speaking (for captions & 3D highlight sync). */
  onChunkStart?: (chunkIndex: number, chunkText: string) => void;
}

/**
 * Speak `text` in the current language.
 * - Splits long text at sentence boundaries (Chrome 15 s bug workaround).
 * - Resolves when all chunks finish or are interrupted.
 * - In captions-only mode, waits for the estimated reading time and resolves.
 */
export async function speak(
  text: string,
  opts: SpeakOptions = {}
): Promise<void> {
  _cancelled = false;
  const rate = opts.rate ?? TTS_RATE;
  const chunks = splitSentences(text);

  if (_muted || _ttsMode === "captions-only" || (!_userGestureReceived && !opts.force)) {
    if (chunks.length <= 1) {
      if (chunks[0]) opts.onChunkStart?.(0, chunks[0]);
      const ms = Math.max(CAPTIONS_MIN_MS, text.length * CAPTIONS_MS_PER_CHAR);
      await sleepCancelable(ms);
      return;
    }
    const perChunkMin = Math.max(900, Math.floor(CAPTIONS_MIN_MS / chunks.length));
    for (let i = 0; i < chunks.length; i++) {
      if (_cancelled) break;
      const chunk = chunks[i]!;
      opts.onChunkStart?.(i, chunk);
      const ms = Math.max(perChunkMin, chunk.length * CAPTIONS_MS_PER_CHAR);
      await sleepCancelable(ms);
    }
    return;
  }

  for (let i = 0; i < chunks.length; i++) {
    if (_cancelled) break;
    const chunk = chunks[i]!;
    opts.onChunkStart?.(i, chunk);
    await speakChunk(chunk, rate, true);
  }
}

/**
 * Cancel the current TTS utterance.
 * Only calls speechSynthesis.cancel() when speech is actually active/pending so we
 * don't wedge Linux/Android speech-dispatcher queues needlessly.
 * We never use pause()/resume() — they are unreliable on Android Chrome.
 */
export function cancel(): void {
  _cancelled = true;
  if (_cancelSleep) {
    const done = _cancelSleep;
    _cancelSleep = null;
    done();
  }
  if (typeof speechSynthesis !== "undefined") {
    if (speechSynthesis.speaking || speechSynthesis.pending) {
      _lastCancelMs = Date.now();
      speechSynthesis.cancel();
    }
  }
}

/**
 * Try to speak the greeting text on page load.
 * If no TTS event fires within 400 ms, return false (autoplay blocked).
 */
export async function tryAutoplay(text: string): Promise<boolean> {
  if (_muted || _ttsMode === "captions-only") return false;

  return new Promise<boolean>((resolve) => {
    const utter = new SpeechSynthesisUtterance(text.slice(0, 30));
    utter.rate = TTS_RATE;
    utter.lang = _lang === "en" ? "en-IN" : "hi-IN";
    const voice = getVoice();
    if (voice) utter.voice = voice;

    let started = false;

    const timer = setTimeout(() => {
      if (!started) {
        if (speechSynthesis.speaking || speechSynthesis.pending) {
          _lastCancelMs = Date.now();
          speechSynthesis.cancel();
        }
        resolve(false);
      }
    }, 450);

    utter.onstart = () => {
      started = true;
      clearTimeout(timer);
      // Autoplay succeeded, so audio is unlocked for the session
      _userGestureReceived = true;
      _lastCancelMs = Date.now();
      speechSynthesis.cancel();
      resolve(true);
    };

    utter.onerror = () => {
      clearTimeout(timer);
      resolve(false);
    };

    speechSynthesis.speak(utter);
  });
}
