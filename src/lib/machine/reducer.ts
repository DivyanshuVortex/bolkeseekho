// machine/reducer.ts — pure voice state machine (spec §7)
// Zero side effects: returns new state + declarative Effect[] descriptions.

import {
  ANSWER_SILENCE_MS,
  COMMAND_WINDOW_MS,
  LOW_CONFIDENCE,
  MAX_CONFIRM_NOS,
  MAX_LISTEN_FAILS,
  MAX_RETEACH,
  NO_SPEECH_MS,
  STRONG_MATCH,
  TTS_RATE,
} from "@/lib/constants";
import { fmt, getPack, rotate, sayLine, showLine } from "@/lib/i18n";
import { getLessonByTopicId, getTopicById, TOPICS } from "@/lib/lessons";
import { evaluate } from "@/lib/answers/evaluate";
import { parseNumbersAndFractions } from "@/lib/answers/numbers";
import { detectMix } from "@/lib/nlu/detectMix";
import {
  detectCommand,
  detectPostCorrectChoice,
  detectYesNo,
  detectYesNoAcross,
  extractTopicLabel,
  isStruggling,
} from "@/lib/nlu/intents";
import { checkSafety } from "@/lib/nlu/safety";
import {
  isStrongTopicMatch,
  matchTopicAcrossAlternatives,
} from "@/lib/nlu/topics";
import type {
  Capabilities,
  CommandKind,
  Lang,
  Lesson,
  Line,
  Question,
  TopicMeta,
  UnderstandResponse,
  JudgeResponse,
  VisualSpec,
} from "@/lib/types";
import type { Effect } from "@/lib/machine/effects";

// ---------------------------------------------------------------------------
// Phases & Context
// ---------------------------------------------------------------------------

export type MachinePhase =
  | "BOOT"
  | "UNSUPPORTED"
  | "LANG_SELECT"
  | "READY"
  | "GREETING"
  | "LISTEN_TOPIC"
  | "RETRY_LISTEN_SPEAK"
  | "STEER"
  | "CONFIRM_SPEAK"
  | "LISTEN_CONFIRM"
  | "CONFIRM_NO_SPEAK"
  | "CONFIRM_CLARIFY_SPEAK"
  | "TOPIC_GRID"
  | "BUILD"
  | "LESSON_STEP"
  | "COMMAND_WINDOW"
  | "PAUSED"
  | "QUESTION_SPEAK"
  | "LISTEN_ANSWER"
  | "HINT_OFFER"
  | "LISTEN_HINT"
  | "HINT_SPEAK"
  | "RETEACH_INTRO"
  | "RETEACH_SAY"
  | "RETEACH_REASK"
  | "FEEDBACK_CORRECT"
  | "LISTEN_CHOICE"
  | "GRACEFUL_EXIT"
  | "NO_MIC_HELP"
  | "ERROR_RECOVERABLE"
  | "ASK_LISTEN"
  | "ASK_FETCHING"
  | "ASK_SPEAK";

export interface QaMessage {
  role: "user" | "assistant";
  text: string;
}

export interface MachineContext {
  lang: Lang;
  activeLang: Lang;
  capabilities: Capabilities;
  aiEnabled: boolean;
  forceOffline: boolean;
  activeRequestId: number;
  candidateTopic?: {
    topicId?: string;
    label: string;
    struggling: boolean;
  };
  conceptFallback?: {
    topicLabel: string;
  };
  topic?: TopicMeta;
  lesson?: Lesson;
  customVisual?: VisualSpec;
  qaHistory: QaMessage[];
  returnPhaseAfterAsk?: MachinePhase;
  stepIndex: number;
  listenFails: number;
  confirmNos: number;
  confirmUnclearCount: number;
  reteachCount: number;
  reteachLineIndex: number;
  hintUsed: boolean;
  usingHarderQuestion: boolean;
  slowerMode: boolean;
  slowerModeRate: number;
  highlightedIds: string[];
  quickCheckResult?: { stepIndex: number; chosenIndex: number; correct: boolean };
  quickCheckStats: { correct: number; total: number };
  topicHistory: string[];
  topicsExploredCount: number;
  interruptMode: "full-duplex" | "command-window";
  bargeInErrors: number;
  flippedLocale: boolean;
  lastTranscript: string;
  interimTranscript: string;
  caption: string;
  showAiKeyNote: boolean;
  choiceButtonsProminent: boolean;
  steerKind: "off-topic" | "self-harm";
  praiseCounter: number;
  retryCounter: number;
  lastMisconception?: string;
  lastError?: string;
}

export interface MachineState {
  phase: MachinePhase;
  context: MachineContext;
  effects: Effect[];
  seq: number;
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------

export interface AlternativeInput {
  transcript: string;
  confidence: number;
}

export type MachineEvent =
  | {
      type: "BOOT_COMPLETE";
      capabilities: Capabilities;
      savedLang: Lang | null;
      aiEnabled: boolean;
    }
  | { type: "SELECT_LANG"; lang: Lang }
  | { type: "AUTOPLAY_OK" }
  | { type: "AUTOPLAY_BLOCKED" }
  | { type: "MIC_TAP" }
  | { type: "HOME" }
  | { type: "INTERIM"; text: string }
  | {
      type: "TRANSCRIPT";
      transcript: string;
      alternatives?: AlternativeInput[];
      confidence?: number;
    }
  | { type: "TEXT_SUBMIT"; text: string }
  | { type: "SILENCE" }
  | { type: "TIMER_EXPIRED" }
  | { type: "SPEECH_END" }
  | { type: "SELECT_TOPIC"; topicId: string }
  | { type: "COMMAND"; command: CommandKind }
  | { type: "RESUME" }
  | { type: "CHOICE_HARDER" }
  | { type: "CHOICE_NEW_TOPIC" }
  | { type: "GO_SLOWER" }
  | { type: "CANCEL_BUILD" }
  | { type: "RETRY_MIC" }
  | { type: "NO_MIC"; error?: string }
  | { type: "NETWORK_ERROR"; error?: string }
  | { type: "UNDERSTAND_OK"; result: UnderstandResponse; requestId?: number }
  | { type: "UNDERSTAND_FAIL"; requestId?: number }
  | { type: "LESSON_OK"; lesson: Lesson; requestId?: number }
  | { type: "LESSON_FAIL"; requestId?: number }
  | { type: "JUDGE_OK"; result: JudgeResponse; requestId?: number }
  | { type: "JUDGE_FAIL"; requestId?: number }
  | { type: "START_ASK" }
  | { type: "ASK_SUBMIT"; question: string }
  | { type: "ASK_OK"; answer: Line; visual?: VisualSpec; requestId?: number }
  | { type: "ASK_FAIL"; requestId?: number }
  | { type: "CLOSE_ASK" }
  | { type: "BARGE_IN"; transcript: string }
  | { type: "BARGE_IN_ERROR" }
  | { type: "DEBUG_TOGGLE_INTERRUPT" }
  | { type: "DEBUG_TOGGLE_OFFLINE" }
  | { type: "HIGHLIGHT_PARTS"; ids: string[] }
  | { type: "CAPTION_UPDATE"; text: string }
  | { type: "QUICK_CHECK_ANSWER"; choiceIndex: 0 | 1 | 2 }
  | { type: "PROGRESS_UPDATED"; topicsCount: number };

// ---------------------------------------------------------------------------
// Initial State
// ---------------------------------------------------------------------------

const DEFAULT_CAPABILITIES: Capabilities = {
  hasSTT: true,
  hasTTS: true,
  isSecure: true,
  ttsMode: "voice",
  sttLocale: "hi-IN",
};

export function createInitialState(): MachineState {
  return {
    phase: "BOOT",
    context: {
      lang: "hi",
      activeLang: "hi",
      capabilities: DEFAULT_CAPABILITIES,
      aiEnabled: false,
      forceOffline: false,
      activeRequestId: 0,
      qaHistory: [],
      stepIndex: 0,
      listenFails: 0,
      confirmNos: 0,
      confirmUnclearCount: 0,
      reteachCount: 0,
      reteachLineIndex: 0,
      hintUsed: false,
      usingHarderQuestion: false,
      slowerMode: false,
      slowerModeRate: TTS_RATE,
      highlightedIds: [],
      quickCheckStats: { correct: 0, total: 0 },
      topicHistory: [],
      topicsExploredCount: 0,
      interruptMode: "full-duplex",
      bargeInErrors: 0,
      flippedLocale: false,
      lastTranscript: "",
      interimTranscript: "",
      caption: "",
      showAiKeyNote: false,
      choiceButtonsProminent: false,
      steerKind: "off-topic",
      praiseCounter: 0,
      retryCounter: 0,
    },
    effects: [],
    seq: 0,
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function next(
  state: MachineState,
  phase: MachinePhase,
  patch: Partial<MachineContext>,
  effects: Effect[]
): MachineState {
  return {
    phase,
    context: { ...state.context, ...patch },
    effects,
    seq: state.seq + 1,
  };
}

function speakEffect(
  line: Line,
  lang: Lang,
  slowerModeOrRate: boolean | number = false,
  allowBargeIn = false,
  focusList?: string[][]
): Effect {
  const rate =
    typeof slowerModeOrRate === "number"
      ? slowerModeOrRate
      : slowerModeOrRate
        ? 0.72
        : TTS_RATE;
  return {
    type: "SPEAK",
    text: showLine(line, lang),
    speechText: sayLine(line, lang),
    lang,
    rate,
    allowBargeIn,
    focusList,
  };
}

function speakTextEffect(
  text: string,
  speechText: string,
  lang: Lang,
  slowerModeOrRate: boolean | number = false,
  allowBargeIn = false,
  focusList?: string[][]
): Effect {
  const rate =
    typeof slowerModeOrRate === "number"
      ? slowerModeOrRate
      : slowerModeOrRate
        ? 0.72
        : TTS_RATE;
  return {
    type: "SPEAK",
    text,
    speechText,
    lang,
    rate,
    allowBargeIn,
    focusList,
  };
}

function activeAi(ctx: MachineContext): boolean {
  return ctx.aiEnabled && !ctx.forceOffline;
}

function currentQuestion(ctx: MachineContext): Question | undefined {
  if (!ctx.lesson?.question) return undefined;
  if (ctx.usingHarderQuestion && ctx.lesson.question.harder) {
    return ctx.lesson.question.harder;
  }
  return ctx.lesson.question;
}

function isSpeakingPhase(phase: MachinePhase): boolean {
  return (
    phase === "GREETING" ||
    phase === "RETRY_LISTEN_SPEAK" ||
    phase === "STEER" ||
    phase === "CONFIRM_SPEAK" ||
    phase === "CONFIRM_NO_SPEAK" ||
    phase === "CONFIRM_CLARIFY_SPEAK" ||
    phase === "LESSON_STEP" ||
    phase === "QUESTION_SPEAK" ||
    phase === "HINT_OFFER" ||
    phase === "HINT_SPEAK" ||
    phase === "RETEACH_INTRO" ||
    phase === "RETEACH_SAY" ||
    phase === "RETEACH_REASK" ||
    phase === "FEEDBACK_CORRECT" ||
    phase === "GRACEFUL_EXIT" ||
    phase === "ASK_SPEAK"
  );
}

/** Detect explicit topic-switch phrasing even when a lesson is active. */
function isExplicitTopicSwitchUtterance(text: string): boolean {
  const lower = text.trim().toLowerCase();
  if (!lower) return false;
  return (
    /\b(i want to learn|want to learn|teach me|learn about|explain topic|new topic|switch to|seekhna hai|sikhna hai|padhna hai|sikhao|naya topic)\b/.test(
      lower
    ) || /सीखना|पढ़ना|सिखाओ|नया विषय|नया टॉपिक/.test(text)
  );
}

/** Verify an AI-returned lesson actually corresponds to the requested topic. */
function candidateMatchesLesson(
  candidate: MachineContext["candidateTopic"],
  lesson: Lesson
): boolean {
  if (!candidate) return true;
  if (candidate.topicId) {
    return lesson.topicId === candidate.topicId;
  }
  const stopWords = new Set([
    "the",
    "and",
    "for",
    "with",
    "about",
    "into",
    "from",
    "learn",
    "want",
    "teach",
    "what",
    "how",
    "why",
    "topic",
    "lesson",
    "mein",
    "aur",
    "hai",
    "kya",
  ]);
  const candWords = candidate.label
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097f\s-]/g, " ")
    .split(/[\s-]+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));
  if (candWords.length === 0) return true;

