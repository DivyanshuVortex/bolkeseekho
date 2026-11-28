"use client";
// components/VoiceStage.tsx — mobile-first stage (360x640) framed cleanly on desktop too

import React, { useState } from "react";
import { getPack, showLine } from "@/lib/i18n";
import { TOPICS } from "@/lib/lessons";
import { renderVisual } from "@/components/visuals/registry";
import { MicButton, type MicVisualState } from "@/components/MicButton";
import { LiveTranscript } from "@/components/LiveTranscript";
import { Caption } from "@/components/Caption";
import { LanguagePicker } from "@/components/LanguagePicker";
import { ControlBar } from "@/components/ControlBar";
import { TopicGrid } from "@/components/TopicGrid";
import { ChoiceButtons } from "@/components/ChoiceButtons";
import { PermissionHelp } from "@/components/PermissionHelp";
import { TextFallback } from "@/components/TextFallback";
import { DebugDrawer } from "@/components/DebugDrawer";
import type { MachineEvent, MachinePhase, MachineState } from "@/lib/machine/reducer";
import type { VisualSpec } from "@/lib/types";

export interface VoiceStageProps {
  state: MachineState;
  dispatch: (event: MachineEvent) => void;
}

function getMicState(phase: MachinePhase): MicVisualState {
  switch (phase) {
    case "LISTEN_TOPIC":
    case "LISTEN_CONFIRM":
    case "LISTEN_ANSWER":
    case "LISTEN_HINT":
    case "LISTEN_CHOICE":
    case "COMMAND_WINDOW":
      return "listening";
    case "GREETING":
    case "RETRY_LISTEN_SPEAK":
    case "STEER":
    case "CONFIRM_SPEAK":
    case "CONFIRM_NO_SPEAK":
    case "CONFIRM_CLARIFY_SPEAK":
    case "LESSON_STEP":
    case "QUESTION_SPEAK":
    case "HINT_OFFER":
    case "HINT_SPEAK":
    case "RETEACH_INTRO":
    case "RETEACH_SAY":
    case "RETEACH_REASK":
    case "FEEDBACK_CORRECT":
    case "GRACEFUL_EXIT":
      return "speaking";
    case "BOOT":
    case "BUILD":
      return "thinking";
    case "NO_MIC_HELP":
    case "UNSUPPORTED":
      return "blocked";
    default:
      return "idle";
  }
}

function getActiveVisual(state: MachineState): { spec: VisualSpec; key: string } | null {
  const { phase, context: ctx } = state;
  const lesson = ctx.lesson;
  if (!lesson) return null;

  if (
    phase === "LESSON_STEP" ||
    phase === "COMMAND_WINDOW" ||
    phase === "PAUSED"
  ) {
    const step = lesson.steps[ctx.stepIndex];
    if (step) return { spec: step.visual, key: step.id };
  }

  if (
    phase === "RETEACH_INTRO" ||
    phase === "RETEACH_SAY" ||
    phase === "RETEACH_REASK"
  ) {
    const rt = lesson.reteach[ctx.reteachCount];
    if (rt) return { spec: rt.visual, key: `reteach-${ctx.reteachCount}` };
  }

  if (
    phase === "QUESTION_SPEAK" ||
    phase === "LISTEN_ANSWER" ||
    phase === "HINT_OFFER" ||
    phase === "LISTEN_HINT" ||
    phase === "HINT_SPEAK"
  ) {
    if (ctx.reteachCount > 0) {
      const rt = lesson.reteach[ctx.reteachCount - 1];
      if (rt) return { spec: rt.visual, key: `reteach-${ctx.reteachCount - 1}` };
    }
    const lastStep = lesson.steps[lesson.steps.length - 1];
    if (lastStep) return { spec: lastStep.visual, key: `q-${lastStep.id}` };
  }

  return null;
}

