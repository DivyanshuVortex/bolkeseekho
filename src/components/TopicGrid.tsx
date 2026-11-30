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
        padding: "0 12px",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
      }}
    >
      {showAiNote && (
        <p
          style={{
            margin: 0,
            padding: "8px 14px",
            borderRadius: "var(--radius-pill)",
            border: "var(--border-ink)",
            background: "var(--paper)",
            fontSize: "0.9rem",
            fontWeight: 700,
            color: "var(--vermillion-deep)",
            textAlign: "center",
          }}
        >
          {showLine(pack.aiNotSetNote, lang)}
        </p>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
          gap: "12px",
          width: "100%",
        }}
      >
        {TOPICS.map((topic, idx) => (
          <button
            key={topic.id}
            type="button"
            onClick={() => onSelectTopic(topic.id)}
            style={{
              minHeight: "64px",
              padding: "12px",
              borderRadius: "var(--radius-card)",
              border: "var(--border-ink)",
              background: idx % 2 === 0 ? "var(--sky)" : "var(--blush)",
              color: "var(--ink)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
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