  // Never allow a custom unknown topic to silently swap to a hardcoded showcase topic
  if (lesson.topicId === "solar-system" && !candWords.some((w) => /^(sol|sun|plan|saur)/.test(w))) {
    return false;
  }
  if (lesson.topicId === "robotics" && !candWords.some((w) => /^(robo|sens|actu|moto)/.test(w))) {
    return false;
  }

  const hay = [
    lesson.topicId,
    lesson.title.en ?? "",
    lesson.title.roman ?? "",
    lesson.title.hi ?? "",
    lesson.steps[0]?.say.en ?? "",
  ]
    .join(" ")
    .toLowerCase();

  return candWords.some((w) => {
    const stem = w.length >= 5 ? w.slice(0, 5) : w;
    return hay.includes(w) || hay.includes(stem);
  });
}

/** Detect if an utterance looks like a cross-question / follow-up doubt. */
function isCrossQuestionUtterance(text: string): boolean {
  const lower = text.toLowerCase();
  if (lower.includes("?")) return true;
  return (
    /\b(big|bigger|biggest|small|smaller|smallest|hot|hottest|cold|far|farthest|ring|rings|why|how|which|compare|bada|chhota|chota|kaunsa|kaun-sa|kyon|kyunki|kitna|kitne|kiske)\b/.test(
      lower
    ) || /बड़ा|छोटा|कौन|क्यों|कितना|कितने|कैसा|कैसे/.test(text)
  );
}

function submitAsk(state: MachineState, question: string): MachineState {
  const ctx = state.context;
  const lang = resolveTurnLang(question, ctx.lang, ctx.activeLang);
  const baseTopicLabel = ctx.lesson
    ? showLine(ctx.lesson.title, lang)
    : ctx.topic
      ? showLine(ctx.topic.title, lang)
      : ctx.candidateTopic?.label ?? "General Science";
  const stepNote =
    ctx.lesson?.steps[ctx.stepIndex]?.say
      ? showLine(ctx.lesson.steps[ctx.stepIndex]!.say, lang).slice(0, 70)
      : "";
  const topicLabel = stepNote ? `${baseTopicLabel} (${stepNote})`.slice(0, 118) : baseTopicLabel;
  const returnPhase =
    ctx.returnPhaseAfterAsk ??
    (state.phase === "ASK_LISTEN" || state.phase === "ASK_SPEAK" || state.phase === "ASK_FETCHING"
      ? "LESSON_STEP"
      : state.phase);

  const nextRequestId = ctx.activeRequestId + 1;

  return next(
    state,
    "ASK_FETCHING",
    {
      activeRequestId: nextRequestId,
      activeLang: lang,
      lastTranscript: question,
      interimTranscript: "",
      returnPhaseAfterAsk: returnPhase,
      qaHistory: [...ctx.qaHistory.slice(-4), { role: "user", text: question }],
    },
    [
      { type: "CANCEL_ALL" },
      {
        type: "FETCH_ASK",
        requestId: nextRequestId,
        topicId: ctx.topic?.id ?? ctx.lesson?.topicId,
        topicLabel,
        question,
        lang,
        history: ctx.qaHistory.slice(-4),
      },
    ]
  );
}

/** Heard decision (spec §7). */
function wasHeard(
  transcript: string,
  confidence: number,
  bestTopicScore: number
): boolean {
  if (!transcript.trim()) return false;
  if (bestTopicScore >= STRONG_MATCH) return true;
  if (confidence > 0 && confidence < LOW_CONFIDENCE && bestTopicScore < 0.75) {
    return false;
  }
  return true;
}

function topicDisplayLabel(topicId: string | undefined, fallbackLabel: string, lang: Lang): string {
  if (topicId) {
    const meta = getTopicById(topicId);
    if (meta) return showLine(meta.title, lang);
  }
  return fallbackLabel;
}

function topicSpeechLabel(topicId: string | undefined, fallbackLabel: string, lang: Lang): string {
  if (topicId) {
    const meta = getTopicById(topicId);
    if (meta) return sayLine(meta.title, lang);
  }
  return fallbackLabel;
}

/**
 * Resolve active display language for a turn.
 * If the user explicitly chose "hinglish", Chrome's hi-IN STT outputs Devanagari script
 * even for Hinglish speech — keep "hinglish" display instead of flipping to Devanagari!
 */
function resolveTurnLang(
  transcript: string,
  preferredLang: Lang,
  currentActiveLang: Lang
): Lang {
  // When user explicitly selected English, never flip out of English from minor STT quirks
  if (preferredLang === "en") {
    return "en";
  }
  const detected = detectMix(transcript, currentActiveLang);
  if (preferredLang === "hinglish" && detected === "hi") {
    return "hinglish";
  }
  return detected;
}

// ---------------------------------------------------------------------------
// State transition helpers
// ---------------------------------------------------------------------------

function enterGreeting(state: MachineState, langOverride?: Lang): MachineState {
  const lang = langOverride ?? state.context.activeLang;
  const pack = getPack(lang);
  return next(
    state,
    "GREETING",
    {
      activeLang: lang,
      caption: showLine(pack.greeting, lang),
      listenFails: 0,
      confirmNos: 0,
      confirmUnclearCount: 0,
      showAiKeyNote: false,
    },
    [{ type: "CANCEL_ALL" }, speakEffect(pack.greeting, lang, state.context.slowerModeRate)]
  );
}

function enterListenTopic(state: MachineState): MachineState {
  return next(
    state,
    "LISTEN_TOPIC",
    { interimTranscript: "" },
    [
      {
        type: "LISTEN",
        lang: state.context.activeLang,
        timeoutMs: NO_SPEECH_MS,
        flippedLocale: state.context.flippedLocale,
        mode: "turn",
      },
    ]
  );
}

function enterTopicGrid(state: MachineState, showAiKeyNote = false): MachineState {
  const lang = state.context.activeLang;
  const pack = getPack(lang);
  const line = showAiKeyNote ? pack.aiNotSetNote : pack.pictureFallback;
  return next(
    state,
    "TOPIC_GRID",
    {
      caption: showLine(line, lang),
      showAiKeyNote,
      interimTranscript: "",
    },
    [
      { type: "CANCEL_ALL" },
      speakEffect(line, lang, state.context.slowerModeRate),
    ]
  );
}

function enterConfirmSpeak(
  state: MachineState,
  topicId: string | undefined,
  rawLabel: string,
  struggling: boolean
): MachineState {
  const lang = state.context.activeLang;
  const pack = getPack(lang);
  const tmpl = struggling ? pack.confirmStruggling : pack.confirmCurious;
  const dispTopic = topicDisplayLabel(topicId, rawLabel, lang);
  const spTopic = topicSpeechLabel(topicId, rawLabel, lang);
  const text = fmt(showLine(tmpl, lang), { topic: dispTopic });
  const speechText = fmt(sayLine(tmpl, lang), { topic: spTopic });

  return next(
    state,
    "CONFIRM_SPEAK",
    {
      candidateTopic: { topicId, label: rawLabel, struggling },
      caption: text,
      confirmUnclearCount: 0,
    },
    [{ type: "CANCEL_ALL" }, speakTextEffect(text, speechText, lang, state.context.slowerModeRate)]
  );
}

