// tests/voice.test.ts — unit tests for voice utilities (pure functions only)
// These tests run in jsdom (no actual speech APIs), so we test only logic.

import { describe, it, expect } from "vitest";
import { isEcho, classifyInterrupt } from "@/lib/voice/echoGuard";
import { show, say } from "@/lib/types";
import type { Line } from "@/lib/types";

// ---------------------------------------------------------------------------
// echoGuard
// ---------------------------------------------------------------------------

describe("isEcho", () => {
  it("returns true for < 2 word heard transcripts", () => {
    expect(isEcho("haan", "नमस्ते आज क्या सीखना है")).toBe(true);
    expect(isEcho("hello", "नमस्ते आज क्या सीखना है")).toBe(true);
    expect(isEcho("solar system", "नमस्ते आज क्या सीखना है")).toBe(false);
    expect(isEcho("hello", "नमस्ते आज क्या सीखना है")).toBe(true);
    expect(isEcho("solar system", "नमस्ते आज क्या सीखना है")).toBe(false);
  });

  it("returns true when majority of words match the spoken line", () => {
    // 3 of 4 heard words appear in the spoken line
    expect(isEcho("namaste aaj kya seekhna", "namaste aaj kya seekhna hai")).toBe(true);
  });

  it("matches Devanagari spoken line against Romanized STT echo", () => {
    expect(
      isEcho("namaste aaj kya seekhna", "नमस्ते, आज क्या सीखना है?")
    ).toBe(true);
  });

  it("returns false when heard words are mostly different from spoken line", () => {
    expect(isEcho("mujhe fractions nahi samajh", "namaste aaj kya seekhna")).toBe(false);
  });

  it("returns false when spoken line is empty", () => {
    expect(isEcho("hello world test", "")).toBe(false);
  });
});

describe("classifyInterrupt", () => {
  it("detects 'ruko' as a command", () => {
    expect(classifyInterrupt("ruko", "some spoken line here", "full-duplex")).toBe("command");
  });

  it("detects 'aage' as a command", () => {
    expect(classifyInterrupt("aage badho", "currently speaking text", "full-duplex")).toBe("command");
  });

  it("returns barge-in when child says something unrelated to spoken line", () => {
    expect(
      classifyInterrupt(
        "mujhe fractions nahi samajh aa raha",
        "namaste aaj kya seekhna",
        "full-duplex"
      )
    ).toBe("barge-in");
  });

  it("returns ignore in command-window mode for non-command", () => {
    expect(
      classifyInterrupt(
        "mujhe fractions nahi samajh aa raha",
        "some text",
        "command-window"
      )
    ).toBe("ignore");
  });

  it("still detects commands in command-window mode", () => {
    expect(classifyInterrupt("phir se bolo", "some text", "command-window")).toBe("command");
  });
});

// ---------------------------------------------------------------------------
// Line helpers
// ---------------------------------------------------------------------------

describe("show / say Line helpers", () => {
  const line: Line = {
    hi: "नमस्ते",
    roman: "Namaste",
    en: "Hello",
  };

  it("show hi returns Devanagari", () => {
    expect(show(line, "hi")).toBe("नमस्ते");
  });

  it("show hinglish returns Roman", () => {
    expect(show(line, "hinglish")).toBe("Namaste");
  });

  it("show en returns English", () => {
    expect(show(line, "en")).toBe("Hello");
  });

  it("say hi/hinglish returns Devanagari (better voice pronunciation)", () => {
    expect(say(line, "hi")).toBe("नमस्ते");
    expect(say(line, "hinglish")).toBe("नमस्ते");
  });

  it("say en returns English", () => {
    expect(say(line, "en")).toBe("Hello");
  });

  it("falls back gracefully when a rendering is missing", () => {
    const partial: Line = { en: "Only English" };
    expect(show(partial, "hi")).toBe("Only English"); // fallback chain
    expect(show(partial, "hinglish")).toBe("Only English");
  });
});

