"use client";
// components/VoiceStage.tsx — full-screen responsive 3D/2D voice & cross-question stage

import React, { useState, useCallback, useEffect } from "react";
import {
  ArrowLeft,
  Box,
  Flame,
  Globe,
  Home,
  Keyboard,
  MessageCircle,
  RotateCcw,
  Shapes,
  SlidersHorizontal,
  Sparkles,
  VolumeX,
  WifiOff,
  Zap,
} from "lucide-react";
import { getPack, showLine } from "@/lib/i18n";
import { TOPICS } from "@/lib/lessons";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Field } from "@/components/ui/Field";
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
    if (!q || phase === "ASK_FETCHING") return;
    dispatch({ type: "ASK_SUBMIT", question: q });
    setAskInput("");
  };

  return (
    <main className="bks-shell">
      {/* Full-Width Top Bar */}
      <header className="bks-header">
        <div className="bks-header-group">
          <Chip
            className="bks-header-pill bks-header-pill--home"
            onClick={() => dispatch({ type: "HOME" })}
            aria-label="Home"
          >
            <Home size={18} strokeWidth={2.2} aria-hidden />
          </Chip>

          <span className="bks-wordmark">BolKeSeekho</span>

          {ctx.topicsExploredCount >= 1 && (
            <span
              className="bks-header-pill bks-header-pill--streak"
              title={
                lang === "en"
                  ? `${ctx.topicsExploredCount} topics explored`
                  : `${ctx.topicsExploredCount} topics seekhe`
              }
              aria-label={
                lang === "en"
                  ? `${ctx.topicsExploredCount} topics explored`
                  : `${ctx.topicsExploredCount} topics seekhe`
              }
            >
              <Flame size={15} strokeWidth={2.2} aria-hidden />
              <span>{ctx.topicsExploredCount}</span>
              <span className="bks-header-label">
                {ctx.topicsExploredCount === 1 ? "topic" : "topics"}
              </span>
            </span>
          )}
        </div>

        <div className="bks-header-group">
          {/* 3D / 2D SVG Toggle */}
          <Chip
            active={renderMode === "3d"}
            className={`bks-header-pill ${
              renderMode === "3d" ? "bks-header-pill--active" : ""
            }`}
            onClick={() => setRenderMode((m) => (m === "3d" ? "2d" : "3d"))}
            aria-label="Toggle 3D or 2D visuals"
          >
            {renderMode === "3d" ? (
              <Box size={16} strokeWidth={2.2} aria-hidden />
            ) : (
              <Shapes size={16} strokeWidth={2.2} aria-hidden />
            )}
            <span className="bks-header-label">
              {renderMode === "3d" ? "3D" : "2D"}
            </span>
          </Chip>

          <Chip
            className="bks-header-pill"
            onClick={() => setShowLangPicker(true)}
            aria-label="Change language"
          >
            <Globe size={16} strokeWidth={2.2} aria-hidden />
            <span className="bks-header-label">
              {ctx.lang === "hi"
                ? "हिन्दी"
                : ctx.lang === "hinglish"
                ? "Hinglish"
                : "English"}
            </span>
          </Chip>

          <span
            className={`bks-header-pill ${
              aiActive ? "bks-header-pill--ai" : "bks-header-pill--offline"
            }`}
            title={
              aiActive
                ? "AI mode active"
                : "Offline library mode — set LLM_API_KEY in .env.local to enable AI"
            }
            aria-label={aiActive ? ui.aiLabel : ui.offlineLabel}
          >
            {aiActive ? (
              <Sparkles size={15} strokeWidth={2.2} aria-hidden />
            ) : (
              <WifiOff size={15} strokeWidth={2.2} aria-hidden />
            )}
            <span className="bks-header-label">
              {aiActive ? ui.aiLabel : ui.offlineLabel}
            </span>
          </span>
        </div>
      </header>

      {/* Captions-only notice */}
      {ctx.capabilities.ttsMode === "captions-only" && (
        <div className="bks-captions-banner">
          <VolumeX size={14} strokeWidth={2.2} aria-hidden />
          <span>{showLine(pack.soundUnavailable, lang)}</span>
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
                  color: "var(--ink)",
                  background: "var(--paper)",
                  padding: "4px 12px",
                  borderRadius: "var(--radius-pill)",
                  border: "var(--border-ink)",
                  maxWidth: "58%",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {showLine(ctx.lesson.title, lang)}
              </span>

              {showStepProgress && (
                <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                  {Array.from({ length: totalSteps }, (_, idx) => (
                    <span
                      key={idx}
                      style={{
                        width: idx === ctx.stepIndex ? "20px" : "8px",
                        height: "8px",
                        borderRadius: "var(--radius-pill)",
                        background:
                          idx <= ctx.stepIndex ? "var(--sun)" : "var(--ink-soft)",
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
                padding: "24px",
                borderRadius: "var(--radius-card)",
                background: "var(--paper)",
                color: "var(--ink)",
                border: "var(--border-ink)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "12px",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "2.4rem" }} className="bks-lit-pulse" aria-hidden>
                🧠
              </div>
              <div style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem", fontWeight: 800, color: "var(--ink)" }}>
                {ctx.candidateTopic?.label ?? "..."}
              </div>
              <div style={{ fontSize: "0.92rem", color: "var(--ink-soft)", minHeight: "1.4em" }}>
                {ui.buildStages[buildStageIdx]}
              </div>
              <div style={{ display: "flex", gap: "8px", width: "100%", maxWidth: "260px" }}>
                {[0, 1, 2, 3].map((idx) => (
                  <span
                    key={idx}
                    style={{
                      flex: 1,
                      height: "6px",
                      borderRadius: "var(--radius-pill)",
                      background: idx <= buildStageIdx ? "var(--vermillion)" : "var(--sage)",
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
                        bottom: "4px",
                        right: "8px",
                        fontSize: "0.75rem",
                        color: "var(--cream)",
                        pointerEvents: "none",
                      }}
                    >
                      {ui.dragHint3d}
                    </span>
                    {activeVisual.patch?.badge && (
                      <span
                        style={{
                          position: "absolute",
                          bottom: "4px",
                          left: "8px",
                          fontSize: "0.76rem",
                          fontWeight: 700,
                          color: "var(--ink)",
                          background: "var(--sun)",
                          border: "var(--border-ink)",
                          borderRadius: "var(--radius-pill)",
                          padding: "4px 12px",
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
                <div className="bks-sim-bar bks-control-pulse">
                  <span className="bks-sim-label">
                    <SlidersHorizontal size={15} strokeWidth={2.2} aria-hidden />
                    <span>{showLine(stepControl.label, lang)}</span>
                  </span>
                  {stepControl.kind === "slider" ? (
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flex: 1, maxWidth: "280px" }}>
                      <input
                        type="range"
                        aria-label={showLine(stepControl.label, lang)}
                        min={stepControl.min ?? 0}
                        max={stepControl.max ?? 100}
                        step={((stepControl.max ?? 100) - (stepControl.min ?? 0)) <= 10 ? 0.5 : 1}
                        value={controlValue}
                        onChange={(e) => setControlValue(Number(e.target.value))}
                        style={{ flex: 1, accentColor: "var(--vermillion)", cursor: "pointer" }}
                      />
                      <span style={{ fontSize: "0.85rem", fontWeight: 800, color: "var(--vermillion-deep)", minWidth: "3.4rem", textAlign: "right" }}>
                        {controlValue}
                        {stepControl.unit ? ` ${stepControl.unit}` : ""}
                      </span>
                    </div>
                  ) : (
                    <Chip
                      tone={controlValue > 0.5 ? "leaf" : "default"}
                      onClick={() => setControlValue(controlValue > 0.5 ? 0 : 1)}
                    >
                      {controlValue > 0.5
                        ? stepControl.onLabel
                          ? showLine(stepControl.onLabel, lang)
                          : "ON"
                        : stepControl.offLabel
                          ? showLine(stepControl.offLabel, lang)
                          : "OFF"}
                    </Chip>
                  )}
                </div>
              )}

              {/* QuickCheck 3-Choice Per-Step Recall */}
              {showQuickCheck && activeStep?.quickCheck && (
                <div className="bks-quickcheck">
                  <div className="bks-quickcheck-prompt">
                    <Zap size={16} strokeWidth={2.2} aria-hidden />
                    <span>{showLine(activeStep.quickCheck.prompt, lang)}</span>
                  </div>
                  <div className="bks-quickcheck-grid">
                    {activeStep.quickCheck.choices.map((ch, idx) => {
                      const cIdx = idx as 0 | 1 | 2;
                      const isChosen = qcResult?.chosenIndex === cIdx;
                      const isRightAnswer = activeStep.quickCheck!.correctIndex === cIdx;
                      const showRightHighlight = Boolean(qcResult) && isRightAnswer;
                      return (
                        <Button
                          key={cIdx}
                          variant="secondary"
                          tone={showRightHighlight ? "leaf" : isChosen ? "sun" : "default"}
                          className={`bks-qc-btn ${
                            showRightHighlight ? "bks-qc-btn--correct" : ""
                          }`.trim()}
                          onClick={() =>
                            dispatch({ type: "QUICK_CHECK_ANSWER", choiceIndex: cIdx })
                          }
                        >
                          <span className="bks-qc-num">{idx + 1}.</span>
                          <span>{showLine(ch, lang)}</span>
                        </Button>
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
                <div className="bks-idle-topics">
                  {TOPICS.map((t, idx) => (
                    <Chip
                      key={t.id}
                      tone={idx % 2 === 0 ? "sky" : "blush"}
                      onClick={() =>
                        dispatch({
                          type: "TEXT_SUBMIT",
                          text: showLine(t.title, lang),
                        })
                      }
                    >
                      {t.icon} {showLine(t.title, lang).split("(")[0]!.trim()}
                    </Chip>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right / Bottom: Conversation, Cross-Questions, Controls & Mic */}
        <aside className="bks-control-pane">
          {/* Conversation & Caption Block */}
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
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
                <div className="bks-facts-box">
                  <div className="bks-facts-title">{ui.keyFactsTitle}</div>
                  <div className="bks-facts-list">
                    {activeStep.facts.slice(0, 5).map((fact, idx) => {
                      const fText = showLine(fact, lang);
                      return (
                        <Button
                          key={idx}
                          variant="secondary"
                          className="bks-fact-btn"
                          onClick={() =>
                            dispatch({
                              type: "ASK_SUBMIT",
                              question:
                                lang === "en"
                                  ? `Explain in detail: ${fText}`
                                  : `Iske baare mein detail mein batao: ${fText}`,
                            })
                          }
                        >
                          <span className="bks-fact-num">{idx + 1}.</span>
                          <span>{fText}</span>
                        </Button>
                      );
                    })}
                  </div>

                  {activeStep.suggestedQuestions && activeStep.suggestedQuestions.length > 0 && (
                    <div className="bks-sq-list">
                      {activeStep.suggestedQuestions.slice(0, 3).map((sq, i) => {
                        const qText = showLine(sq, lang);
                        return (
                          <Chip
                            key={i}
                            tone="sage"
                            onClick={() => dispatch({ type: "ASK_SUBMIT", question: qText })}
                          >
                            <MessageCircle size={13} strokeWidth={2.2} aria-hidden />
                            <span>{qText}</span>
                          </Chip>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

            {/* Cross-Question Q&A History Strip */}
            {ctx.qaHistory.length > 0 && (
              <div className="bks-qa-history">
                {ctx.qaHistory.slice(-4).map((m, i) => (
                  <div
                    key={i}
                    className={
                      m.role === "user" ? "bks-qa-msg--user" : "bks-qa-msg--tutor"
                    }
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
            <form onSubmit={handleCrossQuestionSubmit} className="bks-form-row">
              <Field
                label={ui.askFieldLabel}
                type="text"
                maxLength={300}
                disabled={phase === "ASK_FETCHING"}
                value={askInput}
                onChange={(e) => setAskInput(e.target.value)}
                placeholder={ui.askPlaceholder}
                aria-label={ui.askPlaceholder}
              />
              <Button
                type="submit"
                variant="primary"
                disabled={!askInput.trim() || phase === "ASK_FETCHING"}
                aria-label={ui.askDoubt}
              >
                <MessageCircle size={18} strokeWidth={2.2} aria-hidden />
              </Button>
            </form>
          )}

          {/* Contextual Controls + Giant Mic */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "8px",
            }}
          >
            {isAskingPhase && (
              <Button
                variant="primary"
                tone="leaf"
                fullWidth
                onClick={() => dispatch({ type: "CLOSE_ASK" })}
              >
                <ArrowLeft size={18} strokeWidth={2.2} aria-hidden />
                <span>{ui.backToLesson}</span>
              </Button>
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
              <div className="bks-choice-stack">
                <ChoiceButtons
                  prominent={ctx.choiceButtonsProminent}
                  options={[
                    {
                      label: ui.askDoubt,
                      onClick: () => dispatch({ type: "START_ASK" }),
                      primary: true,
                    },
                    {
                      label: ui.newTopic,
                      onClick: () => dispatch({ type: "CHOICE_NEW_TOPIC" }),
                    },
                  ]}
                />
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => dispatch({ type: "COMMAND", command: "repeat" })}
                >
                  <RotateCcw size={16} strokeWidth={2.2} aria-hidden />
                  <span>{ui.phirSe}</span>
                </Button>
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
              <div className="bks-dock-row">
                <MicButton
                  state={micState}
                  lang={lang}
                  showHint={phase === "READY"}
                  onTap={() => dispatch({ type: "MIC_TAP" })}
                />
                <Button
                  variant="secondary"
                  className={`bks-keyboard-btn ${
                    showKeyboard ? "bks-keyboard-btn--active" : ""
                  }`.trim()}
                  onClick={() => setShowKeyboard((k) => !k)}
                  aria-label="Toggle keyboard input"
                >
                  <Keyboard size={20} strokeWidth={2.2} aria-hidden />
                </Button>
              </div>
            )}
          </div>
        </aside>
      </div>

      <DebugDrawer state={state} dispatch={dispatch} />
    </main>
  );
}
