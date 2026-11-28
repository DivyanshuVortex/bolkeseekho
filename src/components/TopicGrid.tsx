"use client";
// components/TopicGrid.tsx — 2x3 large picture tiles for fallback topic selection

import React from "react";
import { getPack, showLine } from "@/lib/i18n";
import { TOPICS } from "@/lib/lessons";
import type { Lang } from "@/lib/types";

export interface TopicGridProps {
  lang: Lang;
  showAiNote: boolean;
  onSelectTopic: (topicId: string) => void;
}

export function TopicGrid({ lang, showAiNote, onSelectTopic }: TopicGridProps) {
  const pack = getPack(lang);

  return (
    <div
      style={{
        width: "100%",
        padding: "0 0.75rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.5rem",
      }}
    >
      {showAiNote && (
        <p
          style={{
            margin: 0,
            fontSize: "0.85rem",
            color: "#fbbf24",
            textAlign: "center",
          }}
        >
          {showLine(pack.aiNotSetNote, lang)}
        </p>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, 1fr)",
          gap: "0.6rem",
          width: "100%",
        }}
      >
        {TOPICS.map((topic) => (
          <button
            key={topic.id}
            type="button"
            onClick={() => onSelectTopic(topic.id)}
            style={{
              minHeight: "64px",
              padding: "0.55rem 0.6rem",
              borderRadius: "0.85rem",
              border: "2px solid #334155",
              background: "var(--color-surface)",
              color: "var(--color-text)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              textAlign: "left",
              touchAction: "manipulation",
            }}
          >
            <span style={{ fontSize: "1.6rem", flexShrink: 0 }} aria-hidden>
              {topic.icon}
            </span>
            <span
              style={{
                fontSize: "0.95rem",
                fontWeight: 700,
                lineHeight: 1.2,
              }}
            >
              {showLine(topic.title, lang)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

