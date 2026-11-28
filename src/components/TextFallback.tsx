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
        gap: "0.5rem",
        width: "100%",
        padding: "0 0.75rem",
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
          padding: "0.5rem 0.8rem",
          borderRadius: "0.75rem",
          border: "1px solid #475569",
          background: "#0f172a",
          color: "var(--color-text)",
          fontSize: "1rem",
        }}
      />
      <button
        type="submit"
        style={{
          minHeight: "48px",
          minWidth: "72px",
          padding: "0.5rem 0.9rem",
          borderRadius: "0.75rem",
          border: "none",
          background: "var(--color-primary)",
          color: "#0f172a",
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