function enterNo3dFallback(state: MachineState, topicLabel: string): MachineState {
  const lang = state.context.activeLang;
  const pack = getPack(lang);
  const body = fmt(pack.ui.no3dModelBody, { topic: topicLabel });
  return next(
    state,
    "TOPIC_GRID",
    {
      lesson: undefined,
      topic: undefined,
      customVisual: undefined,
      qaHistory: [],
      returnPhaseAfterAsk: undefined,
      conceptFallback: { topicLabel },
      caption: body,
      showAiKeyNote: !state.context.aiEnabled,
    },
    [{ type: "CANCEL_ALL" }]
  );
}

function enterBuild(
  state: MachineState,
  topicId: string | undefined,
  label: string
): MachineState {
  const lang = state.context.activeLang;
  const topicMeta = topicId ? getTopicById(topicId) : undefined;
  const libLesson = topicId ? getLessonByTopicId(topicId) : undefined;
  const nextRequestId = state.context.activeRequestId + 1;

  // Library lesson is instant (spec §7)
  if (libLesson) {
    return startLesson(
      next(
        state,
        "BUILD",
        {
          activeRequestId: nextRequestId,
          topic: topicMeta,
          conceptFallback: undefined,
          customVisual: undefined,
          qaHistory: [],
        },
        []
      ),
      libLesson
    );
  }

  // AI mode: speak filler and fetch lesson
  if (activeAi(state.context)) {
    const pack = getPack(lang);
    return next(
      state,
      "BUILD",
      {
        activeRequestId: nextRequestId,
        topic: topicMeta,
        lesson: undefined,
        customVisual: undefined,
        conceptFallback: undefined,
        qaHistory: [],
        caption: showLine(pack.buildingLesson, lang),
      },
      [
        { type: "CANCEL_ALL" },
        speakEffect(pack.buildingLesson, lang, state.context.slowerModeRate),
        {
          type: "FETCH_LESSON",
          requestId: nextRequestId,
          topicId,
          topicLabel: label,
          lang,
          avoid: state.context.topicHistory.slice(-3),
        },
      ]
    );
  }

  // Offline mode and topic has no built-in lesson yet -> honest plain concept fallback
  return enterNo3dFallback(state, label);
}

function startLesson(state: MachineState, lesson: Lesson): MachineState {
  const step0 = lesson.steps[0];
  if (!step0) {
    return enterNo3dFallback(
      state,
      state.context.candidateTopic?.label ?? showLine(lesson.title, state.context.activeLang)
    );
  }
  const lang = state.context.activeLang;
  const initialHighlight =
    step0.focusPerSentence?.[0] ?? step0.visualPatch?.focusIds ?? [];
  return next(
    state,
    "LESSON_STEP",
    {
      lesson,
      customVisual: undefined,
      conceptFallback: undefined,
      qaHistory: [],
      returnPhaseAfterAsk: undefined,
      stepIndex: 0,
      reteachCount: 0,
      reteachLineIndex: 0,
      hintUsed: false,
      usingHarderQuestion: false,
      highlightedIds: initialHighlight,
      quickCheckResult: undefined,
      quickCheckStats: { correct: 0, total: 0 },
      caption: showLine(step0.say, lang),
      interimTranscript: "",
      showAiKeyNote: false,
    },
    [
      { type: "CANCEL_ALL" },
      speakEffect(
        step0.say,
        lang,
        state.context.slowerModeRate,
        state.context.interruptMode === "full-duplex",
        step0.focusPerSentence
      ),
    ]
  );
}

function enterLessonStep(state: MachineState, idx: number): MachineState {
  const lesson = state.context.lesson;
  if (!lesson) return enterTopicGrid(state);

  if (idx >= lesson.steps.length) {
    // Finish the lesson cleanly without a forced end quiz: celebrate and invite doubts/new topics
    const lang = state.context.activeLang;
    const pack = getPack(lang);
    const offerText = showLine(pack.offerAfterCorrect, lang);
    const offerSpeech = sayLine(pack.offerAfterCorrect, lang);
    const titleText = showLine(lesson.title, lang);
    const nextHistory =
      titleText && !state.context.topicHistory.includes(titleText)
        ? [...state.context.topicHistory, titleText].slice(-10)
        : state.context.topicHistory;
    const { correct, total } = state.context.quickCheckStats;
    const quickCheckScore = total > 0 ? Math.round((correct / total) * 100) : undefined;
    return next(
      state,
      "FEEDBACK_CORRECT",
      {
        caption: offerText,
        interimTranscript: "",
        choiceButtonsProminent: false,
        highlightedIds: [],
        topicHistory: nextHistory,
      },
      [
        { type: "CANCEL_ALL" },
        {
          type: "RECORD_PROGRESS",
          topicLabel: titleText,
          topicId: lesson.topicId,
          quickCheckScore,
        },
        speakTextEffect(
          offerText,
          offerSpeech,
          lang,
          state.context.slowerModeRate
        ),
      ]
    );
  }
  const safeIdx = Math.max(0, idx);
  const step = lesson.steps[safeIdx]!;
  const lang = state.context.activeLang;
  const initialHighlight =
    step.focusPerSentence?.[0] ?? step.visualPatch?.focusIds ?? [];

  return next(
    state,
    "LESSON_STEP",
    {
      stepIndex: safeIdx,
      caption: showLine(step.say, lang),
      interimTranscript: "",
      highlightedIds: initialHighlight,
      quickCheckResult:
        state.context.quickCheckResult?.stepIndex === safeIdx
          ? state.context.quickCheckResult
          : undefined,
    },
    [
      { type: "CANCEL_ALL" },
      speakEffect(
        step.say,
        lang,
        state.context.slowerModeRate,
        state.context.interruptMode === "full-duplex",
        step.focusPerSentence
      ),
    ]
  );
}

function enterQuestionSpeak(state: MachineState): MachineState {
  const q = currentQuestion(state.context);
  if (!q) return enterTopicGrid(state);

  const lang = state.context.activeLang;
  return next(
    state,
    "QUESTION_SPEAK",
    {
      caption: showLine(q.ask, lang),
      interimTranscript: "",
    },
    [{ type: "CANCEL_ALL" }, speakEffect(q.ask, lang, state.context.slowerModeRate, state.context.interruptMode === "full-duplex")]
  );
}

function enterListenAnswer(state: MachineState): MachineState {
  return next(
    state,
    "LISTEN_ANSWER",
    { interimTranscript: "" },
    [
      {
        type: "LISTEN",
        lang: state.context.activeLang,
        timeoutMs: ANSWER_SILENCE_MS,
        flippedLocale: state.context.flippedLocale,
        mode: "turn",
      },
    ]
  );
}

function enterReteach(state: MachineState): MachineState {
  const lesson = state.context.lesson;
  const idx = state.context.reteachCount;
  if (!lesson || idx >= MAX_RETEACH || !lesson.reteach?.[idx]) {
    return enterGracefulExit(state);
  }

  const lang = state.context.activeLang;
  const pack = getPack(lang);
  // First reteach always uses the signature line from spec §2; rotate on later tries
  const line =
    idx === 0 ? pack.wrongReteach : rotate(pack.retry, state.context.retryCounter);

  return next(
    state,
    "RETEACH_INTRO",
    {
      reteachLineIndex: 0,
      retryCounter: state.context.retryCounter + 1,
      caption: showLine(line, lang),
    },
    [{ type: "CANCEL_ALL" }, speakEffect(line, lang, state.context.slowerModeRate)]
  );
}

function enterGracefulExit(state: MachineState): MachineState {
  const lang = state.context.activeLang;
  const pack = getPack(lang);
  return next(
    state,
    "GRACEFUL_EXIT",
    {
      caption: showLine(pack.gracefulExit, lang),
      interimTranscript: "",
    },
    [{ type: "CANCEL_ALL" }, speakEffect(pack.gracefulExit, lang, state.context.slowerModeRate)]
  );
}

function enterFeedbackCorrect(state: MachineState, customFeedback?: string): MachineState {
  const lang = state.context.activeLang;
  const pack = getPack(lang);
  const praiseLine = rotate(pack.correct, state.context.praiseCounter);
  const praiseText = customFeedback ?? showLine(praiseLine, lang);
  const praiseSpeech = customFeedback ?? sayLine(praiseLine, lang);
  const offerText = showLine(pack.offerAfterCorrect, lang);
  const offerSpeech = sayLine(pack.offerAfterCorrect, lang);

  return next(
    state,
    "FEEDBACK_CORRECT",
    {
      praiseCounter: state.context.praiseCounter + 1,
      caption: `${praiseText} ${offerText}`,
      choiceButtonsProminent: false,
    },
    [
      { type: "CANCEL_ALL" },
      speakTextEffect(
        `${praiseText} ${offerText}`,
        `${praiseSpeech} ${offerSpeech}`,
        lang,
        state.context.slowerModeRate
      ),
    ]
  );
}

function evaluateAnswer(state: MachineState, utterance: string): MachineState {
  const q = currentQuestion(state.context);
  if (!q || !state.context.lesson) return enterTopicGrid(state);

  const res = evaluate(utterance, q.expected, q.wrong);
  if (res.verdict === "correct") {
    return enterFeedbackCorrect(state);
  }
  if (res.verdict === "wrong") {
    return enterReteach(
      next(state, state.phase, { lastMisconception: res.misconception }, [])
    );
  }

  // Unknown locally: in AI mode, ask /api/judge; offline, gently re-teach
  if (activeAi(state.context)) {
    const nextRequestId = state.context.activeRequestId + 1;
    return next(
      state,
      state.phase,
      { activeRequestId: nextRequestId },
      [
        {
          type: "FETCH_JUDGE",
          requestId: nextRequestId,
          lessonId: state.context.lesson.id,
          question: q,
          utterance,
          lang: state.context.activeLang,
        },
      ]
    );
  }

  return enterReteach(
    next(state, state.phase, { lastMisconception: "unknown" }, [])
  );
}

