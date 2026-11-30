// tests/reducer.test.ts — pure state machine tests covering the golden path + every failure/edge path (spec §7 & §14)

import { describe, it, expect } from "vitest";
import {
  createInitialState,
  voiceReducer,
  type MachineEvent,
  type MachineState,
} from "@/lib/machine/reducer";
import type { Capabilities } from "@/lib/types";

const CAPS_OK: Capabilities = {
  hasSTT: true,
  hasTTS: true,
  isSecure: true,
  ttsMode: "voice",
  sttLocale: "hi-IN",
};

function runEvents(start: MachineState, events: MachineEvent[]): MachineState {
  return events.reduce(voiceReducer, start);
}

function bootToListenTopic(lang: "hi" | "hinglish" | "en" = "hinglish"): MachineState {
  return runEvents(createInitialState(), [
    { type: "BOOT_COMPLETE", capabilities: CAPS_OK, savedLang: null, aiEnabled: false },
    { type: "SELECT_LANG", lang },
    { type: "SPEECH_END" },
  ]);
}

describe("Voice Machine — Golden Path", () => {
  it("runs end-to-end: greeting -> topic -> confirm -> lesson steps -> ruko/aage -> FEEDBACK_CORRECT -> LISTEN_CHOICE (no forced quiz)", () => {
    // 1. Boot -> LANG_SELECT -> GREETING -> LISTEN_TOPIC
    let s = bootToListenTopic("hinglish");
    expect(s.phase).toBe("LISTEN_TOPIC");

    // 2. Child clearly states topic -> goes straight into teaching without redundant Yes/No confirmation!
    s = voiceReducer(s, {
      type: "TRANSCRIPT",
      transcript: "Mujhe robotics samajh nahi aa raha",
      confidence: 0.9,
    });
    expect(s.phase).toBe("LESSON_STEP");
    expect(s.context.stepIndex).toBe(0);
    expect(s.context.lesson?.id).toBe("robotics-v1");

    // 4. Advance to step 1 (step 0 has quickCheck -> COMMAND_WINDOW -> SILENCE), test 'ruko' (PAUSED) then 'aage' (step 2)
    s = runEvents(s, [{ type: "SPEECH_END" }, { type: "SILENCE" }]);
    expect(s.context.stepIndex).toBe(1);

    s = voiceReducer(s, { type: "COMMAND", command: "stop" });
    expect(s.phase).toBe("PAUSED");

    s = voiceReducer(s, { type: "COMMAND", command: "next" });
    expect(s.phase).toBe("LESSON_STEP");
    expect(s.context.stepIndex).toBe(2);

    // 5. Finish remaining steps (2 -> 3 has quickCheck -> COMMAND_WINDOW -> SILENCE -> FEEDBACK_CORRECT -> LISTEN_CHOICE)
    s = runEvents(s, [
      { type: "SPEECH_END" }, // step 3
      { type: "SPEECH_END" }, // COMMAND_WINDOW on step 3 (quickCheck)
      { type: "SILENCE" }, // FEEDBACK_CORRECT (lesson complete)
    ]);
    expect(s.phase).toBe("FEEDBACK_CORRECT");

    s = voiceReducer(s, { type: "SPEECH_END" });
    expect(s.phase).toBe("LISTEN_CHOICE");

    // 6. Asking a cross-question at LISTEN_CHOICE routes to ASK_FETCHING
    const asked = voiceReducer(s, { type: "TRANSCRIPT", transcript: "robot ke sensors kya karte hain?" });
    expect(asked.phase).toBe("ASK_FETCHING");

    // 7. Repeat command restarts step 0
    const repeated = voiceReducer(s, { type: "COMMAND", command: "repeat" });
    expect(repeated.phase).toBe("LESSON_STEP");
    expect(repeated.context.stepIndex).toBe(0);
  });
});

