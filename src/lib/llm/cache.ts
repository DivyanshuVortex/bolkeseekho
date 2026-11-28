// llm/cache.ts — bounded in-memory LRU cache (~200 entries) for generated lessons

import type { Lang, Lesson } from "@/lib/types";
import { normalize } from "@/lib/nlu/normalize";

export class LessonCache {
  private readonly maxEntries: number;
  private readonly map = new Map<string, Lesson>();

  constructor(maxEntries = 200) {
    this.maxEntries = maxEntries;
  }

  static makeKey(topicLabel: string, lang: Lang): string {
    return `${normalize(topicLabel)}::${lang}`;
  }

  get(topicLabel: string, lang: Lang): Lesson | undefined {
    const key = LessonCache.makeKey(topicLabel, lang);
    const val = this.map.get(key);
    if (!val) return undefined;
    // Refresh LRU order
    this.map.delete(key);
    this.map.set(key, val);
    return val;
  }

  set(topicLabel: string, lang: Lang, lesson: Lesson): void {
    const key = LessonCache.makeKey(topicLabel, lang);
    if (this.map.has(key)) {
      this.map.delete(key);
    } else if (this.map.size >= this.maxEntries) {
      const oldest = this.map.keys().next().value;
      if (oldest !== undefined) this.map.delete(oldest);
    }
    this.map.set(key, lesson);
  }

  get size(): number {
    return this.map.size;
  }

  clear(): void {
    this.map.clear();
  }
}

export const lessonCache = new LessonCache(200);