function handleTopicUtterance(
  state: MachineState,
  transcript: string,
  alternatives: AlternativeInput[],
  confidence: number
): MachineState {
  const lang = resolveTurnLang(transcript, state.context.lang, state.context.activeLang);
  const pack = getPack(lang);

  const alts =
    alternatives.length > 0
      ? alternatives
      : [{ transcript, confidence }];
  const { match } = matchTopicAcrossAlternatives(alts);
  const bestScore = match?.score ?? 0;

  // 1. Heard check
  if (!wasHeard(transcript, confidence, bestScore)) {
    const fails = state.context.listenFails + 1;
    const flipped = !state.context.flippedLocale;
    if (fails >= MAX_LISTEN_FAILS) {
      return enterTopicGrid(
        next(state, state.phase, { activeLang: lang, listenFails: fails, flippedLocale: flipped }, []),
        false
      );
    }
    return next(
      state,
      "RETRY_LISTEN_SPEAK",
      {
        activeLang: lang,
        listenFails: fails,
        flippedLocale: flipped,
        lastTranscript: transcript,
        caption: showLine(pack.notHeard, lang),
      },
      [{ type: "CANCEL_ALL" }, speakEffect(pack.notHeard, lang, state.context.slowerModeRate)]
    );
  }

  // 2. Safety & off-topic check first (never counts as a failure)
  const safety = checkSafety(transcript);
  if (!safety.safe || !safety.onTopic) {
    const steerLine = safety.selfHarm ? pack.selfHarmHelp : pack.offTopicSteer;
    return next(
      state,
      "STEER",
      {
        activeLang: lang,
        lastTranscript: safety.safe ? transcript : "",
        steerKind: safety.selfHarm ? "self-harm" : "off-topic",
        caption: showLine(steerLine, lang),
      },
      [{ type: "CANCEL_ALL" }, speakEffect(steerLine, lang, state.context.slowerModeRate)]
    );
  }

  // 3. Topic match
  const updatedState = next(
    state,
    state.phase,
    { activeLang: lang, lastTranscript: transcript, conceptFallback: undefined },
    []
  );

  if (isStrongTopicMatch(match)) {
    const label = topicDisplayLabel(match.topicId, match.matchedAlias, lang);
    const struggling = isStruggling(transcript);
    const withCand = next(
      updatedState,
      updatedState.phase,
      { candidateTopic: { topicId: match.topicId, label, struggling } },
      []
    );
    // Only pause to confirm when STT confidence was genuinely low; otherwise start teaching immediately!
    if (confidence > 0 && confidence < 0.65) {
      return enterConfirmSpeak(withCand, match.topicId, label, struggling);
    }
    return enterBuild(withCand, match.topicId, label);
  }

  // 4. Heard, no library topic match
  if (activeAi(updatedState.context)) {
    const nextRequestId = updatedState.context.activeRequestId + 1;
    return next(
      updatedState,
      "LISTEN_TOPIC",
      {
        activeRequestId: nextRequestId,
        candidateTopic: {
          topicId: undefined,
          label: extractTopicLabel(transcript) || transcript.trim().slice(0, 60),
          struggling: isStruggling(transcript),
        },
      },
      [
        { type: "CANCEL_ALL" },
        { type: "FETCH_UNDERSTAND", utterance: transcript, lang, requestId: nextRequestId },
      ]
    );
  }

  // Offline: count failure and go to TopicGrid with AI-not-set note at MAX_LISTEN_FAILS
  const fails = updatedState.context.listenFails + 1;
  if (fails >= MAX_LISTEN_FAILS) {
    return enterTopicGrid(
      next(updatedState, updatedState.phase, { listenFails: fails }, []),
      !updatedState.context.aiEnabled
    );
  }

  const label = extractTopicLabel(transcript);
  if (!label) {
    return next(
      updatedState,
      "RETRY_LISTEN_SPEAK",
      {
        listenFails: fails,
        flippedLocale: !updatedState.context.flippedLocale,
        caption: showLine(pack.notHeard, lang),
      },
      [{ type: "CANCEL_ALL" }, speakEffect(pack.notHeard, lang, updatedState.context.slowerMode)]
    );
  }

  // No AI key & unknown topic: show TopicGrid right away with helpful note
  return enterTopicGrid(updatedState, true);
}

// ---------------------------------------------------------------------------
// Main pure reducer
// ---------------------------------------------------------------------------

