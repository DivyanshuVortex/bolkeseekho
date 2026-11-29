// lessons/library/fractions.ts — Showcase 2: Fractions using generic 2D & 3D engines

import type { Diagram2DElement, Diagram2DSpec, Lesson, Scene3DSpec } from "@/lib/types";

function makePieDiagram(opts: {
  title: string;
  subtitle: string;
  slices: number;
  litCount: number;
  label?: string;
}): Diagram2DSpec {
  const cx = 460;
  const cy = 285;
  const r = 148;
  const elements: Diagram2DElement[] = [];

  if (opts.slices === 1) {
    elements.push({
      kind: "circle",
      cx,
      cy,
      r,
      fill: "#f59e0b",
      fillTo: "#b45309",
      stroke: "#fef3c7",
      strokeWidth: 4,
      animate: "pop",
      label: "1 Whole",
    });
  } else {
    const step = 360 / opts.slices;
    for (let i = 0; i < opts.slices; i++) {
      const isLit = i < opts.litCount;
      elements.push({
        kind: "wedge",
        cx,
        cy,
        r,
        startDeg: i * step,
        endDeg: (i + 1) * step,
        fill: isLit ? "#f59e0b" : "#1e293b",
        stroke: isLit ? "#fef3c7" : "#475569",
        strokeWidth: 3,
        animate: isLit ? "pulse" : undefined,
        label: isLit && i === 0 ? opts.label : undefined,
      });
    }
  }

  if (opts.label) {
    elements.push({
      kind: "callout",
      x: 745,
      y: 230,
      text: `Fraction = ${opts.label}`,
      color: "#fef3c7",
      targetX: cx + 70,
      targetY: cy - 60,
      animate: "pop",
    });
  }

  return {
    type: "diagram2d",
    theme: "warm",
    title: opts.title,
    subtitle: opts.subtitle,
    elements,
  };
}

function makePieScene3D(slices: number, litCount: number, title: string): Scene3DSpec {
  const objects: Scene3DSpec["objects"] = [];
  for (let i = 0; i < slices; i++) {
    const a = (i / slices) * Math.PI * 2;
    const dist = slices === 1 ? 0 : 1.05;
    const isLit = i < litCount;
    objects.push({
      id: `slice-${i}`,
      shape: "cylinder",
      position: [Math.cos(a) * dist, isLit ? 0.35 : 0, Math.sin(a) * dist],
      radius: slices === 1 ? 1.45 : 0.48,
      scale: [1, 0.25, 1],
      color: isLit ? "#f59e0b" : "#334155",
      bob: isLit,
      label: isLit && i === 0 ? `${litCount}/${slices}` : undefined,
    });
  }
  return {
    type: "scene3d",
    theme: "studio",
    title,
    objects,
  };
}

