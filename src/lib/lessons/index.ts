// lessons/index.ts — library registry and topic metadata (all 5 lessons)

import type { Lesson, TopicMeta } from "@/lib/types";
import { fractionsLesson } from "@/lib/lessons/library/fractions";
import { lightLesson } from "@/lib/lessons/library/light";
import { solarSystemLesson } from "@/lib/lessons/library/solarSystem";
import { photosynthesisLesson } from "@/lib/lessons/library/photosynthesis";
import { waterCycleLesson } from "@/lib/lessons/library/waterCycle";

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
    id: "light",
    icon: "🔦",
    title: {
      hi: "प्रकाश (Light)",
      roman: "Light (Roshni)",
      en: "Light",
    },
    aliases: [
      "light",
      "roshni",
      "रोशनी",
      "prakash",
      "प्रकाश",
      "parchhai",
      "परछाई",
      "shadow",
      "reflection",
      "mirror",
      "darpan",
      "aaina",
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
      "grah",
      "ग्रह",
      "planets",
      "suraj chand tare",
      "prithvi",
      "earth",
    ],
  },
  {
    id: "photosynthesis",
    icon: "🌿",
    title: {
      hi: "प्रकाश संश्लेषण",
      roman: "Photosynthesis",
      en: "Photosynthesis",
    },
    aliases: [
      "photosynthesis",
      "fotosintesis",
      "prakash sanshleshan",
      "प्रकाश संश्लेषण",
      "paudhe khana kaise",
      "plants make food",
      "patte",
      "पत्ते",
    ],
  },
  {
    id: "water-cycle",
    icon: "🌧️",
    title: {
      hi: "जल चक्र (Water Cycle)",
      roman: "Water Cycle",
      en: "Water Cycle",
    },
    aliases: [
      "water cycle",
      "jal chakra",
      "जल चक्र",
      "pani ka chakkar",
      "baarish kaise hoti hai",
      "baarish",
      "बारिश",
      "evaporation",
      "baadal kaise bante",
    ],
  },
];

export const LIBRARY_LESSONS: Record<string, Lesson> = {
  fractions: fractionsLesson,
  light: lightLesson,
  "solar-system": solarSystemLesson,
  photosynthesis: photosynthesisLesson,
  "water-cycle": waterCycleLesson,
};

export function getTopicById(id: string): TopicMeta | undefined {
  return TOPICS.find((t) => t.id === id);
}

export function getLessonByTopicId(topicId: string): Lesson | undefined {
  return LIBRARY_LESSONS[topicId];
}
