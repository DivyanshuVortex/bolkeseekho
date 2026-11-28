// BolKeSeekho — Hinglish language pack (Roman script, same content as hi)
// Speech uses the hi (Devanagari) text since hi-IN voices pronounce it better.
import { hi } from "@/lib/i18n/packs/hi";
import type { Strings } from "@/lib/i18n/strings";

// Hinglish pack shares all Devanagari speech text with hi.
// The roman field drives on-screen display.
export const hinglish: Strings = hi;