export const fractionsLesson: Lesson = {
  id: "fractions-v1",
  topicId: "fractions",
  source: "library",
  title: {
    hi: "भिन्न (Fractions)",
    roman: "Fractions (Bhinn)",
    en: "Fractions",
  },
  steps: [
    {
      id: "fractions-step-1",
      visual: {
        type: "bundle",
        diagram2d: makePieDiagram({
          title: "1 Whole Pizza",
          subtitle: "Uncut whole = 1",
          slices: 1,
          litCount: 0,
        }),
        scene3d: makePieScene3D(1, 0, "1 Whole"),
      },
      say: {
        hi: "यह एक पूरा पिज़्ज़ा है। इसे हम 1 whole कहते हैं।",
        roman: "Yeh ek poora pizza hai. Isse hum 1 whole kehte hain.",
        en: "This is one whole pizza. We call it 1 whole.",
      },
    },
    {
      id: "fractions-step-2",
      visual: {
        type: "bundle",
        diagram2d: makePieDiagram({
          title: "4 Equal Slices",
          subtitle: "Every part has the exact same size",
          slices: 4,
          litCount: 0,
        }),
        scene3d: makePieScene3D(4, 0, "4 Equal Slices"),
      },
      say: {
        hi: "अब पिज़्ज़ा को 4 बराबर टुकड़ों में काटो। हर टुकड़ा बराबर है।",
        roman: "Ab pizza ko 4 barabar tukdon mein kaato. Har tukda barabar hai.",
        en: "Now cut the pizza into 4 equal slices. Every slice is the same size.",
      },
    },
    {
      id: "fractions-step-3",
      visual: {
        type: "bundle",
        diagram2d: makePieDiagram({
          title: "1 Out of 4 = 1/4",
          subtitle: "One-fourth (Ek Chauthai)",
          slices: 4,
          litCount: 1,
          label: "1/4",
        }),
        scene3d: makePieScene3D(4, 1, "1/4 Highlighted"),
      },
      say: {
        hi: "तुमने 1 टुकड़ा लिया। इसे हम 1/4 लिखते हैं, यानी एक-चौथाई। इसे fraction कहते हैं।",
        roman: "Tumne 1 tukda liya. Ise hum 1/4 likhte hain, yaani ek-chauthai. Ise fraction kehte hain.",
        en: "You took 1 slice. We write it as 1/4, one-fourth. This is called a fraction.",
      },
    },
    {
      id: "fractions-step-4",
      visual: {
        type: "bundle",
        diagram2d: {
          type: "diagram2d",
          theme: "warm",
          title: "Numerator vs Denominator",
          subtitle: "Top = parts taken | Bottom = total equal parts",
          elements: [
            { kind: "rect", x: 150, y: 150, w: 220, h: 100, rx: 16, fill: "#f59e0b", stroke: "#fef3c7", strokeWidth: 3, animate: "pulse", label: "1  (Numerator)" },
            { kind: "rect", x: 140, y: 272, w: 240, h: 8, rx: 4, fill: "#f8fafc" },
            { kind: "rect", x: 150, y: 302, w: 220, h: 100, rx: 16, fill: "#1e293b", stroke: "#64748b", strokeWidth: 3, label: "4  (Denominator)" },
            { kind: "callout", x: 640, y: 200, text: "Parts Taken", color: "#fde047", targetX: 375, targetY: 200 },
            { kind: "callout", x: 640, y: 352, text: "Total Equal Slices", color: "#93c5fd", targetX: 375, targetY: 352 },
          ],
        },
        scene3d: makePieScene3D(4, 1, "Numerator 1 / Denominator 4"),
      },
      say: {
        hi: "नीचे की संख्या, यानी denominator, बताती है कि कुल कितने बराबर टुकड़े हैं। ऊपर की संख्या, यानी numerator, बताती है कि तुमने कितने लिए।",
        roman: "Neeche ki sankhya, yaani denominator, batati hai ki kul kitne barabar tukde hain. Upar ki sankhya, yaani numerator, batati hai ki tumne kitne liye.",
        en: "The bottom number, the denominator, tells how many equal slices there are. The top number, the numerator, tells how many you took.",
      },
    },
    {
      id: "fractions-step-5",
      visual: {
        type: "bundle",
        diagram2d: makePieDiagram({
          title: "3 Out of 4 = 3/4",
          subtitle: "Three slices taken out of four",
          slices: 4,
          litCount: 3,
          label: "3/4",
        }),
        scene3d: makePieScene3D(4, 3, "3/4 Highlighted"),
      },
      say: {
        hi: "अगर तुम 3 टुकड़े खा लो, तो 3/4 हुआ। यानी 4 बराबर हिस्सों में से 3 हिस्से।",
        roman: "Agar tum 3 tukde kha lo, toh 3/4 hua. Yaani 4 barabar hisson mein se 3 hisse.",
        en: "If you eat 3 slices, that is 3/4. That means 3 parts out of 4 equal parts.",
      },
    },
  ],
  question: {
    ask: {
      hi: "अगर पिज़्ज़ा 8 slice की है और तुमने 2 खाईं, तो कितना हिस्सा खाया?",
      roman: "Agar pizza 8 slice ki hai aur tumne 2 khayi, toh kitna hissa khaya?",
      en: "If a pizza has 8 slices and you ate 2, what fraction did you eat?",
    },
    hint: {
      hi: "सोचो, कुल कितने टुकड़े हैं और तुमने कितने खाए? कुल संख्या नीचे लिखते हैं।",
      roman: "Socho, kul kitne tukde hain aur tumne kitne khaye? Kul sankhya neeche likhte hain.",
      en: "Think: how many slices in total, and how many did you eat? The total goes at the bottom.",
    },
    expected: {
      kind: "fraction",
      num: 2,
      den: 8,
      acceptEquivalent: true,
    },
    wrong: [
      { match: { kind: "number", value: 10 }, misconception: "added-the-numbers" },
      { match: { kind: "number", value: 6 }, misconception: "subtracted-leftover-count" },
      { match: { kind: "number", value: 4 }, misconception: "divided-instead-of-fraction" },
      {
        match: { kind: "fraction", num: 8, den: 2, acceptEquivalent: false },
        misconception: "inverted-fraction",
      },
      { match: { kind: "number", value: 2 }, misconception: "gave-count-not-fraction" },
    ],
    harder: {
      ask: {
        hi: "अगर पिज़्ज़ा 12 slice की है और तुमने 3 खाईं, तो कितना हिस्सा खाया?",
        roman: "Agar pizza 12 slice ki hai aur tumne 3 khayi, toh kitna hissa khaya?",
        en: "If a pizza has 12 slices and you ate 3, what fraction did you eat?",
      },
      hint: {
        hi: "सोचो, कुल 12 टुकड़े हैं और तुमने 3 खाए। कुल संख्या नीचे आती है।",
        roman: "Socho, kul 12 tukde hain aur tumne 3 khaye. Kul sankhya neeche aati hai.",
        en: "Think: there are 12 slices in total and you ate 3. The total goes at the bottom.",
      },
      expected: {
        kind: "fraction",
        num: 3,
        den: 12,
        acceptEquivalent: true,
      },
      wrong: [
        { match: { kind: "number", value: 15 }, misconception: "added-the-numbers" },
        { match: { kind: "number", value: 9 }, misconception: "subtracted-leftover-count" },
        { match: { kind: "number", value: 4 }, misconception: "divided-instead-of-fraction" },
        {
          match: { kind: "fraction", num: 12, den: 3, acceptEquivalent: false },
          misconception: "inverted-fraction",
        },
        { match: { kind: "number", value: 3 }, misconception: "gave-count-not-fraction" },
      ],
    },
  },
  reteach: [
    {
      visual: {
        type: "bundle",
        diagram2d: {
          type: "diagram2d",
          theme: "warm",
          title: "Chocolate Bar: 2 Out of 8 = 2/8",
          elements: Array.from({ length: 8 }, (_, i) => ({
            kind: "rect" as const,
            x: 110 + i * 94,
            y: 210,
            w: 84,
            h: 110,
            rx: 10,
            fill: i < 2 ? "#f59e0b" : "#3b2314",
            stroke: i < 2 ? "#fef3c7" : "#78350f",
            strokeWidth: 3,
            animate: i < 2 ? ("pulse" as const) : undefined,
            label: i === 0 ? "1" : i === 1 ? "2" : undefined,
          })),
        },
        scene3d: {
          type: "scene3d",
          theme: "studio",
          title: "Chocolate Bar (2/8)",
          objects: Array.from({ length: 8 }, (_, i) => ({
            id: `choc-${i}`,
            shape: "box" as const,
            position: [-2.8 + i * 0.8, i < 2 ? 0.35 : 0, 0] as [number, number, number],
            scale: [0.68, 0.35, 0.9] as [number, number, number],
            color: i < 2 ? "#f59e0b" : "#5c3317",
            bob: i < 2,
            label: i === 0 ? "2/8" : undefined,
          })),
        },
      },
      say: [
        {
          hi: "चलो चॉकलेट से देखते हैं। इस चॉकलेट में 8 टुकड़े हैं। तुमने 2 खाए।",
          roman: "Chalo chocolate se dekhte hain. Is chocolate mein 8 tukde hain. Tumne 2 khaye.",
          en: "Let us use a chocolate bar. It has 8 pieces. You ate 2.",
        },
        {
          hi: "पूरी चॉकलेट के 8 हिस्सों में से 2 हिस्से, यानी 2/8।",
          roman: "Poori chocolate ke 8 hisson mein se 2 hisse, yaani 2/8.",
          en: "That is 2 parts out of 8 equal parts, so 2/8.",
        },
      ],
      reask: {
        hi: "अब बताओ, 8 टुकड़ों में से 2 खाए, तो कितना हिस्सा?",
        roman: "Ab batao, 8 tukdon mein se 2 khaye, toh kitna hissa?",
        en: "Now tell me: 2 out of 8 pieces, what fraction?",
      },
    },
    {
      visual: {
        type: "bundle",
        diagram2d: {
          type: "diagram2d",
          theme: "blueprint",
          title: "Number Line: 2 Jumps out of 8 = 2/8",
          elements: [
            { kind: "arrow", x1: 120, y1: 300, x2: 840, y2: 300, color: "#94a3b8", strokeWidth: 4 },
            ...Array.from({ length: 9 }, (_, i) => ({
              kind: "circle" as const,
              cx: 120 + i * 85,
              cy: 300,
              r: i === 2 ? 12 : 7,
              fill: i <= 2 ? "#fbbf24" : "#475569",
              label: i === 0 ? "0" : i === 2 ? "2/8" : i === 8 ? "1 (8/8)" : undefined,
            })),
            {
              kind: "arrow",
              x1: 120,
              y1: 285,
              x2: 290,
              y2: 285,
              cx: 205,
              cy: 175,
              color: "#38bdf8",
              strokeWidth: 4,
              animate: "flow",
              label: "2 Jumps",
            },
          ],
        },
        scene3d: {
          type: "scene3d",
          theme: "studio",
          title: "Number Line Hop to 2/8",
          objects: Array.from({ length: 9 }, (_, i) => ({
            id: `nl-${i}`,
            shape: "sphere" as const,
            position: [-3.2 + i * 0.8, i === 2 ? 0.5 : 0, 0] as [number, number, number],
            radius: i === 2 ? 0.3 : 0.16,
            color: i <= 2 ? "#fbbf24" : "#475569",
            bob: i === 2,
            label: i === 0 ? "0" : i === 2 ? "2/8" : i === 8 ? "1" : undefined,
          })),
        },
      },
      say: [
        {
          hi: "यह number line है, 0 से 1 तक। इसमें 8 छोटी छलाँगें हैं।",
          roman: "Yeh number line hai, 0 se 1 tak. Ismein 8 chhoti chhalangein hain.",
          en: "This is a number line from 0 to 1 with 8 small jumps.",
        },
        {
          hi: "2 छलाँग चले, तो हम 2/8 पर पहुँचे।",
          roman: "2 chhalang chale, toh hum 2/8 par pahunche.",
          en: "We made 2 jumps, so we reached 2/8.",
        },
      ],
      reask: {
        hi: "एक बार और: 8 में से 2, तो fraction क्या हुआ?",
        roman: "Ek baar aur: 8 mein se 2, toh fraction kya hua?",
        en: "One more time: 2 out of 8, what is the fraction?",
      },
    },
  ],
};
