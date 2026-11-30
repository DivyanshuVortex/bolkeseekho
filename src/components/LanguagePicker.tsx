"use client";
// components/LanguagePicker.tsx — three huge buttons in their own scripts

import React from "react";
import { getPack } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

export interface LanguagePickerProps {
  currentLang: Lang;
  onSelect: (lang: Lang) => void;
}

const OPTIONS: Array<{ lang: Lang; label: string }> = [
  { lang: "hi", label: "हिन्दी" },
  { lang: "hinglish", label: "Hinglish" },
  { lang: "en", label: "English" },
];

export function LanguagePicker({ currentLang, onSelect }: LanguagePickerProps) {
  const ui = getPack(currentLang).ui;

  return (
    <main
      className="bks-shell"
      style={{
        justifyContent: "center",
        alignItems: "center",
        gap: "24px",
        padding: "24px",
      }}
    >
      <h1
        style={{
          fontFamily: "var(--font-display)",
          fontSize: "clamp(1.8rem, 6vw, 2.5rem)",
          fontWeight: 800,
          color: "var(--ink)",
          margin: 0,
          textAlign: "center",
        }}
      >
        BolKeSeekho
      </h1>

      <p
        style={{
          color: "var(--ink-soft)",
          textAlign: "center",
          fontSize: "1.05rem",
          margin: 0,
        }}
      >
        {ui.chooseLang} / Choose your language
      </p>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          width: "100%",
          maxWidth: "290px",
        }}
      >
        {OPTIONS.map(({ lang, label }) => (
          <button
            key={lang}
            type="button"
            onClick={() => onSelect(lang)}
            style={{
              padding: "16px 24px",
              fontSize: "1.4rem",
              fontWeight: 700,
              borderRadius: "var(--radius-card)",
              border:
                lang === currentLang
                  ? "3px solid var(--vermillion)"
                  : "var(--border-ink)",
              background: "var(--paper)",
              color: "var(--ink)",
              cursor: "pointer",
              minHeight: "64px",
              touchAction: "manipulation",
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </main>
  );
}
