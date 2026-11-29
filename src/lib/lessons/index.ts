// lessons/index.ts — showcase registry (only 2 showcase topics; all others are AI-generated)

import type { Lesson, TopicMeta } from "@/lib/types";
import { fractionsLesson } from "@/lib/lessons/library/fractions";
import { solarSystemLesson } from "@/lib/lessons/library/solarSystem";

export const TOPICS: TopicMeta[] = [
  {
    id: "fractions",
    icon: "🍕",
    title: {
      hi: "भिन्न (Fractions)",
      roman: "Fractions",
      en: "Fractions",
    },
    aliases: [
      "fraction",
      "fractions",
      "frakshan",
      "farakshan",
      "frekshan",
      "bhinn",
      "भिन्न",
      "hissa",
      "tukde",
      "numerator",
      "denominator",
      "ansh",
      "ek chauthai",
      "pizza ke tukde",
    ],
  },
  {
    id: "solar-system",
    icon: "🪐",
    title: {
      hi: "सौरमंडल (Solar System)",
      roman: "Solar System",
      en: "Solar System",
    },
    aliases: [
      "solar system",
      "saur mandal",
      "सौरमंडल",
      "सोलर सिस्टम",
      "suraj chand tare",
    ],
  },
];

export const LIBRARY_LESSONS: Record<string, Lesson> = {
  fractions: fractionsLesson,
  "solar-system": solarSystemLesson,
};

export function getTopicById(id: string): TopicMeta | undefined {
  return TOPICS.find((t) => t.id === id);
}

export function getLessonByTopicId(topicId: string): Lesson | undefined {
  return LIBRARY_LESSONS[topicId];
}
