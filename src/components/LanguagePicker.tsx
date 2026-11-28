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
      style={{
        height: "100dvh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "1.5rem",
        padding: "1.5rem",
        maxWidth: "420px",
        margin: "0 auto",
      }}
    >
      <h1
        style={{
          fontSize: "clamp(1.7rem, 6vw, 2.3rem)",
          fontWeight: 800,
          color: "var(--color-caption)",
          margin: 0,
          textAlign: "center",
        }}
      >
        BolKeSeekho
      </h1>

      <p
        style={{
          color: "var(--color-text-muted)",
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
          gap: "0.9rem",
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
              padding: "1rem 1.5rem",
              fontSize: "1.4rem",
              fontWeight: 700,
              borderRadius: "var(--radius)",
              border: "2px solid var(--color-primary)",
              background: "var(--color-surface)",
              color: "var(--color-text)",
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

