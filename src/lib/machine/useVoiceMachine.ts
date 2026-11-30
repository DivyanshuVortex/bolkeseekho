"use client";
// machine/useVoiceMachine.ts — connects pure voiceReducer + effect runner to React & browser adapters

import { useEffect, useReducer, useRef, useCallback } from "react";
import { loadLang, loadProgress, recordTopicProgress, saveLang } from "@/lib/storage";
import { detectCapabilities } from "@/lib/voice/support";
import {
  cancel as cancelTts,
  notifyUserGesture,
  setTtsLang,
  setTtsMode,
  speak,
  splitSentences,
  tryAutoplay,
} from "@/lib/voice/tts";
import { listen, startBargeIn } from "@/lib/voice/stt";
import { classifyInterrupt } from "@/lib/voice/echoGuard";
import { detectCommand, detectYesNo } from "@/lib/nlu/intents";
import {
  createInitialState,
  voiceReducer,
  type MachineEvent,
  type MachineState,
} from "@/lib/machine/reducer";
import type { Effect } from "@/lib/machine/effects";
import type { Lang } from "@/lib/types";

export function useVoiceMachine() {
  const [state, rawDispatch] = useReducer(voiceReducer, undefined, createInitialState);
  const cleanupRef = useRef<Array<() => void>>([]);

  const runCleanup = useCallback(() => {
    for (const fn of cleanupRef.current) {
      try {
        fn();
      } catch {
        // ignore
      }
    }
    cleanupRef.current = [];
  }, []);

  const dispatch = useCallback((event: MachineEvent) => {
    // Any user tap unlocks Chrome audio autoplay
    if (
      event.type === "SELECT_LANG" ||
      event.type === "MIC_TAP" ||
      event.type === "SELECT_TOPIC" ||
      event.type === "COMMAND" ||
      event.type === "RESUME" ||
      event.type === "CHOICE_HARDER" ||
      event.type === "CHOICE_NEW_TOPIC" ||
      event.type === "GO_SLOWER" ||
      event.type === "TEXT_SUBMIT" ||
      event.type === "ASK_SUBMIT" ||
      event.type === "HOME" ||
      event.type === "CANCEL_BUILD" ||
      event.type === "CLOSE_ASK" ||
      event.type === "RETRY_MIC" ||
      event.type === "QUICK_CHECK_ANSWER"
    ) {
      notifyUserGesture();
    }
    // Cancel active TTS immediately whenever a new query or topic navigation starts
    if (
      event.type === "TEXT_SUBMIT" ||
      event.type === "SELECT_TOPIC" ||
      event.type === "ASK_SUBMIT" ||
      event.type === "HOME" ||
      event.type === "CHOICE_NEW_TOPIC" ||
      event.type === "CANCEL_BUILD" ||
      event.type === "CLOSE_ASK"
    ) {
      cancelTts();
    }
    rawDispatch(event);
  }, []);

  // Boot once on mount (Strict-Mode safe: cleanup cancels Mount 1 so Mount 2 completes)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const saved = loadLang();
      const savedLang: Lang | null =
        saved === "hi" || saved === "hinglish" || saved === "en" ? saved : null;
      const bootLang: Lang = savedLang ?? "hi";

      const healthAbort = new AbortController();
      const healthTimer = setTimeout(() => healthAbort.abort(), 2500);

      const [caps, healthRes] = await Promise.all([
        detectCapabilities(bootLang),
        fetch("/api/health", { signal: healthAbort.signal })
          .then((r) => r.json())
          .catch(() => ({ ok: true, ai: false }))
          .finally(() => clearTimeout(healthTimer)),
      ]);

      if (cancelled) return;
      setTtsMode(caps.ttsMode);
      setTtsLang(bootLang);

      rawDispatch({
        type: "BOOT_COMPLETE",
        capabilities: caps,
        savedLang,
        aiEnabled: healthRes?.ai === true,
      });

      const progress = loadProgress();
      if (progress.topicsExplored.length > 0) {
        rawDispatch({
          type: "PROGRESS_UPDATED",
          topicsCount: progress.topicsExplored.length,
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Effect runner: runs whenever state.seq advances
  useEffect(() => {
    if (state.effects.length === 0) return;
    let active = true;

    const runEffect = async (eff: Effect) => {
      switch (eff.type) {
        case "CANCEL_ALL": {
          runCleanup();
          cancelTts();
          break;
        }

        case "SAVE_LANG": {
          saveLang(eff.lang);
          setTtsLang(eff.lang);
          break;
        }

        case "RECORD_PROGRESS": {
          const updated = recordTopicProgress({
            topicLabel: eff.topicLabel,
            topicId: eff.topicId,
            quickCheckScore: eff.quickCheckScore,
          });
          if (active) {
            rawDispatch({
              type: "PROGRESS_UPDATED",
              topicsCount: updated.topicsExplored.length,
            });
          }
          break;
        }

        case "HIGHLIGHT_PARTS": {
          if (active) {
            rawDispatch({ type: "HIGHLIGHT_PARTS", ids: eff.ids });
          }
          break;
        }

        case "TRY_AUTOPLAY": {
          setTtsLang(eff.lang);
          const ok = await tryAutoplay(eff.text);
          if (!active) return;
          rawDispatch({ type: ok ? "AUTOPLAY_OK" : "AUTOPLAY_BLOCKED" });
          break;
        }

        case "SPEAK": {
          setTtsLang(eff.lang);
          let stopBargeIn: (() => void) | null = null;
          let bargedIn = false;
          let lastBargeInText = "";
          let lastSpeechAt = 0;
          let bargeInFlushTimer: ReturnType<typeof setTimeout> | null = null;

          const clearFlushTimer = () => {
            if (bargeInFlushTimer) {
              clearTimeout(bargeInFlushTimer);
              bargeInFlushTimer = null;
            }
          };

          const commitBargeIn = (text: string) => {
            if (!active || bargedIn) return;
            const trimmed = text.trim();
            if (!trimmed) return;
            bargedIn = true;
            lastBargeInText = "";
            clearFlushTimer();
            cancelTts();
            stopBargeIn?.();
            const cmd = detectCommand(trimmed);
            if (cmd) {
              rawDispatch({ type: "COMMAND", command: cmd });
            } else {
              rawDispatch({ type: "BARGE_IN", transcript: trimmed });
            }
          };

          if (eff.allowBargeIn) {
            const allowShortConfirm = state.phase === "CONFIRM_SPEAK";
            stopBargeIn = startBargeIn(eff.lang, {
              onInterim: (interim) => {
                if (!active || bargedIn) return;
                let kind = classifyInterrupt(
                  interim,
                  eff.speechText,
                  state.context.interruptMode
                );
                const confirmIntent = allowShortConfirm ? detectYesNo(interim) : "unclear";
                if (
                  kind === "ignore" &&
                  confirmIntent !== "unclear" &&
                  state.context.interruptMode === "full-duplex"
                ) {
                  kind = "barge-in";
                }

                if (kind === "command") {
                  commitBargeIn(interim);
                } else if (kind === "barge-in") {
                  lastBargeInText = interim;
                  lastSpeechAt = Date.now();
                  rawDispatch({ type: "INTERIM", text: interim });
                  // Immediately stop TTS so we don't talk over the child or discard their words
                  cancelTts();
                  clearFlushTimer();
                  const flushDelayMs =
                    allowShortConfirm && confirmIntent !== "unclear" ? 300 : 900;
                  bargeInFlushTimer = setTimeout(() => {
                    if (active && !bargedIn && lastBargeInText.trim()) {
                      commitBargeIn(lastBargeInText);
                    }
                  }, flushDelayMs);
                }
              },
              onFinal: (res) => {
                if (!active || bargedIn) return;
                if (res.kind === "error") {
                  rawDispatch({ type: "BARGE_IN_ERROR" });
                  return;
                }
                if (res.kind === "transcript" && res.transcript) {
                  const combined = res.transcript.trim();
                  let kind = classifyInterrupt(
                    combined,
                    eff.speechText,
                    state.context.interruptMode
                  );
                  const confirmIntent = allowShortConfirm ? detectYesNo(combined) : "unclear";
                  if (
                    kind === "ignore" &&
                    confirmIntent !== "unclear" &&
                    state.context.interruptMode === "full-duplex"
                  ) {
                    kind = "barge-in";
                  }
                  if (kind !== "ignore" || lastBargeInText.trim()) {
                    commitBargeIn(combined || lastBargeInText);
                  }
                }
              },
            });
            cleanupRef.current.push(() => {
              clearFlushTimer();
              stopBargeIn?.();
            });
          }

          cleanupRef.current.push(() => cancelTts());

          try {
            const displayChunks = splitSentences(eff.text);
            await speak(eff.speechText, {
              rate: eff.rate,
              onChunkStart: (chunkIdx) => {
                if (!active || bargedIn) return;
                if (displayChunks.length > 1) {
                  const chunkText =
                    displayChunks[Math.min(chunkIdx, displayChunks.length - 1)];
                  if (chunkText) {
                    rawDispatch({ type: "CAPTION_UPDATE", text: chunkText });
                  }
                }
                if (eff.focusList && eff.focusList.length > 0) {
                  const ids = eff.focusList[chunkIdx] ?? [];
                  rawDispatch({ type: "HIGHLIGHT_PARTS", ids });
                }
              },
            });
          } catch {
            // Treat TTS errors gracefully so the flow never hangs
          }

          if (active && !bargedIn) {
            // Give Chrome STT a short grace window if the child already started speaking
            const hasPendingSpeech =
              lastBargeInText.trim().length > 0 ||
              (lastSpeechAt > 0 && Date.now() - lastSpeechAt < 1000);
            if (hasPendingSpeech) {
              await new Promise<void>((resolve) => {
                const waitMs = Math.max(
                  450,
                  950 - Math.max(0, Date.now() - lastSpeechAt)
                );
                setTimeout(resolve, waitMs);
              });
              if (active && !bargedIn && lastBargeInText.trim()) {
                commitBargeIn(lastBargeInText);
              }
            }
          }

          clearFlushTimer();
          stopBargeIn?.();
          if (active && !bargedIn) {
            rawDispatch({ type: "SPEECH_END" });
          }
          break;
        }

        case "LISTEN": {
          const ac = new AbortController();
          cleanupRef.current.push(() => {
            ac.abort();
          });

          const res = await listen({
            lang: eff.lang,
            flippedLocale: eff.flippedLocale,
            timeoutMs: eff.timeoutMs,
            singleUtterance:
              state.phase === "LISTEN_CONFIRM" ||
              state.phase === "LISTEN_HINT" ||
              eff.mode === "command",
            signal: ac.signal,
            onInterim: (text) => {
              if (!active || ac.signal.aborted) return;
              rawDispatch({ type: "INTERIM", text });
            },
          });

          if (!active || ac.signal.aborted) return;

          if (res.kind === "transcript") {
            const bestAlt = res.alternatives?.[0];
            rawDispatch({
              type: "TRANSCRIPT",
              transcript: res.transcript ?? "",
              alternatives: res.alternatives,
              confidence: bestAlt?.confidence ?? 0,
            });
          } else if (res.kind === "silence") {
            rawDispatch({ type: "SILENCE" });
          } else if (res.kind === "no-mic") {
            rawDispatch({ type: "NO_MIC", error: res.error });
          } else if (res.kind === "network-error") {
            rawDispatch({ type: "NETWORK_ERROR", error: res.error });
          } else {
            rawDispatch({ type: "SILENCE" });
          }
          break;
        }

        case "START_TIMER": {
          const timer = setTimeout(() => {
            if (active) rawDispatch({ type: "TIMER_EXPIRED" });
          }, eff.ms);
          cleanupRef.current.push(() => clearTimeout(timer));
          break;
        }

        case "FETCH_UNDERSTAND": {
          const controller = new AbortController();
          cleanupRef.current.push(() => controller.abort());
          try {
            const resp = await fetch("/api/understand", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              signal: controller.signal,
              body: JSON.stringify({
                utterance: eff.utterance,
                lang: eff.lang,
              }),
            });
            if (!resp.ok) throw new Error(String(resp.status));
            const data = await resp.json();
            if (active && !controller.signal.aborted) {
              rawDispatch({
                type: "UNDERSTAND_OK",
                result: data,
                requestId: eff.requestId,
              });
            }
          } catch {
            if (active && !controller.signal.aborted) {
              rawDispatch({ type: "UNDERSTAND_FAIL", requestId: eff.requestId });
            }
          }
          break;
        }

        case "FETCH_LESSON": {
          const controller = new AbortController();
          cleanupRef.current.push(() => controller.abort());
          try {
            const resp = await fetch("/api/lesson", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              signal: controller.signal,
              body: JSON.stringify({
                topicId: eff.topicId,
                topicLabel: eff.topicLabel,
                lang: eff.lang,
                avoid: eff.avoid,
              }),
            });
            if (!resp.ok) throw new Error(String(resp.status));
            const data = await resp.json();
            if (active && !controller.signal.aborted) {
              rawDispatch({
                type: "LESSON_OK",
                lesson: data.lesson,
                requestId: eff.requestId,
              });
            }
          } catch {
            if (active && !controller.signal.aborted) {
              rawDispatch({ type: "LESSON_FAIL", requestId: eff.requestId });
            }
          }
          break;
        }

        case "FETCH_JUDGE": {
          const controller = new AbortController();
          cleanupRef.current.push(() => controller.abort());
          try {
            const resp = await fetch("/api/judge", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              signal: controller.signal,
              body: JSON.stringify({
                lessonId: eff.lessonId,
                question: eff.question,
                utterance: eff.utterance,
                lang: eff.lang,
              }),
            });
            if (!resp.ok) throw new Error(String(resp.status));
            const data = await resp.json();
            if (active && !controller.signal.aborted) {
              rawDispatch({
                type: "JUDGE_OK",
                result: data,
                requestId: eff.requestId,
              });
            }
          } catch {
            if (active && !controller.signal.aborted) {
              rawDispatch({ type: "JUDGE_FAIL", requestId: eff.requestId });
            }
          }
          break;
        }

        case "FETCH_ASK": {
          const controller = new AbortController();
          cleanupRef.current.push(() => controller.abort());
          try {
            const resp = await fetch("/api/ask", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              signal: controller.signal,
              body: JSON.stringify({
                topicId: eff.topicId,
                topicLabel: eff.topicLabel,
                question: eff.question,
                lang: eff.lang,
                history: eff.history,
              }),
            });
            if (!resp.ok) throw new Error(String(resp.status));
            const data = await resp.json();
            if (active && !controller.signal.aborted) {
              rawDispatch({
                type: "ASK_OK",
                answer: data.answer,
                visual: data.visual,
                requestId: eff.requestId,
              });
            }
          } catch {
            if (active && !controller.signal.aborted) {
              rawDispatch({ type: "ASK_FAIL", requestId: eff.requestId });
            }
          }
          break;
        }
      }
    };

    (async () => {
      for (const eff of state.effects) {
        if (!active) break;
        await runEffect(eff);
      }
    })();

    return () => {
      active = false;
      runCleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.seq]);

  return { state: state as MachineState, dispatch };
}
