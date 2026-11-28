"use client";

import { useState, useEffect } from "react";
import type { Lang } from "@/lib/types";
import { loadLang, saveLang } from "@/lib/storage";

type AppMode = "lang-select" | "ready";

export default function HomePage() {
  const [mode, setMode] = useState<AppMode>("lang-select");
  const [lang, setLang] = useState<Lang>("hi");
  const [aiAvailable, setAiAvailable] = useState(false);

  useEffect(() => {
    // Check if language is already saved
    const saved = loadLang();
    if (saved === "hi" || saved === "hinglish" || saved === "en") {
      setLang(saved);
      setMode("ready");
    }
    // Check AI availability from health endpoint
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => setAiAvailable(d.ai === true))
      .catch(() => setAiAvailable(false));
  }, []);

  const pickLang = (l: Lang) => {
    saveLang(l);
    setLang(l);
    setMode("ready");
  };

  if (mode === "lang-select") {
    return (
      <main
        style={{
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "2rem",
          padding: "2rem",
        }}
      >
        <h1
          style={{
            fontSize: "clamp(1.6rem, 5vw, 2.4rem)",
            fontWeight: 700,
            textAlign: "center",
            color: "var(--color-caption)",
            margin: 0,
          }}
        >
          BolKeSeekho
        </h1>
        <p
          style={{
            color: "var(--color-text-muted)",
            textAlign: "center",
            fontSize: "1.1rem",
          }}
        >
          अपनी भाषा चुनो / Choose your language
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: "1rem", width: "100%", maxWidth: "280px" }}>
          {(
            [
              { lang: "hi" as const, label: "हिन्दी" },
              { lang: "hinglish" as const, label: "Hinglish" },
              { lang: "en" as const, label: "English" },
            ] as const
          ).map(({ lang: l, label }) => (
            <button
              key={l}
              onClick={() => pickLang(l)}
              style={{
                padding: "1.1rem 2rem",
                fontSize: "1.4rem",
                fontWeight: 700,
                borderRadius: "var(--radius)",
                border: "2px solid var(--color-primary)",
                background: "var(--color-surface)",
                color: "var(--color-text)",
                cursor: "pointer",
                minHeight: "64px",
                touchAction: "manipulation",
                transition: "background 0.15s",
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </main>
    );
  }

  // READY state — main voice screen placeholder
  const greeting =
    lang === "en"
      ? "Hello, what would you like to learn today?"
      : lang === "hinglish"
      ? "Namaste, aaj kya seekhna hai?"
      : "नमस्ते, आज क्या सीखना है?";

  return (
    <main
      style={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "0",
        maxWidth: "420px",
        margin: "0 auto",
      }}
    >
      {/* Top bar */}
      <header
        style={{
          width: "100%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "0.75rem 1rem",
          borderBottom: "1px solid var(--color-surface)",
        }}
      >
        <button
          onClick={() => { saveLang("hi"); setMode("lang-select"); }}
          aria-label="Home"
          style={{
            background: "none",
            border: "none",
            color: "var(--color-text-muted)",
            fontSize: "1.3rem",
            cursor: "pointer",
            padding: "0.5rem",
            minWidth: "44px",
            minHeight: "44px",
          }}
        >
          🏠
        </button>

        <button
          onClick={() => setMode("lang-select")}
          aria-label="Change language"
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-text-muted)",
            borderRadius: "999px",
            color: "var(--color-text)",
            fontSize: "0.85rem",
            padding: "0.3rem 0.9rem",
            cursor: "pointer",
            minHeight: "36px",
          }}
        >
          {lang === "hi" ? "हिन्दी" : lang === "hinglish" ? "Hinglish" : "English"}
        </button>

        <span
          style={{
            fontSize: "0.75rem",
            padding: "0.25rem 0.6rem",
            borderRadius: "999px",
            background: aiAvailable ? "#064e3b" : "#1e293b",
            color: aiAvailable ? "#6ee7b7" : "var(--color-text-muted)",
            border: `1px solid ${aiAvailable ? "#6ee7b7" : "var(--color-text-muted)"}`,
          }}
        >
          {aiAvailable ? "AI" : "Offline"}
        </span>
      </header>

      {/* Visual stage */}
      <section
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
          minHeight: "200px",
        }}
      >
        {/* Idle animation — a friendly waveform */}
        <div aria-hidden style={{ opacity: 0.3, fontSize: "4rem" }}>🎙️</div>
      </section>

      {/* Caption — spoken text, aria-live for screen readers */}
      <div
        aria-live="polite"
        role="status"
        style={{
          width: "100%",
          padding: "1rem 1.5rem",
          fontSize: "clamp(1.2rem, 5vw, 1.5rem)",
          fontWeight: 700,
          color: "var(--color-caption)",
          textAlign: "center",
          minHeight: "5rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {greeting}
      </div>

      {/* Mic button */}
      <div
        style={{
          padding: "1.5rem 1rem 2rem",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "1rem",
          width: "100%",
        }}
      >
        <button
          aria-label={lang === "en" ? "Tap to speak" : "बोलने के लिए दबाएं"}
          style={{
            width: "96px",
            height: "96px",
            borderRadius: "50%",
            border: "none",
            background: "var(--color-primary)",
            color: "#000",
            fontSize: "2.4rem",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 0 0 8px rgba(245,158,11,0.2)",
            touchAction: "manipulation",
            transition: "transform 0.1s",
          }}
        >
          🎤
        </button>
        <p style={{ color: "var(--color-text-muted)", fontSize: "0.9rem", margin: 0 }}>
          {lang === "en" ? "Tap to speak" : lang === "hinglish" ? "Bolne ke liye dabao" : "बोलने के लिए दबाएं"}
        </p>
      </div>
    </main>
  );
}
