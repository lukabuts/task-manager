import en, { type Dictionary } from "./dictionaries/en";
import ka from "./dictionaries/ka";
import type { Locale } from "@/types";

const dictionaries: Record<Locale, Dictionary> = { en, ka };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] || en;
}

export type { Dictionary };
