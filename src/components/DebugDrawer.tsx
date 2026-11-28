"use client";
// components/DebugDrawer.tsx — active only when ?debug=1 is in URL (spec §13)

import React, { useState, useSyncExternalStore } from "react";
import type { MachineEvent, MachineState } from "@/lib/machine/reducer";

export interface DebugDrawerProps {
  state: MachineState;
  dispatch: (event: MachineEvent) => void;
}

const GOLDEN_PATH_CHIPS = [
  "Mujhe fractions samajh nahi aa rahe",
  "haan",
  "ruko",
  "aage",
  "das",
  "do bata aath",
  "mushkil",
  "cricket ka score batao",
];

const emptySubscribe = () => () => {};

export function DebugDrawer({ state, dispatch }: DebugDrawerProps) {
  const enabled = useSyncExternalStore(
    emptySubscribe,
    () => window.location.search.includes("debug=1"),
    () => false
  );
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");

  if (!enabled) return null;

  return (
    <div style={{ position: "fixed", bottom: "8px", right: "8px", zIndex: 50 }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{
          background: "#312e81",
          color: "#e0e7ff",
          border: "1px solid #6366f1",
          borderRadius: "999px",
          padding: "0.35rem 0.75rem",
          fontSize: "0.75rem",
          fontWeight: 700,
          cursor: "pointer",
        }}
      >
        🛠 {state.phase}
      </button>

      {open && (
        <div
          style={{
            position: "fixed",
            inset: "auto 8px 46px 8px",
            maxWidth: "400px",
            marginLeft: "auto",
            maxHeight: "70dvh",
            overflowY: "auto",
            background: "#020617",
            border: "1px solid #6366f1",
            borderRadius: "0.75rem",
            padding: "0.75rem",
            fontSize: "0.75rem",
            fontFamily: "monospace",
            color: "#e2e8f0",
            boxShadow: "0 10px 30px rgba(0,0,0,0.65)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
            <strong>Phase: {state.phase} (#{state.seq})</strong>
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer" }}
            >
              ✕
            </button>
          </div>

          {/* Inject transcript */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!input.trim()) return;
              dispatch({
                type: "TRANSCRIPT",
                transcript: input.trim(),
                alternatives: [{ transcript: input.trim(), confidence: 0.95 }],
                confidence: 0.95,
              });
              setInput("");
            }}
            style={{ display: "flex", gap: "0.3rem", marginBottom: "0.4rem" }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Inject transcript…"
              style={{
                flex: 1,
                background: "#1e293b",
                color: "#fff",
                border: "1px solid #475569",
                borderRadius: "4px",
                padding: "0.25rem 0.4rem",
                fontSize: "0.75rem",
              }}
            />
            <button type="submit" style={miniBtn}>
              Inject
            </button>
          </form>

          {/* Quick golden-path chips */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.25rem", marginBottom: "0.5rem" }}>
            {GOLDEN_PATH_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() =>
                  dispatch({
                    type: "TRANSCRIPT",
                    transcript: chip,
                    alternatives: [{ transcript: chip, confidence: 0.95 }],
                    confidence: 0.95,
                  })
                }
                style={{
                  ...miniBtn,
                  background: "#1e293b",
                  fontSize: "0.68rem",
                }}
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Event triggers */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem", marginBottom: "0.5rem" }}>
            <button type="button" onClick={() => dispatch({ type: "SPEECH_END" })} style={miniBtn}>
              Fire SPEECH_END
            </button>
            <button type="button" onClick={() => dispatch({ type: "SILENCE" })} style={miniBtn}>
              Fire SILENCE
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: "DEBUG_TOGGLE_INTERRUPT" })}
              style={miniBtn}
            >
              Mode: {state.context.interruptMode}
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: "DEBUG_TOGGLE_OFFLINE" })}
              style={miniBtn}
            >
              {state.context.forceOffline ? "Forced Offline" : "Respect AI Health"}
            </button>
          </div>

          <pre style={{ margin: 0, whiteSpace: "pre-wrap", color: "#94a3b8", fontSize: "0.7rem" }}>
            {JSON.stringify(
              {
                lang: state.context.lang,
                activeLang: state.context.activeLang,
                stepIndex: state.context.stepIndex,
                listenFails: state.context.listenFails,
                confirmNos: state.context.confirmNos,
                reteachCount: state.context.reteachCount,
                hintUsed: state.context.hintUsed,
                slowerMode: state.context.slowerMode,
                flippedLocale: state.context.flippedLocale,
                lastTranscript: state.context.lastTranscript,
                candidateTopic: state.context.candidateTopic,
              },
              null,
              2
            )}
          </pre>
        </div>
      )}
    </div>
  );
}

const miniBtn: React.CSSProperties = {
  background: "#4338ca",
  color: "#fff",
  border: "none",
  borderRadius: "4px",
  padding: "0.25rem 0.45rem",
  cursor: "pointer",
  fontSize: "0.72rem",
};
