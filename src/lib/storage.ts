// BolKeSeekho — localStorage helpers
// Always wrapped in try/catch; never crashes on private browsing or quota errors.

const LANG_KEY = "bks.lang";
const PROGRESS_KEY = "bks.progress";

export interface Progress {
  topicsExplored: string[];
  quickCheckScores: Record<string, number>;
  lastVisitedAt: string;
}

const EMPTY_PROGRESS: Progress = {
  topicsExplored: [],
  quickCheckScores: {},
  lastVisitedAt: "",
};

export function loadLang(): string | null {
  try {
    return localStorage.getItem(LANG_KEY);
  } catch {
    return null;
  }
}

export function saveLang(lang: string): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // ignore quota errors
  }
}

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...EMPTY_PROGRESS, topicsExplored: [], quickCheckScores: {} };
    const parsed = JSON.parse(raw) as Partial<Progress>;
    return {
      topicsExplored: Array.isArray(parsed.topicsExplored)
        ? parsed.topicsExplored.filter((x): x is string => typeof x === "string").slice(0, 60)
        : [],
      quickCheckScores:
        parsed.quickCheckScores && typeof parsed.quickCheckScores === "object"
          ? parsed.quickCheckScores
          : {},
      lastVisitedAt: typeof parsed.lastVisitedAt === "string" ? parsed.lastVisitedAt : "",
    };
  } catch {
    return { ...EMPTY_PROGRESS, topicsExplored: [], quickCheckScores: {} };
  }
}

export function saveProgress(progress: Progress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // ignore quota errors
  }
}

export function recordTopicProgress(opts: {
  topicLabel: string;
  topicId?: string;
  quickCheckScore?: number;
}): Progress {
  const current = loadProgress();
  const label = opts.topicLabel.trim();
  const topicsExplored =
    label && !current.topicsExplored.includes(label)
      ? [...current.topicsExplored, label].slice(-60)
      : current.topicsExplored;
  const quickCheckScores = { ...current.quickCheckScores };
  if (opts.topicId && typeof opts.quickCheckScore === "number") {
    quickCheckScores[opts.topicId] = Math.max(
      quickCheckScores[opts.topicId] ?? 0,
      opts.quickCheckScore
    );
  }
  const updated: Progress = {
    topicsExplored,
    quickCheckScores,
    lastVisitedAt: new Date().toISOString(),
  };
  saveProgress(updated);
  return updated;
}
