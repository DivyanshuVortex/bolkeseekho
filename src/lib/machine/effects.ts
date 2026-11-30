// machine/effects.ts — effect descriptions (pure data, no side-effects here)

import type { Lang, Question } from "@/lib/types";

export type Effect =
  | { type: "CANCEL_ALL" }
  | { type: "SAVE_LANG"; lang: Lang }
  | {
      type: "RECORD_PROGRESS";
      topicLabel: string;
      topicId?: string;
      quickCheckScore?: number;
    }
  | { type: "HIGHLIGHT_PARTS"; ids: string[] }
  | { type: "TRY_AUTOPLAY"; text: string; lang: Lang }
  | {
      type: "SPEAK";
      text: string;
      speechText: string;
      lang: Lang;
      rate?: number;
      /** When true, also run barge-in listener while speaking (Phase 6 full-duplex). */
      allowBargeIn?: boolean;
      /** Scene3D object IDs to highlight for each spoken sentence chunk. */
      focusList?: string[][];
    }
  | {
      type: "LISTEN";
      lang: Lang;
      timeoutMs: number;
      flippedLocale: boolean;
      mode: "turn" | "command";
    }
  | { type: "START_TIMER"; ms: number }
  | { type: "FETCH_UNDERSTAND"; utterance: string; lang: Lang; requestId: number }
  | {
      type: "FETCH_LESSON";
      requestId: number;
      topicId?: string;
      topicLabel: string;
      lang: Lang;
      avoid?: string[];
    }
  | {
      type: "FETCH_JUDGE";
      requestId: number;
      lessonId: string;
      question: Question;
      utterance: string;
      lang: Lang;
    }
  | {
      type: "FETCH_ASK";
      requestId: number;
      topicId?: string;
      topicLabel: string;
      question: string;
      lang: Lang;
      history: Array<{ role: "user" | "assistant"; text: string }>;
    };
