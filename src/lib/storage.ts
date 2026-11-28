// BolKeSeekho — localStorage helpers
// Always wrapped in try/catch; never crashes on private browsing or quota errors.

const LANG_KEY = "bks.lang";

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

