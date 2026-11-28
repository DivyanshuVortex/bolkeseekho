"use client";

/**
 * /dev/voice — Voice spike page (spec §6.5)
 *
 * Tests:
 *  1. List all available TTS voices
 *  2. Speak Hindi, Hinglish, and English lines
 *  3. Start recognition with a selectable locale — shows interim, final, all alternatives,
 *     confidence and errors with timestamps
 *  4. Echo test: speak + recognize simultaneously and log what recognition heard
 *
 * Open this on the real phone first. Report:
 *  - Which Hindi voices appear?
 *  - Is the first utterance silent? (autoplay block?)
 *  - Does echo appear in the recognition log during TTS?
 */

import { useState, useCallback, useRef } from "react";
import { detectCapabilities, pickVoice } from "@/lib/voice/support";
import {
  speak,
  cancel,
  notifyUserGesture,
  setTtsMode,
  setTtsLang,
  tryAutoplay,
} from "@/lib/voice/tts";
import { listen, startBargeIn } from "@/lib/voice/stt";
import type { Lang } from "@/lib/types";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface LogEntry {
  ts: string;
  tag: string;
  text: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function ts(): string {
  return new Date().toISOString().slice(11, 23);
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function VoiceDevPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [locale, setLocale] = useState<"hi-IN" | "en-IN">("hi-IN");
  const [interimText, setInterimText] = useState("");
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [echoRunning, setEchoRunning] = useState(false);
  const [caps, setCaps] = useState<string>("");
  const bargeInAbortRef = useRef<(() => void) | null>(null);

  const log = useCallback((tag: string, text: string) => {
    setLogs((prev) => [{ ts: ts(), tag, text }, ...prev.slice(0, 99)]);
  }, []);

  // ---------------------------------------------------------------------------
  // 1. Detect capabilities
  // ---------------------------------------------------------------------------
  const handleDetect = async () => {
    notifyUserGesture(); // This tap counts as the user gesture
    const c = await detectCapabilities("hi");
    const summary = JSON.stringify(c, null, 2);
    setCaps(summary);
    log("CAPS", summary);
  };

  // ---------------------------------------------------------------------------
  // 2. List voices
  // ---------------------------------------------------------------------------
  const handleListVoices = () => {
    notifyUserGesture();
    if (!("speechSynthesis" in window)) {
      log("VOICES", "speechSynthesis not available");
      return;
    }
    const all = speechSynthesis.getVoices();
    setVoices(all);
    if (all.length === 0) {
      log("VOICES", "No voices yet — waiting for voiceschanged…");
      speechSynthesis.addEventListener(
        "voiceschanged",
        () => {
          const v = speechSynthesis.getVoices();
          setVoices(v);
          log("VOICES", `voiceschanged fired: ${v.length} voices`);
          v.forEach((voice) => log("VOICE", `${voice.name} [${voice.lang}]`));
        },
        { once: true }
      );
    } else {
      all.forEach((v) => log("VOICE", `${v.name} [${v.lang}]`));
      log("VOICES", `${all.length} voices listed`);
    }
  };

  // ---------------------------------------------------------------------------
  // 3. Try autoplay (must be done immediately after gesture)
  // ---------------------------------------------------------------------------
  const handleTryAutoplay = async () => {
    notifyUserGesture();
    setTtsMode("voice");
    setTtsLang("hi");
    log("AUTOPLAY", "testing…");
    const ok = await tryAutoplay("नमस्ते");
    log("AUTOPLAY", ok ? "✅ audio started" : "❌ blocked (will show caption)");
  };

  // ---------------------------------------------------------------------------
  // 4. Speak Hindi
  // ---------------------------------------------------------------------------
  const handleSpeakHindi = async () => {
    notifyUserGesture();
    setTtsMode("voice");
    setTtsLang("hi");
    setSpeaking(true);
    log("TTS-HI", "Speaking Hindi…");
    try {
      await speak("नमस्ते, आज क्या सीखना है?");
      log("TTS-HI", "✅ done");
    } catch (e) {
      log("TTS-HI", `❌ ${e}`);
    } finally {
      setSpeaking(false);
    }
  };

  // ---------------------------------------------------------------------------
  // 5. Speak Hinglish
  // ---------------------------------------------------------------------------
  const handleSpeakHinglish = async () => {
    notifyUserGesture();
    setTtsMode("voice");
    setTtsLang("hinglish");
    setSpeaking(true);
    log("TTS-HINGLISH", "Speaking Hinglish (via hi-IN voice)…");
    try {
      // Speech uses the hi Devanagari text even for Hinglish (better pronunciation)
      await speak("नमस्ते, आज क्या सीखना है?");
      log("TTS-HINGLISH", "✅ done");
    } catch (e) {
      log("TTS-HINGLISH", `❌ ${e}`);
    } finally {
      setSpeaking(false);
    }
  };

  // ---------------------------------------------------------------------------
  // 6. Speak English
  // ---------------------------------------------------------------------------
  const handleSpeakEnglish = async () => {
    notifyUserGesture();
    setTtsMode("voice");
    setTtsLang("en");
    setSpeaking(true);
    log("TTS-EN", "Speaking English…");
    try {
      await speak("Hello, what would you like to learn today?");
      log("TTS-EN", "✅ done");
    } catch (e) {
      log("TTS-EN", `❌ ${e}`);
    } finally {
      setSpeaking(false);
    }
  };

  // ---------------------------------------------------------------------------
  // 7. Cancel TTS
  // ---------------------------------------------------------------------------
  const handleCancel = () => {
    cancel();
    setSpeaking(false);
    log("TTS", "cancelled");
  };

  // ---------------------------------------------------------------------------
  // 8. Recognize once
  // ---------------------------------------------------------------------------
  const handleRecognize = async () => {
    notifyUserGesture();
    if (listening) return;
    setListening(true);
    setInterimText("");
    log("STT", `Starting recognition with locale ${locale}…`);

    const lang: Lang = locale === "en-IN" ? "en" : "hi";

    const result = await listen({
      lang,
      onInterim: (t) => {
        setInterimText(t);
        log("STT-INTERIM", t);
      },
    });

    setListening(false);
    setInterimText("");

    if (result.kind === "transcript") {
      log("STT-FINAL", result.transcript ?? "");
      result.alternatives?.forEach((alt, i) => {
        log(
          `STT-ALT-${i}`,
          `"${alt.transcript}" confidence=${alt.confidence === 0 ? "unknown" : alt.confidence.toFixed(2)}`
        );
      });
    } else {
      log("STT-RESULT", result.kind + (result.error ? ` (${result.error})` : ""));
    }
  };

  // ---------------------------------------------------------------------------
  // 9. Echo test: speak a line and recognize at the same time
  // ---------------------------------------------------------------------------
  const handleEchoTest = async () => {
    notifyUserGesture();
    if (bargeInAbortRef.current) {
      bargeInAbortRef.current();
      bargeInAbortRef.current = null;
      setEchoRunning(false);
      log("ECHO", "stopped barge-in listener");
      return;
    }

    log("ECHO", "Starting echo test — speaking while recognizing…");
    setTtsMode("voice");
    setTtsLang("hi");
    setEchoRunning(true);

    // Start barge-in listener first
    const abort = startBargeIn("hi", {
      onInterim: (t) => log("ECHO-INTERIM", t),
      onFinal: (r) =>
        log("ECHO-FINAL", r.transcript ?? r.kind),
    });
    bargeInAbortRef.current = abort;

    // Now speak a few lines
    setSpeaking(true);
    for (const line of [
      "नमस्ते, आज क्या सीखना है?",
      "अच्छा, तुम्हें fractions में दिक्कत हो रही है, सही?",
      "एक मिनट, लेसन तैयार करते हैं।",
    ]) {
      log("ECHO-TTS", `Speaking: "${line}"`);
      await speak(line);
    }
    setSpeaking(false);
    log("ECHO", "TTS done. Check if any ECHO-FINAL lines matched the spoken text.");
  };

  // ---------------------------------------------------------------------------
  // Pick best hi-IN voice
  // ---------------------------------------------------------------------------
  const bestHiVoice = pickVoice(voices, "hi");
  const bestEnVoice = pickVoice(voices, "en");

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <div
      style={{
        fontFamily: "system-ui, sans-serif",
        maxWidth: "640px",
        margin: "0 auto",
        padding: "1rem",
        background: "#0f172a",
        color: "#f8fafc",
        minHeight: "100dvh",
      }}
    >
      <h1 style={{ fontSize: "1.3rem", marginBottom: "0.5rem" }}>
        🎙️ /dev/voice — Voice Spike
      </h1>
      <p style={{ color: "#94a3b8", fontSize: "0.85rem", marginTop: 0 }}>
        Open on your Android phone in Chrome. Test each section in order.
      </p>

      {/* Section: Detect */}
      <section style={sectionStyle}>
        <h2 style={h2Style}>1. Detect Capabilities</h2>
        <button onClick={handleDetect} style={btnStyle}>
          Detect Capabilities (tap first)
        </button>
        {caps && (
          <pre style={{ fontSize: "0.75rem", color: "#6ee7b7", whiteSpace: "pre-wrap" }}>
            {caps}
          </pre>
        )}
      </section>

      {/* Section: Voices */}
      <section style={sectionStyle}>
        <h2 style={h2Style}>2. List Voices</h2>
        <button onClick={handleListVoices} style={btnStyle}>
          List All Voices
        </button>
        {voices.length > 0 && (
          <div style={{ marginTop: "0.5rem" }}>
            <p style={{ fontSize: "0.85rem", color: "#94a3b8" }}>
              Best hi-IN: {bestHiVoice ? `${bestHiVoice.name} [${bestHiVoice.lang}]` : "none found ⚠️"}
            </p>
            <p style={{ fontSize: "0.85rem", color: "#94a3b8" }}>
              Best en-IN: {bestEnVoice ? `${bestEnVoice.name} [${bestEnVoice.lang}]` : "none found"}
            </p>
            <details>
              <summary style={{ cursor: "pointer", fontSize: "0.85rem", color: "#94a3b8" }}>
                All {voices.length} voices
              </summary>
              <ul style={{ fontSize: "0.75rem", maxHeight: "200px", overflowY: "auto" }}>
                {voices.map((v) => (
                  <li key={v.name}>
                    {v.name} [{v.lang}] {v.localService ? "(local)" : "(network)"}
                  </li>
                ))}
              </ul>
            </details>
          </div>
        )}
      </section>

      {/* Section: Autoplay */}
      <section style={sectionStyle}>
        <h2 style={h2Style}>3. Test Autoplay</h2>
        <p style={{ fontSize: "0.8rem", color: "#94a3b8" }}>
          Chrome blocks TTS before first user gesture. Tap this immediately after page load.
        </p>
        <button onClick={handleTryAutoplay} style={btnStyle}>
          Try Autoplay (tap immediately after load)
        </button>
      </section>

      {/* Section: TTS */}
      <section style={sectionStyle}>
        <h2 style={h2Style}>4. Text to Speech</h2>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <button onClick={handleSpeakHindi} disabled={speaking} style={btnStyle}>
            Speak Hindi
          </button>
          <button onClick={handleSpeakHinglish} disabled={speaking} style={btnStyle}>
            Speak Hinglish
          </button>
          <button onClick={handleSpeakEnglish} disabled={speaking} style={btnStyle}>
            Speak English
          </button>
          <button
            onClick={handleCancel}
            style={{ ...btnStyle, background: "#7f1d1d", borderColor: "#ef4444" }}
          >
            Cancel TTS
          </button>
        </div>
        {speaking && <p style={{ color: "#f59e0b" }}>🔊 Speaking…</p>}
      </section>

      {/* Section: Recognition */}
      <section style={sectionStyle}>
        <h2 style={h2Style}>5. Speech Recognition</h2>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
          <label style={{ fontSize: "0.9rem" }}>
            Locale:{" "}
            <select
              value={locale}
              onChange={(e) => setLocale(e.target.value as "hi-IN" | "en-IN")}
              style={{
                background: "#1e293b",
                color: "#f8fafc",
                border: "1px solid #334155",
                borderRadius: "4px",
                padding: "0.3rem",
              }}
            >
              <option value="hi-IN">hi-IN (Hindi)</option>
              <option value="en-IN">en-IN (English India)</option>
            </select>
          </label>
          <button
            onClick={handleRecognize}
            disabled={listening}
            style={{ ...btnStyle, background: listening ? "#064e3b" : btnStyle.background }}
          >
            {listening ? "🎤 Listening…" : "Start Recognition"}
          </button>
        </div>
        {interimText && (
          <p style={{ color: "#fef3c7", fontSize: "1.1rem", marginTop: "0.5rem" }}>
            💬 {interimText}
          </p>
        )}
      </section>

      {/* Section: Echo test */}
      <section style={sectionStyle}>
        <h2 style={h2Style}>6. Echo Test</h2>
        <p style={{ fontSize: "0.8rem", color: "#94a3b8" }}>
          Runs TTS and STT simultaneously to see if the app hears its own voice.
          Watch for ECHO-FINAL entries that match the spoken text.
        </p>
        <button
          onClick={handleEchoTest}
          style={{
            ...btnStyle,
            background: echoRunning ? "#7f1d1d" : btnStyle.background,
            borderColor: echoRunning ? "#ef4444" : btnStyle.borderColor,
          }}
        >
          {echoRunning ? "Stop Echo Test" : "Start Echo Test"}
        </button>
      </section>

      {/* Log */}
      <section style={sectionStyle}>
        <h2 style={h2Style}>Log</h2>
        <button
          onClick={() => setLogs([])}
          style={{ ...btnStyle, fontSize: "0.75rem", padding: "0.3rem 0.6rem" }}
        >
          Clear
        </button>
        <div
          style={{
            marginTop: "0.5rem",
            maxHeight: "340px",
            overflowY: "auto",
            fontFamily: "monospace",
            fontSize: "0.78rem",
            background: "#0a0f1a",
            border: "1px solid #1e293b",
            borderRadius: "8px",
            padding: "0.5rem",
          }}
        >
          {logs.length === 0 && (
            <p style={{ color: "#334155" }}>No log entries yet.</p>
          )}
          {logs.map((entry, i) => (
            <div key={i} style={{ marginBottom: "0.2rem" }}>
              <span style={{ color: "#475569" }}>[{entry.ts}] </span>
              <span style={{ color: tagColor(entry.tag), fontWeight: 600 }}>
                {entry.tag}{" "}
              </span>
              <span>{entry.text}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Phone test checklist */}
      <section style={sectionStyle}>
        <h2 style={h2Style}>📱 Phone Test Checklist</h2>
        <ol style={{ fontSize: "0.85rem", color: "#94a3b8", lineHeight: "1.8" }}>
          <li>Open this page in Chrome on the Android phone.</li>
          <li>Tap &quot;Detect Capabilities&quot; — confirm hasSTT and hasTTS are true.</li>
          <li>Tap &quot;List Voices&quot; — confirm a hi-IN voice appears.</li>
          <li>Tap &quot;Try Autoplay&quot; immediately after page load. Is it blocked?</li>
          <li>Tap &quot;Speak Hindi&quot; — hear the greeting in Hindi.</li>
          <li>Tap &quot;Start Recognition&quot; — say something in Hindi or English.
            Confirm interim text appears and all 3 alternatives are logged.</li>
          <li>Tap &quot;Start Echo Test&quot; — watch if the app hears its own voice
            in ECHO-FINAL. Report the echo ratio.</li>
        </ol>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const sectionStyle: React.CSSProperties = {
  marginBottom: "1.5rem",
  padding: "1rem",
  background: "#1e293b",
  borderRadius: "0.75rem",
  border: "1px solid #334155",
};

const h2Style: React.CSSProperties = {
  fontSize: "1rem",
  margin: "0 0 0.75rem",
  color: "#fef3c7",
};

const btnStyle: React.CSSProperties = {
  padding: "0.6rem 1.1rem",
  background: "#1d4ed8",
  color: "#fff",
  border: "1px solid #3b82f6",
  borderRadius: "0.5rem",
  cursor: "pointer",
  fontSize: "0.9rem",
  minHeight: "44px",
  touchAction: "manipulation",
};

function tagColor(tag: string): string {
  if (tag.startsWith("STT")) return "#6ee7b7";
  if (tag.startsWith("TTS")) return "#a78bfa";
  if (tag.startsWith("ECHO")) return "#fb923c";
  if (tag === "CAPS") return "#f59e0b";
  if (tag === "VOICES" || tag === "VOICE") return "#38bdf8";
  return "#94a3b8";
}

