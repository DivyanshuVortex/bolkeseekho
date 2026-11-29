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

function goToListenAnswer(): MachineState {
  return runEvents(bootToListenTopic("hinglish"), [
    { type: "SILENCE" }, // fail 1 -> RETRY_LISTEN_SPEAK
    { type: "SPEECH_END" }, // LISTEN_TOPIC
    { type: "SILENCE" }, // fail 2 -> TOPIC_GRID
    { type: "SELECT_TOPIC", topicId: "fractions" }, // BUILD -> LESSON_STEP 0
    { type: "SPEECH_END" }, // step 1
    { type: "SPEECH_END" }, // step 2
    { type: "SPEECH_END" }, // step 3
    { type: "SPEECH_END" }, // step 4
    { type: "SPEECH_END" }, // QUESTION_SPEAK
    { type: "SPEECH_END" }, // LISTEN_ANSWER
  ]);
}

describe("Voice Machine — Golden Path", () => {
  it("runs end-to-end: greeting → topic → confirm → 5 pizza steps → ruko/aage → das → bar reteach → do bata aath → Shabaash", () => {
    // 1. Boot -> LANG_SELECT -> GREETING -> LISTEN_TOPIC
    let s = bootToListenTopic("hinglish");
    expect(s.phase).toBe("LISTEN_TOPIC");

    // 2. Child says struggling fractions sentence -> CONFIRM_SPEAK -> LISTEN_CONFIRM
    s = voiceReducer(s, {
      type: "TRANSCRIPT",
      transcript: "Mujhe fractions samajh nahi aa rahe",
      confidence: 0.9,
    });
    expect(s.phase).toBe("CONFIRM_SPEAK");
    expect(s.context.caption.toLowerCase()).toContain("dikkat");

    s = voiceReducer(s, { type: "SPEECH_END" });
    expect(s.phase).toBe("LISTEN_CONFIRM");

    // 3. Child says 'haan' -> BUILD (instant library) -> LESSON_STEP 0
    s = voiceReducer(s, { type: "TRANSCRIPT", transcript: "haan", confidence: 0.95 });
    expect(s.phase).toBe("LESSON_STEP");
    expect(s.context.stepIndex).toBe(0);
    expect(s.context.lesson?.id).toBe("fractions-v1");

    // 4. Advance to step 1, test 'ruko' (PAUSED) then 'aage' (step 2)
    s = voiceReducer(s, { type: "SPEECH_END" });
    expect(s.context.stepIndex).toBe(1);

    s = voiceReducer(s, { type: "COMMAND", command: "stop" });
    expect(s.phase).toBe("PAUSED");

    s = voiceReducer(s, { type: "COMMAND", command: "next" });
    expect(s.phase).toBe("LESSON_STEP");
    expect(s.context.stepIndex).toBe(2);

    // 5. Finish remaining steps (2 -> 3 -> 4 -> QUESTION_SPEAK)
    s = runEvents(s, [
      { type: "SPEECH_END" }, // step 3
      { type: "SPEECH_END" }, // step 4
      { type: "SPEECH_END" }, // QUESTION_SPEAK
    ]);
    expect(s.phase).toBe("QUESTION_SPEAK");

    s = voiceReducer(s, { type: "SPEECH_END" });
    expect(s.phase).toBe("LISTEN_ANSWER");

    // 6. Wrong answer 'das' -> RETEACH_INTRO (chocolate bar)
    s = voiceReducer(s, { type: "TRANSCRIPT", transcript: "das", confidence: 0.9 });
    expect(s.phase).toBe("RETEACH_INTRO");
    expect(s.context.lastMisconception).toBe("added-the-numbers");
    expect(s.context.lesson?.reteach[0].visual.type).toBe("bundle");
    expect(s.context.caption).toContain("Achha try");

    // Step through reteach lines + re-ask -> LISTEN_ANSWER (reteachCount = 1)
    s = runEvents(s, [
      { type: "SPEECH_END" }, // RETEACH_SAY 0
      { type: "SPEECH_END" }, // RETEACH_SAY 1
      { type: "SPEECH_END" }, // RETEACH_REASK
      { type: "SPEECH_END" }, // LISTEN_ANSWER
    ]);
    expect(s.phase).toBe("LISTEN_ANSWER");
    expect(s.context.reteachCount).toBe(1);

    // 7. Correct answer 'do bata aath' -> FEEDBACK_CORRECT -> LISTEN_CHOICE
    s = voiceReducer(s, { type: "TRANSCRIPT", transcript: "do bata aath", confidence: 0.9 });
    expect(s.phase).toBe("FEEDBACK_CORRECT");
    expect(s.context.caption.toLowerCase()).toContain("shabaash");

    s = voiceReducer(s, { type: "SPEECH_END" });
    expect(s.phase).toBe("LISTEN_CHOICE");
  });
});

