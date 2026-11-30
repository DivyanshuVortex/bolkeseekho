"use client";
// components/VoiceStage.tsx — full-screen responsive 3D/2D voice & cross-question stage

import React, { useState, useCallback, useEffect } from "react";
import { getPack, showLine } from "@/lib/i18n";
import { TOPICS } from "@/lib/lessons";
import { renderVisual, ThreeSceneLazy } from "@/components/visuals/registry";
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
import type { VisualPatch, VisualSpec } from "@/lib/types";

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
    case "ASK_LISTEN":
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
    case "ASK_SPEAK":
      return "speaking";
    case "BOOT":
    case "BUILD":
    case "ASK_FETCHING":
      return "thinking";
    case "NO_MIC_HELP":
    case "UNSUPPORTED":
      return "blocked";
    default:
      return "idle";
  }
}

function getActiveVisual(
  state: MachineState
): { spec: VisualSpec; key: string; patch?: VisualPatch } | null {
  const { phase, context: ctx } = state;
  if (ctx.customVisual) {
    return { spec: ctx.customVisual, key: `ask-${ctx.qaHistory.length}` };
  }

  const lesson = ctx.lesson;
  if (!lesson) return null;

  if (
    phase === "LESSON_STEP" ||
    phase === "COMMAND_WINDOW" ||
    phase === "PAUSED" ||
    phase === "ASK_LISTEN" ||
    phase === "ASK_FETCHING" ||
    phase === "ASK_SPEAK"
  ) {
    const step = lesson.steps[ctx.stepIndex];
    const spec = step?.visual ?? lesson.baseVisual;
    if (step && spec) {
      return {
        spec,
        key: step.visual ? step.id : `${lesson.id}-base`,
        patch: step.visualPatch,
      };
    }
  }

  if (
    phase === "RETEACH_INTRO" ||
    phase === "RETEACH_SAY" ||
    phase === "RETEACH_REASK"
  ) {
    const rt = lesson.reteach?.[ctx.reteachCount];
    if (rt) return { spec: rt.visual, key: `reteach-${ctx.reteachCount}` };
  }

  if (
    phase === "QUESTION_SPEAK" ||
    phase === "LISTEN_ANSWER" ||
    phase === "HINT_OFFER" ||
    phase === "LISTEN_HINT" ||
    phase === "HINT_SPEAK" ||
    phase === "FEEDBACK_CORRECT" ||
    phase === "LISTEN_CHOICE"
  ) {
    if (ctx.reteachCount > 0) {
      const rt = lesson.reteach?.[ctx.reteachCount - 1];
      if (rt) return { spec: rt.visual, key: `reteach-${ctx.reteachCount - 1}` };
    }
    const lastStep = lesson.steps[lesson.steps.length - 1];
    const lastSpec = lastStep?.visual ?? lesson.baseVisual;
    if (lastStep && lastSpec) {
      return {
        spec: lastSpec,
        key: lastStep.visual ? `q-${lastStep.id}` : `${lesson.id}-base-q`,
        patch: lastStep.visualPatch,
      };
    }
  }

  return null;
}