export function VoiceStage({ state, dispatch }: VoiceStageProps) {
  const { phase, context: ctx } = state;
  const [showLangPicker, setShowLangPicker] = useState(false);
  const [showKeyboard, setShowKeyboard] = useState(false);

  const lang = ctx.activeLang;
  const pack = getPack(lang);
  const ui = pack.ui;

  if (phase === "LANG_SELECT" || showLangPicker) {
    return (
      <>
        <LanguagePicker
          currentLang={lang}
          onSelect={(l) => {
            setShowLangPicker(false);
            dispatch({ type: "SELECT_LANG", lang: l });
          }}
        />
        <DebugDrawer state={state} dispatch={dispatch} />
      </>
    );
  }

  const micState = getMicState(phase);
  const activeVisual = getActiveVisual(state);
  const aiActive = ctx.aiEnabled && !ctx.forceOffline;

  const showControlBar =
    phase === "LESSON_STEP" ||
    phase === "COMMAND_WINDOW" ||
    phase === "PAUSED" ||
    phase === "QUESTION_SPEAK" ||
    phase === "RETEACH_INTRO" ||
    phase === "RETEACH_SAY" ||
    phase === "RETEACH_REASK";

  const totalSteps = ctx.lesson?.steps.length ?? 0;
  const showStepProgress =
    totalSteps > 0 &&
    (phase === "LESSON_STEP" || phase === "COMMAND_WINDOW" || phase === "PAUSED");

  return (
    <main className="bks-shell">
      {/* Top Bar */}
      <header
        style={{
          width: "100%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "0.45rem 0.75rem",
          borderBottom: "1px solid rgba(148,163,184,0.14)",
          background: "rgba(15, 23, 42, 0.9)",
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          onClick={() => dispatch({ type: "HOME" })}
          aria-label="Home"
          style={{
            background: "rgba(30,41,59,0.7)",
            border: "1px solid rgba(148,163,184,0.2)",
            borderRadius: "0.75rem",
            color: "var(--color-text)",
            fontSize: "1.15rem",
            cursor: "pointer",
            minWidth: "48px",
            minHeight: "48px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            touchAction: "manipulation",
          }}
        >
          🏠
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span
            style={{
              fontWeight: 800,
              fontSize: "1.05rem",
              letterSpacing: "-0.01em",
              color: "var(--color-caption)",
            }}
          >
            BolKeSeekho
          </span>
          <button
            type="button"
            onClick={() => setShowLangPicker(true)}
            aria-label="Change language"
            style={{
              background: "var(--color-surface)",
              border: "1px solid rgba(245,158,11,0.45)",
              borderRadius: "999px",
              color: "var(--color-text)",
              fontSize: "0.82rem",
              fontWeight: 700,
              padding: "0.3rem 0.7rem",
              cursor: "pointer",
              minHeight: "36px",
              touchAction: "manipulation",
            }}
          >
            {ctx.lang === "hi"
              ? "हिन्दी"
              : ctx.lang === "hinglish"
              ? "Hinglish"
              : "English"}
          </button>
        </div>

        <span
          style={{
            fontSize: "0.75rem",
            fontWeight: 700,
            padding: "0.25rem 0.65rem",
            borderRadius: "999px",
            background: aiActive ? "#064e3b" : "rgba(30,41,59,0.9)",
            color: aiActive ? "#6ee7b7" : "#94a3b8",
            border: `1px solid ${aiActive ? "#10b981" : "#334155"}`,
          }}
        >
          {aiActive ? ui.aiLabel : ui.offlineLabel}
        </span>
      </header>

      {/* Captions-only device note if no browser voice exists */}
      {ctx.capabilities.ttsMode === "captions-only" && (
        <div
          style={{
            fontSize: "0.75rem",
            color: "#94a3b8",
            textAlign: "center",
            padding: "0.15rem 0.5rem 0",
          }}
        >
          🔇 {showLine(pack.soundUnavailable, lang)}
        </div>
      )}

      {/* Middle Stage Card */}
      <section
        style={{
          flex: 1,
          width: "calc(100% - 1.5rem)",
          margin: "0.5rem 0.75rem 0.25rem",
          padding: "0.75rem",
          borderRadius: "1.25rem",
          background:
            "linear-gradient(180deg, rgba(30,41,59,0.85) 0%, rgba(15,23,42,0.92) 100%)",
          border: "1px solid rgba(148,163,184,0.18)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "190px",
          overflow: "hidden",
          position: "relative",
        }}
      >
        {/* Step progress indicator during lesson */}
        {showStepProgress && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
              marginBottom: "0.25rem",
            }}
          >
            {Array.from({ length: totalSteps }, (_, idx) => (
              <span
                key={idx}
                style={{
                  width: idx === ctx.stepIndex ? "20px" : "8px",
                  height: "8px",
                  borderRadius: "999px",
                  background:
                    idx <= ctx.stepIndex ? "var(--color-primary)" : "#334155",
                  transition: "width 0.2s",
                }}
              />
            ))}
          </div>
        )}

        {phase === "TOPIC_GRID" ? (
          <TopicGrid
            lang={lang}
            showAiNote={ctx.showAiKeyNote}
            onSelectTopic={(topicId) => dispatch({ type: "SELECT_TOPIC", topicId })}
          />
        ) : phase === "NO_MIC_HELP" ? (
          <PermissionHelp
            lang={lang}
            isSecure={ctx.capabilities.isSecure}
            onRetry={() => dispatch({ type: "RETRY_MIC" })}
            onTextSubmit={(text) => dispatch({ type: "TEXT_SUBMIT", text })}
          />
        ) : phase === "ERROR_RECOVERABLE" ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem",
              width: "100%",
            }}
          >
            <ChoiceButtons
              options={[
                {
                  label: ui.tryAgain,
                  onClick: () => dispatch({ type: "RETRY_MIC" }),
                  primary: true,
                },
                {
                  label: ui.chooseTopic,
                  onClick: () => dispatch({ type: "CHOICE_NEW_TOPIC" }),
                },
              ]}
            />
            <TextFallback
              lang={lang}
              onSubmit={(text) => dispatch({ type: "TEXT_SUBMIT", text })}
            />
          </div>
        ) : phase === "UNSUPPORTED" ? (
          <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{ textAlign: "center", fontSize: "3rem" }} aria-hidden>
              🌐
            </div>
            <TextFallback
              lang={lang}
              onSubmit={(text) => dispatch({ type: "TEXT_SUBMIT", text })}
            />
          </div>
        ) : activeVisual ? (
          renderVisual(activeVisual.spec, activeVisual.key)
        ) : (
          <div
            className="bks-pop-in"
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.9rem",
              width: "100%",
            }}
          >
            <div
              style={{
                width: "84px",
                height: "84px",
                borderRadius: "50%",
                background: "rgba(245, 158, 11, 0.14)",
                border: "2px solid rgba(245, 158, 11, 0.45)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "2.5rem",
              }}
              aria-hidden
            >
              {phase === "FEEDBACK_CORRECT"
                ? "🎉"
                : phase === "LISTEN_CHOICE"
                ? "🌟"
                : "🎙️"}
            </div>

            {/* Quick topic starter chips when idle/listening */}
            {(phase === "READY" || phase === "GREETING" || phase === "LISTEN_TOPIC") && (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "center",
                  gap: "0.45rem",
                  maxWidth: "320px",
                }}
              >
                {TOPICS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: "TEXT_SUBMIT",
                        text: showLine(t.title, lang),
                      })
                    }
                    style={{
                      background: "rgba(15, 23, 42, 0.8)",
                      border: "1px solid #334155",
                      borderRadius: "999px",
                      color: "#e2e8f0",
                      fontSize: "0.82rem",
                      fontWeight: 600,
                      padding: "0.35rem 0.7rem",
                      cursor: "pointer",
                      minHeight: "36px",
                      touchAction: "manipulation",
                    }}
                  >
                    {t.icon} {showLine(t.title, lang).split("(")[0]!.trim()}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Live Transcript + Large Caption Card */}
      <div style={{ width: "100%", flexShrink: 0 }}>
        <LiveTranscript
          interim={ctx.interimTranscript}
          last={ctx.lastTranscript}
        />
        <Caption text={ctx.caption} />
      </div>

      {/* Contextual Controls + Giant Mic Button */}
      <div
        style={{
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "0.55rem",
          flexShrink: 0,
          marginTop: "0.35rem",
        }}
      >
        {showControlBar && (
          <ControlBar
            lang={lang}
            paused={phase === "PAUSED"}
            onCommand={(command) => dispatch({ type: "COMMAND", command })}
            onResume={() => dispatch({ type: "RESUME" })}
          />
        )}

        {phase === "LISTEN_CHOICE" && (
          <ChoiceButtons
            prominent={ctx.choiceButtonsProminent}
            options={[
              {
                label: ui.harderQuestion,
                onClick: () => dispatch({ type: "CHOICE_HARDER" }),
                primary: true,
              },
              {
                label: ui.newTopic,
                onClick: () => dispatch({ type: "CHOICE_NEW_TOPIC" }),
              },
            ]}
          />
        )}

        {phase === "GRACEFUL_EXIT" && (
          <ChoiceButtons
            prominent
            options={[
              {
                label: ui.goSlower,
                onClick: () => dispatch({ type: "GO_SLOWER" }),
                primary: true,
              },
              {
                label: ui.comeBackLater,
                onClick: () => dispatch({ type: "HOME" }),
              },
            ]}
          />
        )}

        {showKeyboard && (
          <TextFallback
            lang={lang}
            onSubmit={(text) => {
              dispatch({ type: "TEXT_SUBMIT", text });
              setShowKeyboard(false);
            }}
          />
        )}

        {phase !== "UNSUPPORTED" && phase !== "NO_MIC_HELP" && (
          <div
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              position: "relative",
              padding: "0 1rem",
            }}
          >
            <MicButton
              state={micState}
              lang={lang}
              onTap={() => dispatch({ type: "MIC_TAP" })}
            />
            <button
              type="button"
              onClick={() => setShowKeyboard((k) => !k)}
              aria-label="Toggle keyboard input"
              style={{
                position: "absolute",
                right: "1rem",
                bottom: "1.6rem",
                width: "48px",
                height: "48px",
                borderRadius: "50%",
                border: "1px solid #334155",
                background: showKeyboard ? "var(--color-primary)" : "var(--color-surface)",
                color: showKeyboard ? "#0f172a" : "#94a3b8",
                fontSize: "1.2rem",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                touchAction: "manipulation",
              }}
            >
              ⌨️
            </button>
          </div>
        )}
      </div>

      <DebugDrawer state={state} dispatch={dispatch} />
    </main>
  );
}