describe("Voice Machine — Failure & Edge Paths", () => {
  it("unsupported browser goes to UNSUPPORTED and accepts text submit", () => {
    let s = voiceReducer(createInitialState(), {
      type: "BOOT_COMPLETE",
      capabilities: { ...CAPS_OK, hasSTT: false },
      savedLang: "hinglish",
      aiEnabled: false,
    });
    expect(s.phase).toBe("UNSUPPORTED");

    s = voiceReducer(s, { type: "TEXT_SUBMIT", text: "fractions batao" });
    expect(s.phase).toBe("CONFIRM_SPEAK");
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

    // Low confidence + strong topic match -> still accepted!
    const strong = voiceReducer(s0, {
      type: "TRANSCRIPT",
      transcript: "fractions batao",
      confidence: 0.2,
    });
    expect(strong.phase).toBe("CONFIRM_SPEAK");
  });

  it("handles confirm no with a different topic directly, and 3 nos to TOPIC_GRID", () => {
    let s = bootToListenTopic("hinglish");
    s = runEvents(s, [
      { type: "TRANSCRIPT", transcript: "fractions" },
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
      { type: "TRANSCRIPT", transcript: "fractions" },
      { type: "SPEECH_END" }, // LISTEN_CONFIRM
      { type: "TRANSCRIPT", transcript: "nahi" }, // no #2 -> CONFIRM_NO_SPEAK
      { type: "SPEECH_END" }, // LISTEN_TOPIC
      { type: "TRANSCRIPT", transcript: "fractions" },
      { type: "SPEECH_END" }, // LISTEN_CONFIRM
      { type: "TRANSCRIPT", transcript: "nahi" }, // no #3 -> TOPIC_GRID
    ]);
    expect(s.phase).toBe("TOPIC_GRID");
  });

  it("handles unclear confirm by asking 'haan ya nahi?' once then TOPIC_GRID", () => {
    let s = bootToListenTopic("hinglish");
    s = runEvents(s, [
      { type: "TRANSCRIPT", transcript: "fractions" },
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

  it("handles answer silence -> HINT_OFFER -> hint -> second silence -> GRACEFUL_EXIT", () => {
    let s = goToListenAnswer();
    expect(s.phase).toBe("LISTEN_ANSWER");

    // 1st silence -> HINT_OFFER
    s = voiceReducer(s, { type: "SILENCE" });
    expect(s.phase).toBe("HINT_OFFER");

    s = voiceReducer(s, { type: "SPEECH_END" });
    expect(s.phase).toBe("LISTEN_HINT");

    // Say yes -> HINT_SPEAK -> LISTEN_ANSWER
    s = voiceReducer(s, { type: "TRANSCRIPT", transcript: "haan" });
    expect(s.phase).toBe("HINT_SPEAK");
    expect(s.context.hintUsed).toBe(true);

    s = voiceReducer(s, { type: "SPEECH_END" });
    expect(s.phase).toBe("LISTEN_ANSWER");

    // 2nd silence -> GRACEFUL_EXIT
    s = voiceReducer(s, { type: "SILENCE" });
    expect(s.phase).toBe("GRACEFUL_EXIT");

    // Go slower replays step 0 with slowerMode=true
    s = voiceReducer(s, { type: "GO_SLOWER" });
    expect(s.phase).toBe("LESSON_STEP");
    expect(s.context.slowerMode).toBe(true);
    expect(s.context.stepIndex).toBe(0);
  });

  it("goes to GRACEFUL_EXIT after MAX_RETEACH (2) unsuccessful re-teaches", () => {
    let s = runEvents(goToListenAnswer(), [
      // Wrong #1 -> Reteach 0
      { type: "TRANSCRIPT", transcript: "das" },
      { type: "SPEECH_END" },
      { type: "SPEECH_END" },
      { type: "SPEECH_END" },
      { type: "SPEECH_END" }, // LISTEN_ANSWER (reteachCount=1)
      // Wrong #2 -> Reteach 1 (NumberLine)
      { type: "TRANSCRIPT", transcript: "chhe" },
    ]);
    expect(s.phase).toBe("RETEACH_INTRO");

    s = runEvents(s, [
      { type: "SPEECH_END" },
      { type: "SPEECH_END" },
      { type: "SPEECH_END" },
      { type: "SPEECH_END" }, // LISTEN_ANSWER (reteachCount=2)
      // Wrong #3 -> GRACEFUL_EXIT
      { type: "TRANSCRIPT", transcript: "2" },
    ]);
    expect(s.phase).toBe("GRACEFUL_EXIT");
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
      transcript: "Explain fractions please",
      confidence: 0.9,
    });
    expect(s1.context.activeLang).toBe("en");
    expect(s1.context.lang).toBe("hi");
  });

  it("handles harder question flow after FEEDBACK_CORRECT", () => {
    let s = runEvents(goToListenAnswer(), [
      { type: "TRANSCRIPT", transcript: "2/8" },
      { type: "SPEECH_END" }, // LISTEN_CHOICE
    ]);
    expect(s.phase).toBe("LISTEN_CHOICE");

    s = voiceReducer(s, { type: "TRANSCRIPT", transcript: "mushkil sawal" });
    expect(s.phase).toBe("QUESTION_SPEAK");
    expect(s.context.usingHarderQuestion).toBe(true);
    expect(s.context.caption).toContain("12");
  });

  it("supports command-window mode, BARGE_IN, and auto-switch after 2 BARGE_IN_ERRORs", () => {
    let s = bootToListenTopic("hinglish");
    s = runEvents(s, [
      { type: "DEBUG_TOGGLE_INTERRUPT" },
      { type: "TRANSCRIPT", transcript: "fractions" },
      { type: "SPEECH_END" },
      { type: "TRANSCRIPT", transcript: "haan" },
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
      { type: "SPEECH_END" },
      { type: "TRANSCRIPT", transcript: "haan" },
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
    // 1. Interrupting GREETING with a 2-word topic confirms that topic directly
    let s = voiceReducer(createInitialState(), {
      type: "BOOT_COMPLETE",
      capabilities: CAPS_OK,
      savedLang: "hinglish",
      aiEnabled: true,
    });
    s = voiceReducer(s, { type: "MIC_TAP" }); // GREETING
    expect(s.phase).toBe("GREETING");
    expect(s.effects.find((e) => e.type === "SPEAK")).toMatchObject({
      allowBargeIn: true,
    });

    s = voiceReducer(s, { type: "BARGE_IN", transcript: "solar system" });
    expect(s.phase).toBe("CONFIRM_SPEAK");
    expect(s.context.candidateTopic?.topicId).toBe("solar-system");

    // 2. Enter lesson, interrupt LESSON_STEP with a cross-question -> ASK_FETCHING
    s = voiceReducer(s, { type: "SPEECH_END" });
    s = voiceReducer(s, { type: "TRANSCRIPT", transcript: "haan" });
    expect(s.phase).toBe("LESSON_STEP");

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
});
