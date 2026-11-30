// lessons/index.ts — showcase registry (only 2 showcase topics; all others are AI-generated)

import type { Lesson, TopicMeta } from "@/lib/types";
import { roboticsLesson } from "@/lib/lessons/library/robotics";
import { solarSystemLesson } from "@/lib/lessons/library/solarSystem";

export const TOPICS: TopicMeta[] = [
  {
    id: "robotics",
    icon: "🤖",
    title: {
      hi: "रोबोटिक्स (How Robots Work)",
      roman: "How Robots Work",
      en: "How Robots Work",
    },
    aliases: [
      "robot",
      "robots",
      "robotics",
      "रोबोट",
      "रोबोटिक्स",
      "how robots work",
      "robot kaise kaam karta hai",
      "sensors and actuators",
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
  robotics: roboticsLesson,
  "solar-system": solarSystemLesson,
};

export function getTopicById(id: string): TopicMeta | undefined {
  return TOPICS.find((t) => t.id === id);
}

export function getLessonByTopicId(topicId: string): Lesson | undefined {
  return LIBRARY_LESSONS[topicId];
}
