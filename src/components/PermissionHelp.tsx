"use client";
// components/PermissionHelp.tsx — numbered steps for blocked mic / insecure origin

import React from "react";
import { getPack } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { TextFallback } from "@/components/TextFallback";

export interface PermissionHelpProps {
  lang: Lang;
  isSecure: boolean;
  onRetry: () => void;
  onTextSubmit: (text: string) => void;
}

export function PermissionHelp({
  lang,
  isSecure,
  onRetry,
  onTextSubmit,
}: PermissionHelpProps) {
  const ui = getPack(lang).ui;

  return (
    <div
      style={{
        width: "100%",
        padding: "0 12px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
      }}
    >
      <div
        style={{
          background: "var(--paper)",
          color: "var(--ink)",
          border: "2px solid var(--vermillion)",
          borderRadius: "var(--radius-card)",
          padding: "12px 16px",
          fontSize: "0.92rem",
          lineHeight: 1.5,
        }}
      >
        {!isSecure && (
          <p style={{ margin: "0 0 8px", color: "var(--vermillion-deep)", fontWeight: 700 }}>
            ⚠️ {ui.insecureContextHelp}
          </p>
        )}
        <ol style={{ margin: 0, paddingLeft: "1.1rem" }}>
          {ui.micSteps.map((step, i) => (
            <li key={i} style={{ marginBottom: "4px" }}>
              {step.replace(/^\d+\.\s*/, "")}
            </li>
          ))}
        </ol>
      </div>

      <button
        type="button"
        onClick={onRetry}
        style={{
          minHeight: "56px",
          borderRadius: "var(--radius-control)",
          border: "2px solid var(--vermillion)",
          background: "var(--vermillion)",
          color: "var(--white)",
          fontSize: "1.05rem",
          fontWeight: 700,
          cursor: "pointer",
          touchAction: "manipulation",
        }}
      >
        {ui.tryAgain}
      </button>

      <TextFallback lang={lang} onSubmit={onTextSubmit} />
    </div>
  );
}
