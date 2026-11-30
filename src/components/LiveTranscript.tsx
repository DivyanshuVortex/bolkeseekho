"use client";
// components/LiveTranscript.tsx — child's spoken words as heard

import React from "react";

export interface LiveTranscriptProps {
  interim: string;
  last: string;
}

export function LiveTranscript({ interim, last }: LiveTranscriptProps) {
  const text = interim || last;
  const isLive = Boolean(interim);

  return (
    <div
      style={{
        width: "100%",
        minHeight: "2.2rem",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "0 16px",
      }}
    >
      {text ? (
        <div
          style={{
            background: isLive ? "var(--sage)" : "var(--paper)",
            border: isLive ? "2px solid var(--leaf)" : "var(--border-ink)",
            borderRadius: "var(--radius-pill)",
            padding: "4px 16px",
            fontSize: "0.95rem",
            color: isLive ? "var(--ink)" : "var(--ink-soft)",
            maxWidth: "100%",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          “{text}”
        </div>
      ) : null}
    </div>
  );
}