describe("Voice Machine — Failure & Edge Paths", () => {
  it("supports TEXT_SUBMIT when unsupported browser", () => {
    let s = voiceReducer(createInitialState(), {
      type: "BOOT_COMPLETE",
      capabilities: { ...CAPS_OK, hasSTT: false },
      savedLang: "hinglish",
      aiEnabled: false,
    });
    expect(s.phase).toBe("UNSUPPORTED");

    s = voiceReducer(s, { type: "TEXT_SUBMIT", text: "robotics batao" });
    expect(s.phase).toBe("LESSON_STEP");
    expect(s.context.lesson?.id).toBe("robotics-v1");
  });

  it("handles 2 silences/not-heards with locale flip, then opens TOPIC_GRID", () => {
    let s = bootToListenTopic("hi");
    expect(s.context.flippedLocale).toBe(false);

    // 1st silence -> RETRY_LISTEN_SPEAK with flipped locale
    s = voiceReducer(s, { type: "SILENCE" });
    expect(s.phase).toBe("RETRY_LISTEN_SPEAK");
    expect(s.context.listenFails).toBe(1);
    expect(s.context.flippedLocale).toBe(true);

    s = voiceReducer(s, { type: "SPEECH_END" });
    expect(s.phase).toBe("LISTEN_TOPIC");

    // 2nd silence -> TOPIC_GRID
    s = voiceReducer(s, { type: "SILENCE" });
    expect(s.phase).toBe("TOPIC_GRID");
  });

  it("rejects low confidence when topic score < 0.75, but never rejects strong topic match", () => {
    const s0 = bootToListenTopic("hinglish");
    // Low confidence + garbage -> treated as not heard
    const notHeard = voiceReducer(s0, {
      type: "TRANSCRIPT",
      transcript: "blabla xyz",
      confidence: 0.2,
    });
    expect(notHeard.phase).toBe("RETRY_LISTEN_SPEAK");

    // Low confidence + strong topic match -> asks CONFIRM_SPEAK to double-check
    const strong = voiceReducer(s0, {
      type: "TRANSCRIPT",
      transcript: "robotics batao",
      confidence: 0.2,
    });
    expect(strong.phase).toBe("CONFIRM_SPEAK");
  });

  it("handles confirm no with a different topic directly, and 3 nos to TOPIC_GRID", () => {
    let s = bootToListenTopic("hinglish");
    s = runEvents(s, [
      { type: "TRANSCRIPT", transcript: "robotics", confidence: 0.45 },
      { type: "SPEECH_END" },
    ]);
    expect(s.phase).toBe("LISTEN_CONFIRM");

    // 'nahi mujhe solar system padhna hai' -> jumps straight to CONFIRM_SPEAK for solar-system
    const switched = voiceReducer(s, {
      type: "TRANSCRIPT",
      transcript: "nahi mujhe solar system padhna hai",
    });
    expect(switched.phase).toBe("CONFIRM_SPEAK");
    expect(switched.context.candidateTopic?.topicId).toBe("solar-system");

    // 3 plain 'nahi's -> TOPIC_GRID
    s = runEvents(s, [
      { type: "TRANSCRIPT", transcript: "nahi" }, // no #1 -> CONFIRM_NO_SPEAK
      { type: "SPEECH_END" }, // LISTEN_TOPIC
      { type: "TRANSCRIPT", transcript: "robotics", confidence: 0.45 },
      { type: "SPEECH_END" }, // LISTEN_CONFIRM
      { type: "TRANSCRIPT", transcript: "nahi" }, // no #2 -> CONFIRM_NO_SPEAK
      { type: "SPEECH_END" }, // LISTEN_TOPIC
      { type: "TRANSCRIPT", transcript: "robotics", confidence: 0.45 },
      { type: "SPEECH_END" }, // LISTEN_CONFIRM
      { type: "TRANSCRIPT", transcript: "nahi" }, // no #3 -> TOPIC_GRID
    ]);
    expect(s.phase).toBe("TOPIC_GRID");
  });

  it("handles unclear confirm by asking 'haan ya nahi?' once then TOPIC_GRID", () => {
    let s = bootToListenTopic("hinglish");
    s = runEvents(s, [
      { type: "TRANSCRIPT", transcript: "robotics", confidence: 0.45 },
      { type: "SPEECH_END" },
      { type: "SILENCE" },
    ]);
    expect(s.phase).toBe("CONFIRM_CLARIFY_SPEAK");
    s = runEvents(s, [{ type: "SPEECH_END" }, { type: "SILENCE" }]);
    expect(s.phase).toBe("TOPIC_GRID");
  });

  it("handles off-topic and self-harm steering without counting listenFails", () => {
    const s0 = bootToListenTopic("hinglish");
    const offTopic = voiceReducer(s0, {
      type: "TRANSCRIPT",
      transcript: "cricket ka score batao",
    });
    expect(offTopic.phase).toBe("STEER");
    expect(offTopic.context.listenFails).toBe(0);

    const selfHarm = voiceReducer(s0, {
      type: "TRANSCRIPT",
      transcript: "I want to hurt myself",
    });
    expect(selfHarm.phase).toBe("STEER");
    expect(selfHarm.context.caption).toContain("1098");
  });

  it("handles NO_MIC and NETWORK_ERROR", () => {
    const s0 = bootToListenTopic("hinglish");
    const noMic = voiceReducer(s0, { type: "NO_MIC", error: "not-allowed" });
    expect(noMic.phase).toBe("NO_MIC_HELP");

    const netErr = voiceReducer(s0, { type: "NETWORK_ERROR", error: "network" });
    expect(netErr.phase).toBe("ERROR_RECOVERABLE");
  });

  it("switches activeLang dynamically on language mix without overwriting stored preference", () => {
    const s0 = bootToListenTopic("hi");
    const s1 = voiceReducer(s0, {
      type: "TRANSCRIPT",
      transcript: "Explain robotics please",
      confidence: 0.9,
    });
    expect(s1.context.activeLang).toBe("en");
    expect(s1.context.lang).toBe("hi");
  });

  it("supports CHOICE_NEW_TOPIC and repeat after finishing a lesson", () => {
    const s = runEvents(bootToListenTopic("hinglish"), [
      { type: "TRANSCRIPT", transcript: "robotics" },
      { type: "SPEECH_END" },
      { type: "TRANSCRIPT", transcript: "haan" },
      { type: "SPEECH_END" }, // COMMAND_WINDOW on step 0 (quickCheck)
      { type: "SILENCE" }, // step 1
      { type: "SPEECH_END" }, // step 2
      { type: "SPEECH_END" }, // step 3
      { type: "SPEECH_END" }, // COMMAND_WINDOW on step 3 (quickCheck)
      { type: "SILENCE" }, // FEEDBACK_CORRECT
      { type: "SPEECH_END" }, // LISTEN_CHOICE
    ]);
    expect(s.phase).toBe("LISTEN_CHOICE");

    const nextTopic = voiceReducer(s, { type: "CHOICE_NEW_TOPIC" });
    expect(nextTopic.phase).toBe("TOPIC_GRID");
  });

  it("supports command-window mode, BARGE_IN, and auto-switch after 2 BARGE_IN_ERRORs", () => {
    let s = bootToListenTopic("hinglish");
    s = runEvents(s, [
      { type: "DEBUG_TOGGLE_INTERRUPT" },
      { type: "TRANSCRIPT", transcript: "robotics" },
    ]);
    expect(s.context.interruptMode).toBe("command-window");
    expect(s.phase).toBe("LESSON_STEP");

    // In command-window mode, SPEECH_END opens COMMAND_WINDOW, SILENCE auto-advances to step 1
    s = voiceReducer(s, { type: "SPEECH_END" });
    expect(s.phase).toBe("COMMAND_WINDOW");
    s = voiceReducer(s, { type: "SILENCE" });
    expect(s.phase).toBe("LESSON_STEP");
    expect(s.context.stepIndex).toBe(1);

    // BARGE_IN with 'ruko' pauses, 'phir se bolo' replays step 1
    s = voiceReducer(s, { type: "BARGE_IN", transcript: "ruko" });
    expect(s.phase).toBe("PAUSED");
    s = voiceReducer(s, { type: "BARGE_IN", transcript: "phir se bolo" });
    expect(s.phase).toBe("LESSON_STEP");
    expect(s.context.stepIndex).toBe(1);

    // 2 BARGE_IN_ERRORs flip full-duplex -> command-window
    s = voiceReducer(s, { type: "DEBUG_TOGGLE_INTERRUPT" });
    expect(s.context.interruptMode).toBe("full-duplex");
    s = voiceReducer(s, { type: "BARGE_IN_ERROR" });
    expect(s.context.interruptMode).toBe("full-duplex");
    s = voiceReducer(s, { type: "BARGE_IN_ERROR" });
    expect(s.context.interruptMode).toBe("command-window");
  });

  it("supports cross-questioning during a lesson and returning to the lesson", () => {
    let s = runEvents(bootToListenTopic("hinglish"), [
      { type: "TRANSCRIPT", transcript: "solar system" },
    ]);
    expect(s.phase).toBe("LESSON_STEP");

    // Child speaks a cross-question mid-lesson
    s = voiceReducer(s, {
      type: "TRANSCRIPT",
      transcript: "Which planet is the biggest?",
    });
    expect(s.phase).toBe("ASK_FETCHING");
    expect(s.effects.some((e) => e.type === "FETCH_ASK")).toBe(true);

    // Answer arrives -> ASK_SPEAK -> SPEECH_END -> ASK_LISTEN -> CLOSE_ASK returns to LESSON_STEP
    s = voiceReducer(s, {
      type: "ASK_OK",
      answer: { roman: "Jupiter sabse bada hai." },
      visual: {
        type: "diagram2d",
        theme: "space",
        title: "Jupiter Size",
        elements: [{ kind: "circle", cx: 480, cy: 270, r: 90, fill: "#fb923c", label: "Jupiter" }],
      },
    });
    expect(s.phase).toBe("ASK_SPEAK");
    expect(s.context.customVisual?.type).toBe("diagram2d");

    s = voiceReducer(s, { type: "SPEECH_END" });
    expect(s.phase).toBe("ASK_LISTEN");

    s = voiceReducer(s, { type: "CLOSE_ASK" });
    expect(s.phase).toBe("LESSON_STEP");
    expect(s.context.customVisual).toBeUndefined();
  });

  it("handles BARGE_IN cleanly across GREETING, LESSON_STEP cross-questions, and ASK_SPEAK follow-ups", () => {
    // 1. Tapping mic on READY starts GREETING cleanly (prompt uses half-duplex so Chrome mic is crystal clear),
    // and clear BARGE_IN on GREETING starts the topic directly!
    let s = voiceReducer(createInitialState(), {
      type: "BOOT_COMPLETE",
      capabilities: CAPS_OK,
      savedLang: "hinglish",
      aiEnabled: true,
    });
    s = voiceReducer(s, { type: "MIC_TAP" }); // GREETING
    expect(s.phase).toBe("GREETING");

    s = voiceReducer(s, { type: "BARGE_IN", transcript: "solar system" });
    expect(s.phase).toBe("LESSON_STEP");
    expect(s.context.topic?.id).toBe("solar-system");

    // 2. Interrupt LESSON_STEP with a cross-question -> ASK_FETCHING
    s = voiceReducer(s, {
      type: "BARGE_IN",
      transcript: "Saturn ke rings kaise bante hain",
    });
    expect(s.phase).toBe("ASK_FETCHING");

    // 3. Interrupt ASK_SPEAK with a follow-up question -> submits follow-up instead of dropping it
    s = voiceReducer(s, {
      type: "ASK_OK",
      answer: { roman: "Ice aur rock ke tukdo se bante hain." },
    });
    expect(s.phase).toBe("ASK_SPEAK");
    s = voiceReducer(s, {
      type: "BARGE_IN",
      transcript: "Which planet is biggest",
    });
    expect(s.phase).toBe("ASK_FETCHING");
    expect(s.context.lastTranscript).toBe("Which planet is biggest");
  });

  it("supports QUICK_CHECK_ANSWER, HIGHLIGHT_PARTS/CAPTION_UPDATE without seq bump, progressive slowerModeRate, and topicHistory+avoid", () => {
    const customLesson = {
      id: "custom-water",
      topicId: "water-cycle",
      title: { en: "Water Cycle" },
      source: "ai" as const,
      steps: [
        {
          id: "s1",
          say: { en: "Sun heats ocean water. Vapor rises." },
          focusPerSentence: [["sun"], ["vapor"]],
          visual: {
            type: "scene3d" as const,
            objects: [{ id: "sun", shape: "sphere" as const, position: [0, 0, 0] as [number, number, number], color: "#fbbf24" }],
          },
        },
        {
          id: "s2",
          say: { en: "Clouds cool down." },
          visual: {
            type: "scene3d" as const,
            objects: [{ id: "cloud", shape: "sphere" as const, position: [0, 1, 0] as [number, number, number], color: "#e2e8f0" }],
          },
        },
        {
          id: "s3",
          say: { en: "Rain falls back." },
          visual: {
            type: "scene3d" as const,
            objects: [{ id: "rain", shape: "sphere" as const, position: [0, -1, 0] as [number, number, number], color: "#38bdf8" }],
          },
          quickCheck: {
            prompt: { en: "What heats ocean water?" },
            choices: [{ en: "Moon" }, { en: "Sun" }, { en: "Wind" }] as [{ en: string }, { en: string }, { en: string }],
            correctIndex: 1 as const,
            feedback: { en: "Right! The Sun drives evaporation." },
          },
        },
      ],
    };

    // Boot with AI enabled, ask for "water cycle" -> UNDERSTAND_OK enters BUILD
    let aiState = voiceReducer(createInitialState(), {
      type: "BOOT_COMPLETE",
      capabilities: CAPS_OK,
      savedLang: "en",
      aiEnabled: true,
    });
    aiState = runEvents(aiState, [
      { type: "MIC_TAP" },
      { type: "SPEECH_END" },
      { type: "TEXT_SUBMIT", text: "water cycle" },
      {
        type: "UNDERSTAND_OK",
        result: { topicLabel: "Water Cycle", struggling: false, onTopic: true, safe: true },
      },
    ]);
    expect(aiState.phase).toBe("BUILD");
    aiState = voiceReducer(aiState, { type: "LESSON_OK", lesson: customLesson });
    expect(aiState.phase).toBe("LESSON_STEP");
    expect(aiState.context.highlightedIds).toEqual(["sun"]);

    // Sentence caption & highlight updates must NOT bump seq (otherwise SPEAK cancels!)
    const seqBefore = aiState.seq;
    aiState = voiceReducer(aiState, { type: "CAPTION_UPDATE", text: "Vapor rises." });
    aiState = voiceReducer(aiState, { type: "HIGHLIGHT_PARTS", ids: ["vapor"] });
    expect(aiState.seq).toBe(seqBefore);
    expect(aiState.context.caption).toBe("Vapor rises.");
    expect(aiState.context.highlightedIds).toEqual(["vapor"]);

    // Progressive slowerModeRate decreases by 0.15 down to floor 0.65
    aiState = voiceReducer(aiState, { type: "COMMAND", command: "slower" });
    expect(aiState.context.slowerModeRate).toBe(0.75);
    aiState = voiceReducer(aiState, { type: "COMMAND", command: "slower" });
    expect(aiState.context.slowerModeRate).toBe(0.65);

    // Advance to step 3 with quickCheck and answer choice 1 ("Sun")
    aiState = runEvents(aiState, [{ type: "SPEECH_END" }, { type: "SPEECH_END" }]);
    expect(aiState.context.stepIndex).toBe(2);
    aiState = voiceReducer(aiState, { type: "QUICK_CHECK_ANSWER", choiceIndex: 1 });
    expect(aiState.context.quickCheckResult?.correct).toBe(true);
    expect(aiState.context.quickCheckStats).toEqual({ correct: 1, total: 1 });

    // Finish step 3 feedback -> FEEDBACK_CORRECT emits RECORD_PROGRESS and updates topicHistory
    aiState = voiceReducer(aiState, { type: "SPEECH_END" });
    expect(aiState.phase).toBe("FEEDBACK_CORRECT");
    expect(aiState.context.topicHistory).toContain("Water Cycle");
    expect(aiState.effects.some((e) => e.type === "RECORD_PROGRESS")).toBe(true);

    // Switch to another AI topic -> FETCH_LESSON includes topicHistory in avoid[]
    aiState = runEvents(aiState, [
      { type: "SPEECH_END" }, // LISTEN_CHOICE
      { type: "TRANSCRIPT", transcript: "new topic" }, // GREETING
      { type: "SPEECH_END" }, // LISTEN_TOPIC
      { type: "TEXT_SUBMIT", text: "electricity" },
      {
        type: "UNDERSTAND_OK",
        result: { topicLabel: "Electricity", struggling: false, onTopic: true, safe: true },
      },
    ]);
    expect(aiState.phase).toBe("BUILD");
    const fetchEff = aiState.effects.find((e) => e.type === "FETCH_LESSON");
    expect(fetchEff && fetchEff.type === "FETCH_LESSON" ? fetchEff.avoid : []).toContain("Water Cycle");
  });

  it("drops stale requestId responses, switches topics mid-lesson, and uses honest no-3D fallback on mismatch/fail", () => {
    let s = voiceReducer(createInitialState(), {
      type: "BOOT_COMPLETE",
      capabilities: CAPS_OK,
      savedLang: "en",
      aiEnabled: true,
    });
    s = runEvents(s, [
      { type: "MIC_TAP" },
      { type: "SPEECH_END" },
      { type: "TEXT_SUBMIT", text: "solar system" },
    ]);
    expect(s.phase).toBe("LESSON_STEP");
    expect(s.context.lesson?.topicId).toBe("solar-system");

    // 1. Explicit topic-switch utterance during active LESSON_STEP must switch topics, NOT submitAsk on Solar System
    s = voiceReducer(s, {
      type: "TRANSCRIPT",
      transcript: "I want to learn extraction of metal",
    });
    expect(s.phase).toBe("LISTEN_TOPIC");
    const understandEff = s.effects.find((e) => e.type === "FETCH_UNDERSTAND");
    expect(understandEff).toBeDefined();
    const firstReqId = understandEff && understandEff.type === "FETCH_UNDERSTAND" ? understandEff.requestId : -1;

    // 2. Stale UNDERSTAND_OK from an old requestId must be ignored
    const stale = voiceReducer(s, {
      type: "UNDERSTAND_OK",
      requestId: firstReqId - 1,
      result: { topicLabel: "Old Topic", struggling: false, onTopic: true, safe: true },
    });
    expect(stale).toBe(s);

    // 3. Valid UNDERSTAND_OK enters BUILD for extraction of metal
    s = voiceReducer(s, {
      type: "UNDERSTAND_OK",
      requestId: firstReqId,
      result: { topicLabel: "Extraction of Metal", struggling: false, onTopic: true, safe: true },
    });
    expect(s.phase).toBe("BUILD");
    const lessonEff = s.effects.find((e) => e.type === "FETCH_LESSON");
    const lessonReqId = lessonEff && lessonEff.type === "FETCH_LESSON" ? lessonEff.requestId : -1;

    // 4. Mismatched Solar System lesson returned for Extraction of Metal must trigger honest fallback (never show Solar System!)
    const solarLesson = voiceReducer(bootToListenTopic("en"), {
      type: "TEXT_SUBMIT",
      text: "solar system",
    }).context.lesson!;
    const afterMismatch = voiceReducer(s, {
      type: "LESSON_OK",
      requestId: lessonReqId,
      lesson: solarLesson,
    });
    expect(afterMismatch.phase).toBe("TOPIC_GRID");
    expect(afterMismatch.context.lesson).toBeUndefined();
    expect(afterMismatch.context.conceptFallback?.topicLabel).toBe("Extraction of Metal");
  });
});
