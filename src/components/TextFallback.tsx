"use client";
// components/TextFallback.tsx — compact last-resort text input (acts like a transcript)

import React, { useState } from "react";
import { getPack } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

export interface TextFallbackProps {
  lang: Lang;
  onSubmit: (text: string) => void;
}

export function TextFallback({ lang, onSubmit }: TextFallbackProps) {
  const [value, setValue] = useState("");
  const ui = getPack(lang).ui;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
    setValue("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        display: "flex",
        gap: "8px",
        width: "100%",
        padding: "0 4px",
      }}
    >
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={ui.typePlaceholder}
        aria-label={ui.typePlaceholder}
        style={{
          flex: 1,
          minHeight: "48px",
          padding: "8px 12px",
          borderRadius: "var(--radius-control)",
          border: "var(--border-ink)",
          background: "var(--paper)",
          color: "var(--ink)",
          fontSize: "1rem",
        }}
      />
      <button
        type="submit"
        style={{
          minHeight: "48px",
          minWidth: "72px",
          padding: "8px 16px",
          borderRadius: "var(--radius-control)",
          border: "2px solid var(--vermillion)",
          background: "var(--vermillion)",
          color: "var(--white)",
          fontWeight: 700,
          fontSize: "0.95rem",
          cursor: "pointer",
          touchAction: "manipulation",
        }}
      >
        {ui.send}
      </button>
    </form>
  );
}
