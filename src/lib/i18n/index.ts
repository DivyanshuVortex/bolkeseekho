// BolKeSeekho — i18n index: load the right pack for the active language
import type { Lang } from "@/lib/types";
import type { Strings } from "@/lib/i18n/strings";
import { hi } from "@/lib/i18n/packs/hi";
import { hinglish } from "@/lib/i18n/packs/hinglish";
import { en } from "@/lib/i18n/packs/en";

const packs: Record<Lang, Strings> = { hi, hinglish, en };

export function getPack(lang: Lang): Strings {
  return packs[lang];
}

export { fmt, rotate, showLine, sayLine } from "@/lib/i18n/strings";
export type { Strings } from "@/lib/i18n/strings";

