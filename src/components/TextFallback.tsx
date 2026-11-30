"use client";
// components/TextFallback.tsx — compact last-resort text input (acts like a transcript)

import React, { useState } from "react";
import { Send } from "lucide-react";
import { getPack } from "@/lib/i18n";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import type { Lang } from "@/lib/types";

export interface TextFallbackProps {
  lang: Lang;
  onSubmit: (text: string) => void;
}

export function TextFallback({ lang, onSubmit }: TextFallbackProps) {
  const [value, setValue] = useState("");
  const ui = getPack(lang).ui;
  const trimmed = value.trim();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmed) return;
    onSubmit(trimmed);
    setValue("");
  };

  return (
    <form onSubmit={handleSubmit} className="bks-form-row">
      <Field
        label={ui.typeFieldLabel}
        type="text"
        maxLength={300}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={ui.typePlaceholder}
        aria-label={ui.typePlaceholder}
      />
      <Button type="submit" variant="primary" disabled={!trimmed}>
        <Send size={16} strokeWidth={2.2} aria-hidden />
        <span>{ui.send}</span>
      </Button>
    </form>
  );
}
