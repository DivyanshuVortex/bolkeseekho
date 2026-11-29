// BolKeSeekho — shared constants (pure, no side-effects)

export const NO_SPEECH_MS = 7000;
export const ANSWER_SILENCE_MS = 9000;
export const COMMAND_WINDOW_MS = 2500;
export const MAX_LISTEN_FAILS = 2;
export const MAX_CONFIRM_NOS = 3;
export const MAX_RETEACH = 2;
export const LOW_CONFIDENCE = 0.45;
export const STRONG_MATCH = 0.8;
export const TTS_RATE = 0.9;
export const TTS_PITCH = 1.0;

/** Generous budgets so the LLM can design deep lessons & detailed 2D/3D visuals. */
export const UNDERSTAND_TIMEOUT_MS = 15000;
export const LESSON_TIMEOUT_MS = 55000;
export const ASK_TIMEOUT_MS = 30000;
export const JUDGE_TIMEOUT_MS = 15000;

/** Chrome bug: long utterances stop at ~15 s. We split sentences and speak them one by one. */
export const TTS_MAX_CHUNK_CHARS = 200;

/** After this long with no TTS end event, we cancel and continue (characters × 70ms + 4s buffer). */
export const TTS_WATCHDOG_EXTRA_MS = 4000;
export const TTS_MS_PER_CHAR = 70;

/** Minimum duration for captions-only mode (no voice). */
export const CAPTIONS_MIN_MS = 2500;
export const CAPTIONS_MS_PER_CHAR = 60;

/** If TTS has not started within this long after speak(), treat it as autoplay-blocked. */
export const TTS_AUTOPLAY_DETECT_MS = 400;

/** Command window: how long to wait for a command before auto-advancing. */
export const COMMAND_WINDOW_OPEN_MS = 2500;

/** Score at or above this means the child's answer is correct enough. */
export const ANSWER_MATCH_THRESHOLD = 0.8;

/** Only 2 built-in showcase topics remain; every other topic is generated dynamically by AI. */
export const LIBRARY_TOPIC_IDS = [
  "solar-system",
  "fractions",
] as const;

export type LibraryTopicId = (typeof LIBRARY_TOPIC_IDS)[number];