export function VoiceStage({ state, dispatch }: VoiceStageProps) {
  const { phase, context: ctx } = state;
  const [showLangPicker, setShowLangPicker] = useState(false);
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [renderMode, setRenderMode] = useState<"3d" | "2d">("3d");
  const [askInput, setAskInput] = useState("");
  const [buildTick, setBuildTick] = useState(0);

  useEffect(() => {
    if (phase !== "BUILD" && phase !== "ASK_FETCHING") return;
    const startedSeq = state.seq;
    const timer = setInterval(() => {
      setBuildTick((prev) => prev + 1 + (startedSeq * 0));
    }, 3500);
    return () => clearInterval(timer);
  }, [phase, state.seq]);

  const buildStageIdx = phase === "BUILD" || phase === "ASK_FETCHING" ? buildTick % 4 : 0;

  const handleSelectVisualLabel = useCallback((label: string) => {
    setAskInput((prev) => (prev.trim() ? prev : `Explain ${label}`));
  }, []);

  const handleWebglFallback = useCallback(() => {
    // ThreeScene switches internally to Three.js Software 3D Canvas; keep 3D active!
  }, []);

  const lang = ctx.activeLang;

  useEffect(() => {
    const htmlLang = lang === "hinglish" ? "hi-Latn" : lang;
    if (typeof document !== "undefined") {
      document.documentElement.lang = htmlLang;
    }
  }, [lang]);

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

  const isAskingPhase =
    phase === "ASK_LISTEN" || phase === "ASK_FETCHING" || phase === "ASK_SPEAK";

  const canCrossQuestion = Boolean(activeVisual || ctx.lesson);

  const totalSteps = ctx.lesson?.steps.length ?? 0;
  const activeStep = ctx.lesson?.steps[ctx.stepIndex];
  const stepControl = activeStep?.control;
  const controlKey = `${ctx.lesson?.id ?? "none"}-${ctx.stepIndex}`;
  const defaultCtrlVal = stepControl
    ? stepControl.kind === "toggle"
      ? (stepControl.defaultOn ?? true)
        ? 1
        : 0
      : stepControl.default ?? ((stepControl.min ?? 0) + (stepControl.max ?? 100)) / 2
    : 1;
  const [controlState, setControlState] = useState<{ key: string; value: number }>({
    key: controlKey,
    value: defaultCtrlVal,
  });
  const controlValue =
    controlState.key === controlKey ? controlState.value : defaultCtrlVal;
  const setControlValue = (v: number) =>
    setControlState({ key: controlKey, value: v });

  const showStepProgress =
    totalSteps > 0 &&
    (phase === "LESSON_STEP" || phase === "COMMAND_WINDOW" || phase === "PAUSED");
  const showQuickCheck =
    Boolean(activeStep?.quickCheck) &&
    (phase === "LESSON_STEP" || phase === "COMMAND_WINDOW" || phase === "PAUSED");
  const qcResult =
    ctx.quickCheckResult?.stepIndex === ctx.stepIndex ? ctx.quickCheckResult : undefined;

  const handleCrossQuestionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = askInput.trim();
    if (!q) return;
    dispatch({ type: "ASK_SUBMIT", question: q });
    setAskInput("");
  };

  return (
    <main className="bks-shell bg-red-500">
      {/* Full-Width Top Bar */}
      <header
        style={{
          width: "100%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "0.55rem 1rem",
          borderBottom: "1px solid rgba(148,163,184,0.16)",
          background: "rgba(15, 23, 42, 0.92)",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
          <button
            type="button"
            onClick={() => dispatch({ type: "HOME" })}
            aria-label="Home"
            style={{
              background: "rgba(30,41,59,0.75)",
              border: "1px solid rgba(148,163,184,0.22)",
              borderRadius: "0.75rem",
              color: "var(--color-text)",
              fontSize: "1.1rem",
              cursor: "pointer",
              minWidth: "44px",
              minHeight: "44px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              touchAction: "manipulation",
            }}
          >
            🏠
          </button>

          <span
            style={{
              fontWeight: 800,
              fontSize: "1.15rem",
              letterSpacing: "-0.01em",
              color: "var(--color-caption)",
            }}
          >
            BolKeSeekho
          </span>

          {ctx.topicsExploredCount >= 1 && (
            <span
              title={
                lang === "en"
                  ? `${ctx.topicsExploredCount} topics explored`
                  : `${ctx.topicsExploredCount} topics seekhe`
              }
              style={{
                fontSize: "0.74rem",
                fontWeight: 700,
                padding: "0.2rem 0.55rem",
                borderRadius: "999px",
                background:
                  ctx.topicsExploredCount >= 5
                    ? "rgba(245, 158, 11, 0.22)"
                    : "rgba(30, 41, 59, 0.85)",
                border: `1px solid ${
                  ctx.topicsExploredCount >= 5
                    ? "rgba(245, 158, 11, 0.65)"
                    : "rgba(148, 163, 184, 0.25)"
                }`,
                color: ctx.topicsExploredCount >= 5 ? "#fde68a" : "#cbd5e1",
              }}
            >
              🔥 {ctx.topicsExploredCount}{" "}
              {lang === "en"
                ? ctx.topicsExploredCount === 1
                  ? "topic"
                  : "topics"
                : "topics"}
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          {/* 3D / 2D SVG Toggle */}
          <button
            type="button"
            onClick={() => setRenderMode((m) => (m === "3d" ? "2d" : "3d"))}
            aria-label="Toggle 3D or 2D visuals"
            style={{
              background: renderMode === "3d" ? "#312e81" : "var(--color-surface)",
              border: `1px solid ${renderMode === "3d" ? "#6366f1" : "#475569"}`,
              borderRadius: "999px",
              color: "#e0e7ff",
              fontSize: "0.8rem",
              fontWeight: 700,
              padding: "0.3rem 0.7rem",
              cursor: "pointer",
              minHeight: "36px",
              touchAction: "manipulation",
            }}
          >
            {renderMode === "3d" ? "🧊 3D" : "📐 2D"}
          </button>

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
              padding: "0.3rem 0.75rem",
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

          <span
            title={
              aiActive
                ? "AI mode active"
                : "Offline library mode — set LLM_API_KEY in .env.local to enable AI"
            }
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              padding: "0.28rem 0.65rem",
              borderRadius: "999px",
              background: aiActive ? "#064e3b" : "rgba(30,41,59,0.9)",
              color: aiActive ? "#6ee7b7" : "#94a3b8",
              border: `1px solid ${aiActive ? "#10b981" : "#334155"}`,
            }}
          >
            {aiActive ? ui.aiLabel : ui.offlineLabel}
          </span>
        </div>
      </header>

      {/* Captions-only notice */}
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

      {/* Full-Screen Responsive 2-Column Workspace */}
      <div className="bks-workspace">
        {/* Left / Top: Visual Stage */}
        <section className="bks-stage-pane">
          {/* Top-left lesson title & progress */}
          {ctx.lesson && (
            <div
              style={{
                position: "absolute",
                top: "0.75rem",
                left: "1rem",
                right: "1rem",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                zIndex: 5,
                pointerEvents: "none",
              }}
            >
              <span
                style={{
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  color: "#cbd5e1",
                  background: "rgba(15,23,42,0.75)",
                  padding: "0.25rem 0.65rem",
                  borderRadius: "999px",
                  border: "1px solid rgba(148,163,184,0.2)",
                  maxWidth: "58%",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {showLine(ctx.lesson.title, lang)}
              </span>

              {showStepProgress && (
                <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                  {Array.from({ length: totalSteps }, (_, idx) => (
                    <span
                      key={idx}
                      style={{
                        width: idx === ctx.stepIndex ? "20px" : "8px",
                        height: "8px",
                        borderRadius: "999px",
                        background:
                          idx <= ctx.stepIndex ? "var(--color-primary)" : "#334155",
                      }}
                    />
                  ))}
                </div>
              )}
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
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", width: "100%", maxWidth: "380px" }}>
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
            <div style={{ width: "100%", maxWidth: "380px", display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div style={{ textAlign: "center", fontSize: "3rem" }} aria-hidden>
                🌐
              </div>
              <TextFallback
                lang={lang}
                onSubmit={(text) => dispatch({ type: "TEXT_SUBMIT", text })}
              />
            </div>
          ) : phase === "BUILD" ? (
            <div
              style={{
                width: "100%",
                maxWidth: "460px",
                padding: "1.5rem",
                borderRadius: "1rem",
                background: "rgba(15, 23, 42, 0.85)",
                border: "1px solid rgba(245, 158, 11, 0.35)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "0.9rem",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "2.4rem" }} className="bks-lit-pulse" aria-hidden>
                🧠
              </div>
              <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--color-caption)" }}>
                {ctx.candidateTopic?.label ?? "..."}
              </div>
              <div style={{ fontSize: "0.92rem", color: "#cbd5e1", minHeight: "1.4em" }}>
                {ui.buildStages[buildStageIdx]}
              </div>
              <div style={{ display: "flex", gap: "0.4rem", width: "100%", maxWidth: "260px" }}>
                {[0, 1, 2, 3].map((idx) => (
                  <span
                    key={idx}
                    style={{
                      flex: 1,
                      height: "6px",
                      borderRadius: "999px",
                      background: idx <= buildStageIdx ? "var(--color-primary)" : "#334155",
                      transition: "background 0.3s ease",
                    }}
                  />
                ))}
              </div>
            </div>
          ) : activeVisual ? (
            <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", gap: "0.45rem", position: "relative" }}>
              <div style={{ flex: 1, minHeight: 0, position: "relative" }}>
                {renderMode === "3d" ? (
                  <>
                    <ThreeSceneLazy
                      spec={activeVisual.spec}
                      onFallback={handleWebglFallback}
                      onSelectLabel={handleSelectVisualLabel}
                      highlightIds={ctx.highlightedIds}
                      visualPatch={activeVisual.patch}
                      control={stepControl}
                      controlValue={controlValue}
                    />
                    <span
                      style={{
                        position: "absolute",
                        bottom: "0.25rem",
                        right: "0.5rem",
                        fontSize: "0.72rem",
                        color: "#94a3b8",
                        pointerEvents: "none",
                      }}
                    >
                      {ui.dragHint3d}
                    </span>
                    {activeVisual.patch?.badge && (
                      <span
                        style={{
                          position: "absolute",
                          bottom: "0.35rem",
                          left: "0.6rem",
                          fontSize: "0.76rem",
                          fontWeight: 700,
                          color: "#fef08a",
                          background: "rgba(15, 23, 42, 0.88)",
                          border: "1px solid rgba(245, 158, 11, 0.65)",
                          borderRadius: "999px",
                          padding: "0.2rem 0.65rem",
                          pointerEvents: "none",
                        }}
                      >
                        {activeVisual.patch.badge}
                      </span>
                    )}
                  </>
                ) : (
                  renderVisual(
                    activeVisual.spec,
                    activeVisual.key,
                    handleSelectVisualLabel,
                    activeVisual.patch
                  )
                )}
              </div>

              {/* Interactive Micro-Simulation Control (Slider or Toggle) */}
              {stepControl && (
                <div
                  className="bks-control-pulse"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "0.75rem",
                    padding: "0.45rem 0.8rem",
                    borderRadius: "0.8rem",
                    background: "rgba(15, 23, 42, 0.9)",
                    border: "1px solid rgba(56, 189, 248, 0.45)",
                    flexShrink: 0,
                  }}
                >
                  <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#e0f2fe" }}>
                    🎛️ {showLine(stepControl.label, lang)}
                  </span>
                  {stepControl.kind === "slider" ? (
                    <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flex: 1, maxWidth: "280px" }}>
                      <input
                        type="range"
                        aria-label={showLine(stepControl.label, lang)}
                        min={stepControl.min ?? 0}
                        max={stepControl.max ?? 100}
                        step={((stepControl.max ?? 100) - (stepControl.min ?? 0)) <= 10 ? 0.5 : 1}
                        value={controlValue}
                        onChange={(e) => setControlValue(Number(e.target.value))}
                        style={{ flex: 1, accentColor: "#38bdf8", cursor: "pointer" }}
                      />
                      <span style={{ fontSize: "0.8rem", fontWeight: 800, color: "#7dd3fc", minWidth: "3.4rem", textAlign: "right" }}>
                        {controlValue}
                        {stepControl.unit ? ` ${stepControl.unit}` : ""}
                      </span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setControlValue(controlValue > 0.5 ? 0 : 1)}
                      style={{
                        padding: "0.35rem 0.9rem",
                        borderRadius: "999px",
                        border: `1.5px solid ${controlValue > 0.5 ? "#10b981" : "#64748b"}`,
                        background: controlValue > 0.5 ? "rgba(16, 185, 129, 0.25)" : "rgba(30, 41, 59, 0.9)",
                        color: controlValue > 0.5 ? "#6ee7b7" : "#cbd5e1",
                        fontSize: "0.8rem",
                        fontWeight: 800,
                        cursor: "pointer",
                        touchAction: "manipulation",
                      }}
                    >
                      {controlValue > 0.5
                        ? stepControl.onLabel
                          ? showLine(stepControl.onLabel, lang)
                          : "ON"
                        : stepControl.offLabel
                          ? showLine(stepControl.offLabel, lang)
                          : "OFF"}
                    </button>
                  )}
                </div>
              )}

              {/* QuickCheck 3-Choice Per-Step Recall */}
              {showQuickCheck && activeStep?.quickCheck && (
                <div
                  style={{
                    background: "rgba(15, 23, 42, 0.92)",
                    border: "1px solid rgba(245, 158, 11, 0.5)",
                    borderRadius: "0.85rem",
                    padding: "0.55rem 0.75rem",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.45rem",
                    flexShrink: 0,
                  }}
                >
                  <div style={{ fontSize: "0.84rem", fontWeight: 800, color: "#fef3c7" }}>
                    ⚡ {showLine(activeStep.quickCheck.prompt, lang)}
                  </div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                      gap: "0.4rem",
                    }}
                  >
                    {activeStep.quickCheck.choices.map((ch, idx) => {
                      const cIdx = idx as 0 | 1 | 2;
                      const isChosen = qcResult?.chosenIndex === cIdx;
                      const isRightAnswer = activeStep.quickCheck!.correctIndex === cIdx;
                      const showRightHighlight = Boolean(qcResult) && isRightAnswer;
                      return (
                        <button
                          key={cIdx}
                          type="button"
                          onClick={() =>
                            dispatch({ type: "QUICK_CHECK_ANSWER", choiceIndex: cIdx })
                          }
                          style={{
                            padding: "0.42rem 0.5rem",
                            borderRadius: "0.65rem",
                            border: `1.5px solid ${
                              showRightHighlight
                                ? "#10b981"
                                : isChosen
                                  ? "#f59e0b"
                                  : "rgba(148, 163, 184, 0.35)"
                            }`,
                            background: showRightHighlight
                              ? "rgba(16, 185, 129, 0.25)"
                              : isChosen
                                ? "rgba(245, 158, 11, 0.22)"
                                : "rgba(30, 41, 59, 0.85)",
                            color: "#f8fafc",
                            fontSize: "0.78rem",
                            fontWeight: 700,
                            cursor: "pointer",
                            textAlign: "left",
                            touchAction: "manipulation",
                          }}
                        >
                          <span style={{ color: "#fbbf24", marginRight: "0.3rem" }}>
                            {idx + 1}.
                          </span>
                          {showLine(ch, lang)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div
              style={{
                width: "100%",
                height: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.75rem",
              }}
            >
              {renderMode === "3d" ? (
                <div style={{ width: "100%", flex: 1, minHeight: "150px", position: "relative" }}>
                  <ThreeSceneLazy spec={null} onFallback={handleWebglFallback} />
                </div>
              ) : (
                <div style={{ fontSize: "3.5rem" }} aria-hidden>
                  {phase === "FEEDBACK_CORRECT" ? "🎉" : "🎙️"}
                </div>
              )}

              {(phase === "READY" || phase === "GREETING" || phase === "LISTEN_TOPIC") && (
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "center",
                    gap: "0.45rem",
                    zIndex: 4,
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
                        background: "rgba(15, 23, 42, 0.85)",
                        border: "1px solid #334155",
                        borderRadius: "999px",
                        color: "#e2e8f0",
                        fontSize: "0.82rem",
                        fontWeight: 600,
                        padding: "0.35rem 0.75rem",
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

        {/* Right / Bottom: Conversation, Cross-Questions, Controls & Mic */}
        <aside className="bks-control-pane">
          {/* Conversation & Caption Block */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <LiveTranscript
              interim={ctx.interimTranscript}
              last={ctx.lastTranscript}
            />
            <Caption text={ctx.caption} />

            {/* 4-5 Interactive Key Facts & Tap-to-Cross-Question Chips */}
            {canCrossQuestion &&
              activeStep?.facts &&
              activeStep.facts.length > 0 &&
              !isAskingPhase && (
                <div
                  style={{
                    maxHeight: "148px",
                    overflowY: "auto",
                    background: "rgba(15, 23, 42, 0.72)",
                    border: "1px solid rgba(99, 102, 241, 0.35)",
                    borderRadius: "0.75rem",
                    padding: "0.5rem 0.65rem",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.35rem",
                  }}
                >
                  <div
                    style={{
                      fontSize: "0.72rem",
                      fontWeight: 800,
                      letterSpacing: "0.04em",
                      textTransform: "uppercase",
                      color: "#a5b4fc",
                    }}
                  >
                    ✨ {lang === "en" ? "Key Facts (Tap any to ask deeper)" : "ज़्यादा जानें (किसी भी point पर दबाकर सवाल पूछो)"}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                    {activeStep.facts.slice(0, 5).map((fact, idx) => {
                      const fText = showLine(fact, lang);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            dispatch({
                              type: "ASK_SUBMIT",
                              question: lang === "en" ? `Explain in detail: ${fText}` : `Iske baare mein detail mein batao: ${fText}`,
                            })
                          }
                          style={{
                            textAlign: "left",
                            background: "rgba(30, 41, 59, 0.72)",
                            border: "1px solid rgba(148, 163, 184, 0.2)",
                            borderRadius: "0.55rem",
                            padding: "0.32rem 0.55rem",
                            color: "#e2e8f0",
                            fontSize: "0.78rem",
                            lineHeight: 1.35,
                            cursor: "pointer",
                          }}
                        >
                          <strong style={{ color: "#fbbf24" }}>{idx + 1}. </strong>
                          {fText}
                        </button>
                      );
                    })}
                  </div>

                  {activeStep.suggestedQuestions && activeStep.suggestedQuestions.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem", marginTop: "0.15rem" }}>
                      {activeStep.suggestedQuestions.slice(0, 3).map((sq, i) => {
                        const qText = showLine(sq, lang);
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => dispatch({ type: "ASK_SUBMIT", question: qText })}
                            style={{
                              background: "rgba(79, 70, 229, 0.28)",
                              border: "1px solid rgba(129, 140, 248, 0.55)",
                              borderRadius: "999px",
                              padding: "0.22rem 0.6rem",
                              color: "#c7d2fe",
                              fontSize: "0.74rem",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            💬 {qText}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

            {/* Cross-Question Q&A History Strip */}
            {ctx.qaHistory.length > 0 && (
              <div
                style={{
                  maxHeight: "110px",
                  overflowY: "auto",
                  background: "rgba(15, 23, 42, 0.65)",
                  border: "1px solid #334155",
                  borderRadius: "0.75rem",
                  padding: "0.5rem 0.7rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.3rem",
                  fontSize: "0.8rem",
                }}
              >
                {ctx.qaHistory.slice(-4).map((m, i) => (
                  <div
                    key={i}
                    style={{
                      color: m.role === "user" ? "#93c5fd" : "#fef3c7",
                    }}
                  >
                    <strong>{m.role === "user" ? "You: " : "Tutor: "}</strong>
                    {m.text}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Direct Cross-Question Box whenever a visual / lesson is active */}
          {canCrossQuestion && (
            <form
              onSubmit={handleCrossQuestionSubmit}
              style={{
                display: "flex",
                gap: "0.45rem",
                width: "100%",
              }}
            >
              <input
                type="text"
                value={askInput}
                onChange={(e) => setAskInput(e.target.value)}
                placeholder={ui.askPlaceholder}
                aria-label={ui.askPlaceholder}
                style={{
                  flex: 1,
                  minHeight: "46px",
                  padding: "0.45rem 0.75rem",
                  borderRadius: "0.75rem",
                  border: "1px solid #4f46e5",
                  background: "rgba(15, 23, 42, 0.9)",
                  color: "var(--color-text)",
                  fontSize: "0.9rem",
                }}
              />
              <button
                type="submit"
                style={{
                  minHeight: "46px",
                  padding: "0.45rem 0.85rem",
                  borderRadius: "0.75rem",
                  border: "none",
                  background: "#4f46e5",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: "0.88rem",
                  cursor: "pointer",
                  touchAction: "manipulation",
                }}
              >
                💬
              </button>
            </form>
          )}

          {/* Contextual Controls + Giant Mic */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "0.55rem",
            }}
          >
            {isAskingPhase && (
              <button
                type="button"
                onClick={() => dispatch({ type: "CLOSE_ASK" })}
                style={{
                  width: "100%",
                  minHeight: "50px",
                  borderRadius: "0.75rem",
                  border: "1px solid #10b981",
                  background: "#064e3b",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: "0.95rem",
                  cursor: "pointer",
                }}
              >
                ↩ {ui.backToLesson}
              </button>
            )}

            {showControlBar && (
              <ControlBar
                lang={lang}
                paused={phase === "PAUSED"}
                onCommand={(command) => dispatch({ type: "COMMAND", command })}
                onResume={() => dispatch({ type: "RESUME" })}
                onAskDoubt={() => dispatch({ type: "START_ASK" })}
              />
            )}

            {phase === "LISTEN_CHOICE" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", width: "100%" }}>
                <ChoiceButtons
                  prominent={ctx.choiceButtonsProminent}
                  options={[
                    {
                      label: `💬 ${ui.askDoubt}`,
                      onClick: () => dispatch({ type: "START_ASK" }),
                      primary: true,
                    },
                    {
                      label: ui.newTopic,
                      onClick: () => dispatch({ type: "CHOICE_NEW_TOPIC" }),
                    },
                  ]}
                />
                <button
                  type="button"
                  onClick={() => dispatch({ type: "COMMAND", command: "repeat" })}
                  style={{
                    minHeight: "44px",
                    borderRadius: "0.75rem",
                    border: "1px solid #334155",
                    background: "rgba(30, 41, 59, 0.85)",
                    color: "#e2e8f0",
                    fontWeight: 700,
                    fontSize: "0.9rem",
                    cursor: "pointer",
                  }}
                >
                  🔄 {ui.phirSe}
                </button>
              </div>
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
                    right: "0.25rem",
                    bottom: "1.6rem",
                    width: "48px",
                    height: "48px",
                    borderRadius: "50%",
                    border: "1px solid #334155",
                    background: showKeyboard
                      ? "var(--color-primary)"
                      : "var(--color-surface)",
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
        </aside>
      </div>

      <DebugDrawer state={state} dispatch={dispatch} />
    </main>
  );
}
