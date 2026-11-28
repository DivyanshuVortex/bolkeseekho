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
        padding: "0 1rem",
      }}
    >
      {text ? (
        <div
          style={{
            background: isLive ? "rgba(16, 185, 129, 0.16)" : "var(--color-surface)",
            border: `1px solid ${isLive ? "#10b981" : "#334155"}`,
            borderRadius: "999px",
            padding: "0.25rem 0.9rem",
            fontSize: "0.95rem",
            color: isLive ? "#a7f3d0" : "#cbd5e1",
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