export function voiceReducer(
  state: MachineState,
  event: MachineEvent
): MachineState {
  const { phase, context: ctx } = state;

  // --- Stale async response guard ---
  if (
    (event.type === "UNDERSTAND_OK" ||
      event.type === "UNDERSTAND_FAIL" ||
      event.type === "LESSON_OK" ||
      event.type === "LESSON_FAIL" ||
      event.type === "JUDGE_OK" ||
      event.type === "JUDGE_FAIL" ||
      event.type === "ASK_OK" ||
      event.type === "ASK_FAIL") &&
    event.requestId !== undefined &&
    event.requestId !== ctx.activeRequestId
  ) {
    return state;
  }

  // --- Global events ---

  if (event.type === "INTERIM") {
    return {
      ...state,
      context: { ...ctx, interimTranscript: event.text },
    };
  }

  if (event.type === "HIGHLIGHT_PARTS") {
    return {
      ...state,
      context: { ...ctx, highlightedIds: event.ids },
    };
  }

  if (event.type === "CAPTION_UPDATE") {
    return {
      ...state,
      context: { ...ctx, caption: event.text },
    };
  }

  if (event.type === "PROGRESS_UPDATED") {
    return {
      ...state,
      context: { ...ctx, topicsExploredCount: event.topicsCount },
    };
  }

  if (event.type === "QUICK_CHECK_ANSWER") {
    const step = ctx.lesson?.steps[ctx.stepIndex];
    const qc = step?.quickCheck;
    if (!qc) return state;
    const correct = qc.correctIndex === event.choiceIndex;
    const alreadyAnswered = ctx.quickCheckResult?.stepIndex === ctx.stepIndex;
    const nextStats = alreadyAnswered
      ? ctx.quickCheckStats
      : {
          correct: ctx.quickCheckStats.correct + (correct ? 1 : 0),
          total: ctx.quickCheckStats.total + 1,
        };
    return next(
      state,
      "LESSON_STEP",
      {
        quickCheckResult: {
          stepIndex: ctx.stepIndex,
          chosenIndex: event.choiceIndex,
          correct,
        },
        quickCheckStats: nextStats,
        caption: showLine(qc.feedback, ctx.activeLang),
        interimTranscript: "",
      },
      [
        { type: "CANCEL_ALL" },
        speakEffect(qc.feedback, ctx.activeLang, ctx.slowerModeRate, false),
      ]
    );
  }

  if (event.type === "HOME") {
    const pack = getPack(ctx.lang);
    return next(
      state,
      "READY",
      {
        activeRequestId: ctx.activeRequestId + 1,
        activeLang: ctx.lang,
        candidateTopic: undefined,
        conceptFallback: undefined,
        topic: undefined,
        lesson: undefined,
        customVisual: undefined,
        qaHistory: [],
        returnPhaseAfterAsk: undefined,
        stepIndex: 0,
        listenFails: 0,
        confirmNos: 0,
        confirmUnclearCount: 0,
        reteachCount: 0,
        reteachLineIndex: 0,
        hintUsed: false,
        usingHarderQuestion: false,
        slowerMode: false,
        slowerModeRate: TTS_RATE,
        highlightedIds: [],
        quickCheckResult: undefined,
        quickCheckStats: { correct: 0, total: 0 },
        lastTranscript: "",
        interimTranscript: "",
        showAiKeyNote: false,
        choiceButtonsProminent: false,
        caption: showLine(pack.greeting, ctx.lang),
      },
      [{ type: "CANCEL_ALL" }]
    );
  }

  if (event.type === "SELECT_LANG") {
    if (phase === "LANG_SELECT" || phase === "BOOT") {
      const s = next(
        state,
        phase,
        { lang: event.lang, activeLang: event.lang },
        [{ type: "SAVE_LANG", lang: event.lang }]
      );
      return enterGreeting(s, event.lang);
    }
    const pack = getPack(event.lang);
    return next(
      state,
      phase,
      {
        lang: event.lang,
        activeLang: event.lang,
        caption:
          phase === "READY"
            ? showLine(pack.greeting, event.lang)
            : ctx.caption,
      },
      [{ type: "SAVE_LANG", lang: event.lang }]
    );
  }

  if (event.type === "NO_MIC") {
    const pack = getPack(ctx.activeLang);
    return next(
      state,
      "NO_MIC_HELP",
      {
        lastError: event.error,
        caption: showLine(pack.micPermissionDenied, ctx.activeLang),
        interimTranscript: "",
      },
      [{ type: "CANCEL_ALL" }, speakEffect(pack.micPermissionDenied, ctx.activeLang)]
    );
  }

  if (event.type === "NETWORK_ERROR") {
    const pack = getPack(ctx.activeLang);
    return next(
      state,
      "ERROR_RECOVERABLE",
      {
        lastError: event.error ?? "network",
        caption: showLine(pack.checkInternet, ctx.activeLang),
        interimTranscript: "",
      },
      [{ type: "CANCEL_ALL" }, speakEffect(pack.checkInternet, ctx.activeLang)]
    );
  }

  if (event.type === "START_ASK") {
    const pack = getPack(ctx.activeLang);
    const returnPhase =
      phase === "ASK_LISTEN" || phase === "ASK_SPEAK" || phase === "ASK_FETCHING"
        ? ctx.returnPhaseAfterAsk ?? "PAUSED"
        : phase === "LESSON_STEP" || phase === "COMMAND_WINDOW"
        ? "PAUSED"
        : phase;
    return next(
      state,
      "ASK_LISTEN",
      {
        returnPhaseAfterAsk: returnPhase,
        caption: pack.ui.askDoubtPrompt,
        interimTranscript: "",
      },
      [
        { type: "CANCEL_ALL" },
        {
          type: "LISTEN",
          lang: ctx.activeLang,
          timeoutMs: ANSWER_SILENCE_MS,
          flippedLocale: ctx.flippedLocale,
          mode: "turn",
        },
      ]
    );
  }

  if (event.type === "ASK_SUBMIT" && event.question.trim()) {
    return submitAsk(state, event.question.trim());
  }

  if (event.type === "CLOSE_ASK") {
    const backPhase = ctx.returnPhaseAfterAsk ?? (ctx.lesson ? "PAUSED" : "READY");
    if (backPhase === "PAUSED" && ctx.lesson) {
      return enterLessonStep(
        next(state, state.phase, { customVisual: undefined, returnPhaseAfterAsk: undefined }, []),
        ctx.stepIndex
      );
    }
    if (backPhase === "LISTEN_CHOICE") {
      return next(
        state,
        "LISTEN_CHOICE",
        { customVisual: undefined, returnPhaseAfterAsk: undefined },
        [{ type: "CANCEL_ALL" }]
      );
    }
    return next(
      state,
      backPhase,
      { customVisual: undefined, returnPhaseAfterAsk: undefined },
      [{ type: "CANCEL_ALL" }]
    );
  }

  if (event.type === "BARGE_IN_ERROR") {
    const errors = ctx.bargeInErrors + 1;
    const mode = errors >= 2 ? "command-window" : ctx.interruptMode;
    return {
      ...state,
      context: { ...ctx, bargeInErrors: errors, interruptMode: mode },
    };
  }

  // Global BARGE_IN: cancel speech and route transcript directly to the matching LISTEN state
  if (event.type === "BARGE_IN") {
    const cmd = detectCommand(event.transcript);
    if (cmd) {
      return voiceReducer(state, { type: "COMMAND", command: cmd });
    }
    if (
      phase === "QUESTION_SPEAK" ||
      phase === "HINT_SPEAK" ||
      phase === "RETEACH_INTRO" ||
      phase === "RETEACH_SAY" ||
      phase === "RETEACH_REASK"
    ) {
      return voiceReducer(
        next(state, "LISTEN_ANSWER", {}, [{ type: "CANCEL_ALL" }]),
        { type: "TRANSCRIPT", transcript: event.transcript, confidence: 0.9 }
      );
    }
    if (phase === "CONFIRM_SPEAK" || phase === "CONFIRM_CLARIFY_SPEAK") {
      return voiceReducer(
        next(state, "LISTEN_CONFIRM", {}, [{ type: "CANCEL_ALL" }]),
        { type: "TRANSCRIPT", transcript: event.transcript, confidence: 0.9 }
      );
    }
    if (phase === "FEEDBACK_CORRECT") {
      return voiceReducer(
        next(state, "LISTEN_CHOICE", {}, [{ type: "CANCEL_ALL" }]),
        { type: "TRANSCRIPT", transcript: event.transcript, confidence: 0.9 }
      );
    }
    if (phase === "ASK_SPEAK") {
      if (isExplicitTopicSwitchUtterance(event.transcript)) {
        return handleTopicUtterance(
          next(state, "LISTEN_TOPIC", { activeRequestId: ctx.activeRequestId + 1 }, [
            { type: "CANCEL_ALL" },
          ]),
          event.transcript,
          [{ transcript: event.transcript, confidence: 0.9 }],
          0.9
        );
      }
      return submitAsk(state, event.transcript);
    }
    if (phase === "LESSON_STEP") {
      const { match } = matchTopicAcrossAlternatives([{ transcript: event.transcript }]);
      const currentTopicId = ctx.topic?.id ?? ctx.lesson?.topicId;
      if (
        (isStrongTopicMatch(match) && match.topicId !== currentTopicId) ||
        isExplicitTopicSwitchUtterance(event.transcript)
      ) {
        return handleTopicUtterance(
          next(state, "LISTEN_TOPIC", { activeRequestId: ctx.activeRequestId + 1 }, [
            { type: "CANCEL_ALL" },
          ]),
          event.transcript,
          [{ transcript: event.transcript, confidence: 0.9 }],
          0.9
        );
      }
      if (isCrossQuestionUtterance(event.transcript) || activeAi(ctx)) {
        return submitAsk(state, event.transcript);
      }
    }
    if (isSpeakingPhase(phase)) {
      return voiceReducer(
        next(state, "LISTEN_TOPIC", {}, [{ type: "CANCEL_ALL" }]),
        { type: "TRANSCRIPT", transcript: event.transcript, confidence: 0.9 }
      );
    }
    return state;
  }

  if (event.type === "DEBUG_TOGGLE_INTERRUPT") {
    return {
      ...state,
      context: {
        ...ctx,
        interruptMode:
          ctx.interruptMode === "full-duplex" ? "command-window" : "full-duplex",
      },
    };
  }

  if (event.type === "DEBUG_TOGGLE_OFFLINE") {
    return {
      ...state,
      context: { ...ctx, forceOffline: !ctx.forceOffline },
    };
  }

  // Global COMMAND handling in active lesson / speech phases
  if (event.type === "COMMAND") {
    if (event.command === "stop") {
      if (
        phase === "LESSON_STEP" ||
        phase === "COMMAND_WINDOW" ||
        phase === "QUESTION_SPEAK" ||
        phase === "RETEACH_INTRO" ||
        phase === "RETEACH_SAY" ||
        phase === "RETEACH_REASK"
      ) {
        return next(
          state,
          "PAUSED",
          { interimTranscript: "" },
          [
            { type: "CANCEL_ALL" },
            {
              type: "LISTEN",
              lang: ctx.activeLang,
              timeoutMs: ANSWER_SILENCE_MS,
              flippedLocale: ctx.flippedLocale,
              mode: "command",
            },
          ]
        );
      }
    }

    if (event.command === "next") {
      if (phase === "ASK_SPEAK" || phase === "ASK_LISTEN") {
        return voiceReducer(state, { type: "CLOSE_ASK" });
      }
      if (phase === "LESSON_STEP" || phase === "COMMAND_WINDOW" || phase === "PAUSED") {
        return enterLessonStep(state, ctx.stepIndex + 1);
      }
    }

    if (event.command === "repeat") {
      if (phase === "LISTEN_CHOICE") {
        return enterLessonStep(state, 0);
      }
      if (phase === "LESSON_STEP" || phase === "COMMAND_WINDOW" || phase === "PAUSED") {
        return enterLessonStep(state, ctx.stepIndex);
      }
      if (phase === "QUESTION_SPEAK" || phase === "LISTEN_ANSWER") {
        return enterQuestionSpeak(state);
      }
      if (
        phase === "RETEACH_INTRO" ||
        phase === "RETEACH_SAY" ||
        phase === "RETEACH_REASK"
      ) {
        return enterReteach(state);
      }
    }

    if (event.command === "slower") {
      const nextRate = Math.max(0.65, Number((ctx.slowerModeRate - 0.15).toFixed(2)));
      const s = next(state, phase, { slowerMode: true, slowerModeRate: nextRate }, []);
      if (phase === "LESSON_STEP" || phase === "COMMAND_WINDOW" || phase === "PAUSED") {
        return enterLessonStep(s, ctx.stepIndex);
      }
      if (phase === "QUESTION_SPEAK" || phase === "LISTEN_ANSWER") {
        return enterQuestionSpeak(s);
      }
      return s;
    }
  }

  // Global MIC_TAP during speaking phases -> barge-in / interrupt
  if (event.type === "MIC_TAP") {
    if (phase === "READY") {
      return enterGreeting(state);
    }
    if (phase === "PAUSED") {
      return enterLessonStep(state, ctx.stepIndex);
    }
    if (phase === "LESSON_STEP") {
      return next(
        state,
        "COMMAND_WINDOW",
        { interimTranscript: "" },
        [
          { type: "CANCEL_ALL" },
          {
            type: "LISTEN",
            lang: ctx.activeLang,
            timeoutMs: COMMAND_WINDOW_MS,
            flippedLocale: ctx.flippedLocale,
            mode: "command",
          },
        ]
      );
    }
    if (
      phase === "QUESTION_SPEAK" ||
      phase === "HINT_SPEAK" ||
      phase === "RETEACH_INTRO" ||
      phase === "RETEACH_SAY" ||
      phase === "RETEACH_REASK"
    ) {
      return next(
        state,
        "LISTEN_ANSWER",
        { interimTranscript: "" },
        [
          { type: "CANCEL_ALL" },
          {
            type: "LISTEN",
            lang: ctx.activeLang,
            timeoutMs: ANSWER_SILENCE_MS,
            flippedLocale: ctx.flippedLocale,
            mode: "turn",
          },
        ]
      );
    }
    if (phase === "CONFIRM_SPEAK" || phase === "CONFIRM_CLARIFY_SPEAK") {
      return next(
        state,
        "LISTEN_CONFIRM",
        { interimTranscript: "" },
        [
          { type: "CANCEL_ALL" },
          {
            type: "LISTEN",
            lang: ctx.activeLang,
            timeoutMs: NO_SPEECH_MS,
            flippedLocale: ctx.flippedLocale,
            mode: "turn",
          },
        ]
      );
    }
    if (phase === "FEEDBACK_CORRECT") {
      return next(
        state,
        "LISTEN_CHOICE",
        { interimTranscript: "" },
        [
          { type: "CANCEL_ALL" },
          {
            type: "LISTEN",
            lang: ctx.activeLang,
            timeoutMs: NO_SPEECH_MS,
            flippedLocale: ctx.flippedLocale,
            mode: "turn",
          },
        ]
      );
    }
    if (phase === "ASK_SPEAK") {
      return next(
        state,
        "ASK_LISTEN",
        { interimTranscript: "" },
        [
          { type: "CANCEL_ALL" },
          {
            type: "LISTEN",
            lang: ctx.activeLang,
            timeoutMs: ANSWER_SILENCE_MS,
            flippedLocale: ctx.flippedLocale,
            mode: "turn",
          },
        ]
      );
    }
    if (isSpeakingPhase(phase)) {
      return next(
        state,
        "LISTEN_TOPIC",
        { interimTranscript: "" },
        [
          { type: "CANCEL_ALL" },
          {
            type: "LISTEN",
            lang: ctx.activeLang,
            timeoutMs: NO_SPEECH_MS,
            flippedLocale: ctx.flippedLocale,
            mode: "turn",
          },
        ]
      );
    }
    // In a LISTEN_* or TOPIC_GRID state, re-arm the mic
    if (
      phase === "LISTEN_TOPIC" ||
      phase === "TOPIC_GRID" ||
      phase === "LISTEN_CONFIRM" ||
      phase === "LISTEN_ANSWER" ||
      phase === "LISTEN_HINT" ||
      phase === "LISTEN_CHOICE" ||
      phase === "ASK_LISTEN"
    ) {
      return next(state, phase, { interimTranscript: "" }, [
        { type: "CANCEL_ALL" },
        {
          type: "LISTEN",
          lang: ctx.activeLang,
          timeoutMs: phase === "LISTEN_ANSWER" ? ANSWER_SILENCE_MS : NO_SPEECH_MS,
          flippedLocale: ctx.flippedLocale,
          mode: "turn",
        },
      ]);
    }
  }

  // Normalize TEXT_SUBMIT into TRANSCRIPT so text fallback behaves identically
  const normalizedEvent: MachineEvent =
    event.type === "TEXT_SUBMIT"
      ? {
          type: "TRANSCRIPT",
          transcript: event.text,
          alternatives: [{ transcript: event.text, confidence: 1 }],
          confidence: 1,
        }
      : event;

  // --- Phase-specific transitions ---

  switch (phase) {
    case "BOOT": {
      if (normalizedEvent.type !== "BOOT_COMPLETE") return state;
      const { capabilities, savedLang, aiEnabled } = normalizedEvent;
      const lang: Lang = savedLang ?? "hi";
      const pack = getPack(lang);

      if (!capabilities.hasSTT) {
        return next(
          state,
          "UNSUPPORTED",
          {
            capabilities,
            aiEnabled,
            lang,
            activeLang: lang,
            caption: showLine(pack.unsupportedBrowser, lang),
          },
          [speakEffect(pack.unsupportedBrowser, lang)]
        );
      }

      if (!savedLang) {
        return next(
          state,
          "LANG_SELECT",
          { capabilities, aiEnabled },
          []
        );
      }

      const greetingText = showLine(pack.greeting, lang);
      return next(
        state,
        "READY",
        {
          capabilities,
          aiEnabled,
          lang,
          activeLang: lang,
          caption: greetingText,
        },
        [
          {
            type: "TRY_AUTOPLAY",
            text: sayLine(pack.greeting, lang),
            lang,
          },
        ]
      );
    }

    case "UNSUPPORTED": {
      if (normalizedEvent.type === "TRANSCRIPT") {
        return handleTopicUtterance(
          state,
          normalizedEvent.transcript,
          normalizedEvent.alternatives ?? [],
          normalizedEvent.confidence ?? 1
        );
      }
      return state;
    }

    case "LANG_SELECT":
      return state;

    case "READY": {
      if (normalizedEvent.type === "AUTOPLAY_OK") {
        return enterGreeting(state);
      }
      if (normalizedEvent.type === "AUTOPLAY_BLOCKED") {
        // Stay in READY with greeting shown as caption; first tap triggers GREETING
        return state;
      }
      if (normalizedEvent.type === "TRANSCRIPT") {
        return handleTopicUtterance(
          state,
          normalizedEvent.transcript,
          normalizedEvent.alternatives ?? [],
          normalizedEvent.confidence ?? 1
        );
      }
      if (normalizedEvent.type === "SELECT_TOPIC") {
        return voiceReducer(next(state, "TOPIC_GRID", {}, []), normalizedEvent);
      }
      return state;
    }

    case "GREETING":
    case "RETRY_LISTEN_SPEAK":
    case "STEER":
    case "CONFIRM_NO_SPEAK": {
      if (normalizedEvent.type === "SPEECH_END") {
        return enterListenTopic(state);
      }
      if (normalizedEvent.type === "TRANSCRIPT") {
        return handleTopicUtterance(
          state,
          normalizedEvent.transcript,
          normalizedEvent.alternatives ?? [],
          normalizedEvent.confidence ?? 1
        );
      }
      return state;
    }

    case "LISTEN_TOPIC": {
      if (normalizedEvent.type === "TRANSCRIPT") {
        return handleTopicUtterance(
          state,
          normalizedEvent.transcript,
          normalizedEvent.alternatives ?? [],
          normalizedEvent.confidence ?? 0
        );
      }
      if (normalizedEvent.type === "SILENCE" || normalizedEvent.type === "TIMER_EXPIRED") {
        const fails = ctx.listenFails + 1;
        const flipped = !ctx.flippedLocale;
        if (fails >= MAX_LISTEN_FAILS) {
          return enterTopicGrid(
            next(state, phase, { listenFails: fails, flippedLocale: flipped }, [])
          );
        }
        const pack = getPack(ctx.activeLang);
        return next(
          state,
          "RETRY_LISTEN_SPEAK",
          {
            listenFails: fails,
            flippedLocale: flipped,
            caption: showLine(pack.notHeard, ctx.activeLang),
          },
          [{ type: "CANCEL_ALL" }, speakEffect(pack.notHeard, ctx.activeLang, ctx.slowerModeRate)]
        );
      }
      if (normalizedEvent.type === "UNDERSTAND_OK") {
        const res = normalizedEvent.result;
        const pack = getPack(ctx.activeLang);
        if (!res.safe || !res.onTopic) {
          return next(
            state,
            "STEER",
            {
              steerKind: "off-topic",
              caption: showLine(pack.offTopicSteer, ctx.activeLang),
            },
            [{ type: "CANCEL_ALL" }, speakEffect(pack.offTopicSteer, ctx.activeLang)]
          );
        }
        return enterBuild(
          next(
            state,
            phase,
            {
              candidateTopic: {
                topicId: res.knownTopicId,
                label: res.topicLabel,
                struggling: res.struggling,
              },
            },
            []
          ),
          res.knownTopicId,
          res.topicLabel
        );
      }
      if (normalizedEvent.type === "UNDERSTAND_FAIL") {
        const fails = ctx.listenFails + 1;
        if (fails >= MAX_LISTEN_FAILS) {
          return enterTopicGrid(next(state, phase, { listenFails: fails }, []));
        }
        const pack = getPack(ctx.activeLang);
        return next(
          state,
          "RETRY_LISTEN_SPEAK",
          {
            listenFails: fails,
            flippedLocale: !ctx.flippedLocale,
            caption: showLine(pack.notHeard, ctx.activeLang),
          },
          [{ type: "CANCEL_ALL" }, speakEffect(pack.notHeard, ctx.activeLang)]
        );
      }
      return state;
    }

    case "CONFIRM_SPEAK":
    case "CONFIRM_CLARIFY_SPEAK": {
      if (normalizedEvent.type === "SPEECH_END") {
        return next(state, "LISTEN_CONFIRM", { interimTranscript: "" }, [
          {
            type: "LISTEN",
            lang: ctx.activeLang,
            timeoutMs: NO_SPEECH_MS,
            flippedLocale: ctx.flippedLocale,
            mode: "turn",
          },
        ]);
      }
      return state;
    }

    case "LISTEN_CONFIRM": {
      if (normalizedEvent.type === "TRANSCRIPT") {
        const { transcript, alternatives = [] } = normalizedEvent;
        const lang = resolveTurnLang(transcript, ctx.lang, ctx.activeLang);
        const intent = detectYesNoAcross(transcript, alternatives);

        if (intent === "yes") {
          const cand = ctx.candidateTopic;
          return enterBuild(
            next(state, phase, { activeLang: lang, lastTranscript: transcript }, []),
            cand?.topicId,
            cand?.label ?? ""
          );
        }

        if (intent === "no") {
          // Did the child name a DIFFERENT strong topic in the same utterance?
          const alts = alternatives.length > 0 ? alternatives : [{ transcript }];
          const { match } = matchTopicAcrossAlternatives(alts);
          if (
            isStrongTopicMatch(match) &&
            match.topicId !== ctx.candidateTopic?.topicId
          ) {
            const label = topicDisplayLabel(match.topicId, match.matchedAlias, lang);
            return enterConfirmSpeak(
              next(state, phase, { activeLang: lang, lastTranscript: transcript }, []),
              match.topicId,
              label,
              isStruggling(transcript)
            );
          }

          const nos = ctx.confirmNos + 1;
          if (nos >= MAX_CONFIRM_NOS) {
            return enterTopicGrid(
              next(state, phase, { activeLang: lang, confirmNos: nos }, [])
            );
          }
          const pack = getPack(lang);
          return next(
            state,
            "CONFIRM_NO_SPEAK",
            {
              activeLang: lang,
              confirmNos: nos,
              lastTranscript: transcript,
              caption: showLine(pack.confirmNo, lang),
            },
            [{ type: "CANCEL_ALL" }, speakEffect(pack.confirmNo, lang, ctx.slowerModeRate)]
          );
        }

        // Unclear answer -> ask once more ("haan ya nahi?"), then TOPIC_GRID
        if (ctx.confirmUnclearCount === 0) {
          const pack = getPack(lang);
          return next(
            state,
            "CONFIRM_CLARIFY_SPEAK",
            {
              activeLang: lang,
              confirmUnclearCount: 1,
              lastTranscript: transcript,
              caption: showLine(pack.haaYaNahi, lang),
            },
            [{ type: "CANCEL_ALL" }, speakEffect(pack.haaYaNahi, lang, ctx.slowerModeRate)]
          );
        }
        return enterTopicGrid(state);
      }

      if (normalizedEvent.type === "SILENCE" || normalizedEvent.type === "TIMER_EXPIRED") {
        if (ctx.confirmUnclearCount === 0) {
          const pack = getPack(ctx.activeLang);
          return next(
            state,
            "CONFIRM_CLARIFY_SPEAK",
            {
              confirmUnclearCount: 1,
              caption: showLine(pack.haaYaNahi, ctx.activeLang),
            },
            [{ type: "CANCEL_ALL" }, speakEffect(pack.haaYaNahi, ctx.activeLang, ctx.slowerModeRate)]
          );
        }
        return enterTopicGrid(state);
      }
      return state;
    }

    case "TOPIC_GRID": {
      if (normalizedEvent.type === "SELECT_TOPIC") {
        const meta = getTopicById(normalizedEvent.topicId);
        const label = meta ? showLine(meta.title, ctx.activeLang) : normalizedEvent.topicId;
        return enterBuild(
          next(
            state,
            phase,
            {
              candidateTopic: {
                topicId: normalizedEvent.topicId,
                label,
                struggling: false,
              },
              conceptFallback: undefined,
            },
            []
          ),
          normalizedEvent.topicId,
          label
        );
      }
      if (normalizedEvent.type === "TRANSCRIPT") {
        return handleTopicUtterance(
          state,
          normalizedEvent.transcript,
          normalizedEvent.alternatives ?? [],
          normalizedEvent.confidence ?? 0
        );
      }
      return state;
    }

    case "BUILD": {
      if (normalizedEvent.type === "CANCEL_BUILD") {
        return enterTopicGrid(
          next(
            state,
            "BUILD",
            {
              activeRequestId: ctx.activeRequestId + 1,
              candidateTopic: undefined,
              conceptFallback: undefined,
            },
            []
          )
        );
      }
      if (normalizedEvent.type === "LESSON_OK") {
        if (!candidateMatchesLesson(ctx.candidateTopic, normalizedEvent.lesson)) {
          return enterNo3dFallback(
            state,
            ctx.candidateTopic?.label ?? showLine(normalizedEvent.lesson.title, ctx.activeLang)
          );
        }
        return startLesson(state, normalizedEvent.lesson);
      }
      if (normalizedEvent.type === "LESSON_FAIL") {
        const label =
          ctx.candidateTopic?.label ??
          (ctx.topic ? showLine(ctx.topic.title, ctx.activeLang) : ctx.lastTranscript) ??
          "this topic";
        return enterNo3dFallback(state, label);
      }
      if (normalizedEvent.type === "TRANSCRIPT") {
        return handleTopicUtterance(
          state,
          normalizedEvent.transcript,
          normalizedEvent.alternatives ?? [],
          normalizedEvent.confidence ?? 1
        );
      }
      return state;
    }

    case "LESSON_STEP": {
      if (normalizedEvent.type === "SPEECH_END") {
        const activeStep = ctx.lesson?.steps[ctx.stepIndex];
        const waitingForQuickCheck = Boolean(
          activeStep?.quickCheck && ctx.quickCheckResult?.stepIndex !== ctx.stepIndex
        );
        if (ctx.interruptMode === "command-window" || waitingForQuickCheck) {
          return next(state, "COMMAND_WINDOW", { interimTranscript: "" }, [
            {
              type: "LISTEN",
              lang: ctx.activeLang,
              timeoutMs: waitingForQuickCheck ? ANSWER_SILENCE_MS : COMMAND_WINDOW_MS,
              flippedLocale: ctx.flippedLocale,
              mode: "command",
            },
          ]);
        }
        return enterLessonStep(state, ctx.stepIndex + 1);
      }
      if (normalizedEvent.type === "TRANSCRIPT") {
        const activeStep = ctx.lesson?.steps[ctx.stepIndex];
        if (activeStep?.quickCheck && ctx.quickCheckResult?.stepIndex !== ctx.stepIndex) {
          const { numbers } = parseNumbersAndFractions(normalizedEvent.transcript);
          if (numbers[0] === 1 || numbers[0] === 2 || numbers[0] === 3) {
            return voiceReducer(state, {
              type: "QUICK_CHECK_ANSWER",
              choiceIndex: (numbers[0] - 1) as 0 | 1 | 2,
            });
          }
        }
        const cmd = detectCommand(normalizedEvent.transcript);
        if (cmd) return voiceReducer(state, { type: "COMMAND", command: cmd });
        const { match } = matchTopicAcrossAlternatives([
          { transcript: normalizedEvent.transcript },
        ]);
        const currentTopicId = ctx.topic?.id ?? ctx.lesson?.topicId;
        if (
          (isStrongTopicMatch(match) && match.topicId !== currentTopicId) ||
          isExplicitTopicSwitchUtterance(normalizedEvent.transcript)
        ) {
          return handleTopicUtterance(
            next(state, "LISTEN_TOPIC", { activeRequestId: ctx.activeRequestId + 1 }, [
              { type: "CANCEL_ALL" },
            ]),
            normalizedEvent.transcript,
            normalizedEvent.alternatives ?? [],
            normalizedEvent.confidence ?? 1
          );
        }
        if (isCrossQuestionUtterance(normalizedEvent.transcript)) {
          return submitAsk(state, normalizedEvent.transcript);
        }
      }
      return state;
    }

    case "COMMAND_WINDOW": {
      if (normalizedEvent.type === "TRANSCRIPT") {
        const activeStep = ctx.lesson?.steps[ctx.stepIndex];
        if (activeStep?.quickCheck && ctx.quickCheckResult?.stepIndex !== ctx.stepIndex) {
          const { numbers } = parseNumbersAndFractions(normalizedEvent.transcript);
          if (numbers[0] === 1 || numbers[0] === 2 || numbers[0] === 3) {
            return voiceReducer(state, {
              type: "QUICK_CHECK_ANSWER",
              choiceIndex: (numbers[0] - 1) as 0 | 1 | 2,
            });
          }
        }
        const cmd = detectCommand(normalizedEvent.transcript);
        if (cmd) return voiceReducer(state, { type: "COMMAND", command: cmd });
        const { match } = matchTopicAcrossAlternatives([
          { transcript: normalizedEvent.transcript },
        ]);
        const currentTopicId = ctx.topic?.id ?? ctx.lesson?.topicId;
        if (
          (isStrongTopicMatch(match) && match.topicId !== currentTopicId) ||
          isExplicitTopicSwitchUtterance(normalizedEvent.transcript)
        ) {
          return handleTopicUtterance(
            next(state, "LISTEN_TOPIC", { activeRequestId: ctx.activeRequestId + 1 }, [
              { type: "CANCEL_ALL" },
            ]),
            normalizedEvent.transcript,
            normalizedEvent.alternatives ?? [],
            normalizedEvent.confidence ?? 0.9
          );
        }
        if (isCrossQuestionUtterance(normalizedEvent.transcript) || activeAi(ctx)) {
          return submitAsk(state, normalizedEvent.transcript);
        }
        // Non-command speech during command-window auto-advances when not a question/topic
        return enterLessonStep(state, ctx.stepIndex + 1);
      }
      if (normalizedEvent.type === "SILENCE" || normalizedEvent.type === "TIMER_EXPIRED") {
        return enterLessonStep(state, ctx.stepIndex + 1);
      }
      return state;
    }

    case "PAUSED": {
      if (normalizedEvent.type === "RESUME") {
        return enterLessonStep(state, ctx.stepIndex);
      }
      if (normalizedEvent.type === "TRANSCRIPT") {
        const cmd = detectCommand(normalizedEvent.transcript);
        if (cmd) return voiceReducer(state, { type: "COMMAND", command: cmd });
        const { match } = matchTopicAcrossAlternatives([
          { transcript: normalizedEvent.transcript },
        ]);
        const currentTopicId = ctx.topic?.id ?? ctx.lesson?.topicId;
        if (
          (isStrongTopicMatch(match) && match.topicId !== currentTopicId) ||
          isExplicitTopicSwitchUtterance(normalizedEvent.transcript)
        ) {
          return handleTopicUtterance(
            next(state, "LISTEN_TOPIC", { activeRequestId: ctx.activeRequestId + 1 }, [
              { type: "CANCEL_ALL" },
            ]),
            normalizedEvent.transcript,
            normalizedEvent.alternatives ?? [],
            normalizedEvent.confidence ?? 1
          );
        }
        if (isCrossQuestionUtterance(normalizedEvent.transcript)) {
          return submitAsk(state, normalizedEvent.transcript);
        }
      }
      return state;
    }

    case "QUESTION_SPEAK": {
      if (normalizedEvent.type === "SPEECH_END") {
        return enterListenAnswer(state);
      }
      return state;
    }

    case "LISTEN_ANSWER": {
      if (normalizedEvent.type === "TRANSCRIPT") {
        const cmd = detectCommand(normalizedEvent.transcript);
        if (cmd) return voiceReducer(state, { type: "COMMAND", command: cmd });
        const lang = resolveTurnLang(normalizedEvent.transcript, ctx.lang, ctx.activeLang);
        return evaluateAnswer(
          next(
            state,
            phase,
            { activeLang: lang, lastTranscript: normalizedEvent.transcript },
            []
          ),
          normalizedEvent.transcript
        );
      }
      if (normalizedEvent.type === "SILENCE" || normalizedEvent.type === "TIMER_EXPIRED") {
        if (!ctx.hintUsed) {
          const pack = getPack(ctx.activeLang);
          return next(
            state,
            "HINT_OFFER",
            { caption: showLine(pack.thinkingPause, ctx.activeLang) },
            [
              { type: "CANCEL_ALL" },
              speakEffect(pack.thinkingPause, ctx.activeLang, ctx.slowerModeRate),
            ]
          );
        }
        return enterGracefulExit(state);
      }
      if (normalizedEvent.type === "JUDGE_OK") {
        if (normalizedEvent.result.correct) {
          return enterFeedbackCorrect(state, normalizedEvent.result.feedback);
        }
        return enterReteach(
          next(
            state,
            phase,
            { lastMisconception: normalizedEvent.result.misconception },
            []
          )
        );
      }
      if (normalizedEvent.type === "JUDGE_FAIL") {
        return enterReteach(state);
      }
      return state;
    }

    case "HINT_OFFER": {
      if (normalizedEvent.type === "SPEECH_END") {
        return next(state, "LISTEN_HINT", { interimTranscript: "" }, [
          {
            type: "LISTEN",
            lang: ctx.activeLang,
            timeoutMs: ANSWER_SILENCE_MS,
            flippedLocale: ctx.flippedLocale,
            mode: "turn",
          },
        ]);
      }
      return state;
    }

    case "LISTEN_HINT": {
      if (normalizedEvent.type === "TRANSCRIPT") {
        const q = currentQuestion(ctx);
        // Check if the child already answered the question directly
        if (q && evaluate(normalizedEvent.transcript, q.expected, []).verdict === "correct") {
          return enterFeedbackCorrect(state);
        }
        const intent = detectYesNo(normalizedEvent.transcript);
        if (intent === "yes" && q) {
          return next(
            state,
            "HINT_SPEAK",
            {
              hintUsed: true,
              caption: showLine(q.hint, ctx.activeLang),
            },
            [{ type: "CANCEL_ALL" }, speakEffect(q.hint, ctx.activeLang, ctx.slowerModeRate)]
          );
        }
        return enterGracefulExit(state);
      }
      if (normalizedEvent.type === "SILENCE" || normalizedEvent.type === "TIMER_EXPIRED") {
        return enterGracefulExit(state);
      }
      return state;
    }

    case "HINT_SPEAK": {
      if (normalizedEvent.type === "SPEECH_END") {
        return enterListenAnswer(state);
      }
      return state;
    }

    case "RETEACH_INTRO": {
      if (normalizedEvent.type === "SPEECH_END") {
        const rt = ctx.lesson?.reteach?.[ctx.reteachCount];
        const line = rt?.say[0];
        if (!line) return enterListenAnswer(state);
        return next(
          state,
          "RETEACH_SAY",
          {
            reteachLineIndex: 0,
            caption: showLine(line, ctx.activeLang),
          },
          [speakEffect(line, ctx.activeLang, ctx.slowerModeRate)]
        );
      }
      return state;
    }

    case "RETEACH_SAY": {
      if (normalizedEvent.type === "SPEECH_END") {
        const rt = ctx.lesson?.reteach?.[ctx.reteachCount];
        if (!rt) return enterListenAnswer(state);
        const nextLineIdx = ctx.reteachLineIndex + 1;
        if (nextLineIdx < rt.say.length) {
          const line = rt.say[nextLineIdx]!;
          return next(
            state,
            "RETEACH_SAY",
            {
              reteachLineIndex: nextLineIdx,
              caption: showLine(line, ctx.activeLang),
            },
            [speakEffect(line, ctx.activeLang, ctx.slowerModeRate)]
          );
        }
        return next(
          state,
          "RETEACH_REASK",
          { caption: showLine(rt.reask, ctx.activeLang) },
          [speakEffect(rt.reask, ctx.activeLang, ctx.slowerModeRate)]
        );
      }
      return state;
    }

    case "RETEACH_REASK": {
      if (normalizedEvent.type === "SPEECH_END") {
        return enterListenAnswer(
          next(state, phase, { reteachCount: ctx.reteachCount + 1 }, [])
        );
      }
      return state;
    }

    case "FEEDBACK_CORRECT": {
      if (normalizedEvent.type === "SPEECH_END") {
        return next(state, "LISTEN_CHOICE", { interimTranscript: "" }, [
          {
            type: "LISTEN",
            lang: ctx.activeLang,
            timeoutMs: NO_SPEECH_MS,
            flippedLocale: ctx.flippedLocale,
            mode: "turn",
          },
        ]);
      }
      return state;
    }

    case "LISTEN_CHOICE": {
      if (normalizedEvent.type === "COMMAND" && normalizedEvent.command === "repeat") {
        return enterLessonStep(state, 0);
      }
      if (normalizedEvent.type === "CHOICE_NEW_TOPIC") {
        return enterTopicGrid(
          next(
            state,
            phase,
            {
              lesson: undefined,
              topic: undefined,
              candidateTopic: undefined,
              usingHarderQuestion: false,
            },
            []
          )
        );
      }
      if (normalizedEvent.type === "TRANSCRIPT") {
        const cmd = detectCommand(normalizedEvent.transcript);
        if (cmd === "repeat") {
          return enterLessonStep(state, 0);
        }
        const choice = detectPostCorrectChoice(normalizedEvent.transcript);
        if (choice === "new") {
          const pack = getPack(ctx.activeLang);
          return next(
            state,
            "GREETING",
            {
              lesson: undefined,
              topic: undefined,
              candidateTopic: undefined,
              usingHarderQuestion: false,
              caption: showLine(pack.greeting, ctx.activeLang),
            },
            [{ type: "CANCEL_ALL" }, speakEffect(pack.greeting, ctx.activeLang)]
          );
        }
        // Check if they directly named another showcase topic or asked to switch topics
        const { match } = matchTopicAcrossAlternatives([
          { transcript: normalizedEvent.transcript },
        ]);
        const currentTopicId = ctx.topic?.id ?? ctx.lesson?.topicId;
        if (
          (isStrongTopicMatch(match) && match.topicId !== currentTopicId) ||
          isExplicitTopicSwitchUtterance(normalizedEvent.transcript)
        ) {
          return handleTopicUtterance(
            state,
            normalizedEvent.transcript,
            normalizedEvent.alternatives ?? [],
            normalizedEvent.confidence ?? 1
          );
        }
        // Any spoken question or curiosity routes smoothly into cross-question Q&A
        if (normalizedEvent.transcript.trim()) {
          return submitAsk(state, normalizedEvent.transcript.trim());
        }
        return next(state, phase, { choiceButtonsProminent: true }, []);
      }
      if (normalizedEvent.type === "SILENCE" || normalizedEvent.type === "TIMER_EXPIRED") {
        return next(state, phase, { choiceButtonsProminent: true }, []);
      }
      return state;
    }

    case "GRACEFUL_EXIT": {
      if (normalizedEvent.type === "GO_SLOWER") {
        const nextRate = Math.max(0.65, Number((ctx.slowerModeRate - 0.15).toFixed(2)));
        return enterLessonStep(
          next(
            state,
            phase,
            {
              slowerMode: true,
              slowerModeRate: nextRate,
              reteachCount: 0,
              hintUsed: false,
            },
            []
          ),
          0
        );
      }
      return state;
    }

    case "NO_MIC_HELP": {
      if (normalizedEvent.type === "RETRY_MIC") {
        return enterGreeting(state);
      }
      if (normalizedEvent.type === "TRANSCRIPT") {
        return handleTopicUtterance(
          state,
          normalizedEvent.transcript,
          normalizedEvent.alternatives ?? [],
          1
        );
      }
      return state;
    }

    case "ERROR_RECOVERABLE": {
      if (normalizedEvent.type === "RETRY_MIC") {
        return enterListenTopic(state);
      }
      if (normalizedEvent.type === "SELECT_TOPIC") {
        return voiceReducer(
          next(state, "TOPIC_GRID", {}, []),
          normalizedEvent
        );
      }
      if (normalizedEvent.type === "TRANSCRIPT") {
        return handleTopicUtterance(
          state,
          normalizedEvent.transcript,
          normalizedEvent.alternatives ?? [],
          1
        );
      }
      return state;
    }

    case "ASK_LISTEN": {
      if (normalizedEvent.type === "TRANSCRIPT" && normalizedEvent.transcript.trim()) {
        const cmd = detectCommand(normalizedEvent.transcript);
        if (cmd === "next") {
          return voiceReducer(state, { type: "CLOSE_ASK" });
        }
        return submitAsk(state, normalizedEvent.transcript.trim());
      }
      if (normalizedEvent.type === "SILENCE" || normalizedEvent.type === "TIMER_EXPIRED") {
        // Re-arm listening or stay ready so mic never pretends to listen while off
        return voiceReducer(state, { type: "CLOSE_ASK" });
      }
      return state;
    }

    case "ASK_FETCHING": {
      if (normalizedEvent.type === "ASK_OK") {
        const ansText = showLine(normalizedEvent.answer, ctx.activeLang);
        return next(
          state,
          "ASK_SPEAK",
          {
            caption: ansText,
            customVisual: normalizedEvent.visual ?? ctx.customVisual,
            qaHistory: [...ctx.qaHistory.slice(-4), { role: "assistant", text: ansText }],
          },
          [
            { type: "CANCEL_ALL" },
            speakEffect(
              normalizedEvent.answer,
              ctx.activeLang,
              ctx.slowerModeRate,
              ctx.interruptMode === "full-duplex"
            ),
          ]
        );
      }
      if (normalizedEvent.type === "ASK_FAIL") {
        const pack = getPack(ctx.activeLang);
        return next(
          state,
          "ASK_LISTEN",
          { caption: pack.ui.askDoubtPrompt },
          []
        );
      }
      return state;
    }

    case "ASK_SPEAK": {
      if (normalizedEvent.type === "SPEECH_END") {
        return next(
          state,
          "ASK_LISTEN",
          { interimTranscript: "" },
          [
            {
              type: "LISTEN",
              lang: ctx.activeLang,
              timeoutMs: ANSWER_SILENCE_MS,
              flippedLocale: ctx.flippedLocale,
              mode: "turn",
            },
          ]
        );
      }
      return state;
    }
  }
}

export { TOPICS };
