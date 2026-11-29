// lessons/library/solarSystem.ts — Showcase 1: Solar System using generic 2D & 3D engines

import type { Diagram2DSpec, Lesson, Scene3DSpec } from "@/lib/types";

function makeSolar2D(opts: {
  title: string;
  subtitle: string;
  highlight?: "sun" | "mercury" | "earth" | "all";
  showOrder?: boolean;
}): Diagram2DSpec {
  const cx = 480;
  const cy = 285;
  const planets = [
    { name: "Mercury", rx: 86, ry: 44, ang: -35, r: 9, col: "#cbd5e1" },
    { name: "Venus", rx: 124, ry: 64, ang: 28, r: 12, col: "#fde68a" },
    { name: "Earth", rx: 168, ry: 86, ang: 150, r: 14, col: "#38bdf8" },
    { name: "Mars", rx: 212, ry: 108, ang: 215, r: 11, col: "#f87171" },
    { name: "Jupiter", rx: 274, ry: 138, ang: -15, r: 22, col: "#fb923c" },
    { name: "Saturn", rx: 332, ry: 166, ang: 195, r: 18, col: "#fcd34d" },
    { name: "Uranus", rx: 382, ry: 190, ang: 115, r: 14, col: "#67e8f9" },
    { name: "Neptune", rx: 426, ry: 210, ang: -120, r: 14, col: "#60a5fa" },
  ];

  const elements: Diagram2DSpec["elements"] = [];

  for (const p of planets) {
    const isFocus =
      opts.highlight === "all" ||
      (opts.highlight === "mercury" && p.name === "Mercury") ||
      (opts.highlight === "earth" && p.name === "Earth");
    elements.push({
      kind: "ellipse",
      cx,
      cy,
      rx: p.rx,
      ry: p.ry,
      fill: "none",
      stroke: isFocus ? "#94a3b8" : "#334155",
      strokeWidth: isFocus ? 1.8 : 1.1,
      dashed: p.name !== "Earth",
      opacity: isFocus ? 0.9 : 0.45,
    });
  }

  elements.push({
    kind: "circle",
    cx,
    cy,
    r: 36,
    fill: "#fef08a",
    fillTo: "#ea580c",
    glow: true,
    animate: "pulse",
    label: "Sun",
  });

  for (const p of planets) {
    const rad = (p.ang * Math.PI) / 180;
    const px = cx + p.rx * Math.cos(rad);
    const py = cy + p.ry * Math.sin(rad);
    const isFocus =
      opts.highlight === "all" ||
      (opts.highlight === "mercury" && p.name === "Mercury") ||
      (opts.highlight === "earth" && p.name === "Earth");

    if (p.name === "Saturn") {
      elements.push({
        kind: "ellipse",
        cx: px,
        cy: py,
        rx: 32,
        ry: 9,
        rotate: -18,
        fill: "none",
        stroke: "#fef3c7",
        strokeWidth: 3.5,
        opacity: isFocus ? 0.9 : 0.4,
      });
    }

    elements.push({
      kind: "circle",
      cx: px,
      cy: py,
      r: p.r,
      fill: p.col,
      stroke: isFocus && opts.highlight !== "all" ? "#ffffff" : undefined,
      strokeWidth: isFocus ? 2.5 : 0,
      opacity: isFocus ? 1 : 0.35,
      animate: isFocus && opts.highlight !== "all" ? "pulse" : undefined,
      label: opts.highlight === "all" || isFocus ? p.name : undefined,
    });
  }

  if (opts.highlight === "mercury") {
    elements.push({
      kind: "callout",
      x: 735,
      y: 115,
      text: "1st: Mercury (Closest)",
      color: "#fef3c7",
      targetX: cx + 86 * Math.cos((-35 * Math.PI) / 180),
      targetY: cy + 44 * Math.sin((-35 * Math.PI) / 180),
      animate: "pop",
    });
  } else if (opts.highlight === "earth") {
    elements.push({
      kind: "callout",
      x: 190,
      y: 440,
      text: "3rd: Earth (Air + Water + Life)",
      color: "#7dd3fc",
      targetX: cx + 168 * Math.cos((150 * Math.PI) / 180),
      targetY: cy + 86 * Math.sin((150 * Math.PI) / 180),
      animate: "pop",
    });
  }

  if (opts.showOrder) {
    elements.push({
      kind: "arrow",
      x1: cx + 44,
      y1: cy,
      x2: cx + 165,
      y2: cy - 82,
      cx: cx + 120,
      cy: cy - 110,
      color: "#fbbf24",
      strokeWidth: 3,
      dashed: true,
      animate: "flow",
      label: "1 Year Orbit",
    });
  }

  return {
    type: "diagram2d",
    theme: "space",
    title: opts.title,
    subtitle: opts.subtitle,
    elements,
  };
}

function makeSolar3D(title: string): Scene3DSpec {
  return {
    type: "scene3d",
    theme: "space",
    title,
    objects: [
      { id: "sun", shape: "sphere", position: [0, 0, 0], radius: 0.72, color: "#fbbf24", texture: "sun", label: "Sun", spin: 0.35 },
      { id: "mercury", shape: "sphere", position: [1.15, 0, 0], radius: 0.16, color: "#cbd5e1", orbitRadius: 1.15, orbitSpeed: 1.35, label: "Mercury" },
      { id: "venus", shape: "sphere", position: [1.58, 0, 0], radius: 0.22, color: "#fde68a", texture: "banded", orbitRadius: 1.58, orbitSpeed: 1.0 },
      { id: "earth", shape: "sphere", position: [2.08, 0, 0], radius: 0.27, color: "#38bdf8", texture: "earth", orbitRadius: 2.08, orbitSpeed: 0.78, label: "Earth", spin: 0.8 },
      { id: "mars", shape: "sphere", position: [2.56, 0, 0], radius: 0.2, color: "#f87171", orbitRadius: 2.56, orbitSpeed: 0.6 },
      { id: "jupiter", shape: "sphere", position: [3.28, 0, 0], radius: 0.46, color: "#fb923c", texture: "banded", orbitRadius: 3.28, orbitSpeed: 0.4, label: "Jupiter" },
      { id: "saturn", shape: "sphere", position: [4.1, 0, 0], radius: 0.38, color: "#fcd34d", texture: "banded", ringColor: "#fef3c7", orbitRadius: 4.1, orbitSpeed: 0.28, label: "Saturn" },
      { id: "uranus", shape: "sphere", position: [4.75, 0, 0], radius: 0.26, color: "#67e8f9", orbitRadius: 4.75, orbitSpeed: 0.2 },
      { id: "neptune", shape: "sphere", position: [5.35, 0, 0], radius: 0.26, color: "#3b82f6", orbitRadius: 5.35, orbitSpeed: 0.15, label: "Neptune" },
    ],
  };
}

export const solarSystemLesson: Lesson = {
  id: "solar-system-v1",
  topicId: "solar-system",
  source: "library",
  title: {
    hi: "सौरमंडल (Solar System)",
    roman: "Solar System (Saur Mandal)",
    en: "Solar System",
  },
  steps: [
    {
      id: "solar-step-1",
      visual: {
        type: "bundle",
        diagram2d: makeSolar2D({
          title: "The Sun at the Center",
          subtitle: "Star of hot glowing gas",
          highlight: "sun",
        }),
        scene3d: {
          type: "scene3d",
          theme: "space",
          title: "Sun: Center of the Solar System",
          objects: [
            { id: "sun", shape: "sphere", position: [0, 0, 0], radius: 1.35, color: "#fbbf24", texture: "sun", label: "Sun (Star)", bob: true },
          ],
          particles: [
            { kind: "spark", origin: [0, 0, 0], spread: 2.0, color: "#fde047", count: 14 },
          ],
        },
      },
      say: {
        hi: "हमारे solar system के बीच में सूरज है। यह आग का एक बहुत बड़ा गोला है।",
        roman: "Hamare solar system ke beech mein Suraj hai. Yeh aag ka ek bahut bada gola hai.",
        en: "At the centre of our solar system is the Sun. It is a giant ball of hot glowing gas.",
      },
    },
    {
      id: "solar-step-2",
      visual: {
        type: "bundle",
        diagram2d: makeSolar2D({
          title: "8 Planets Orbit the Sun",
          subtitle: "Every planet moves on its own elliptical path",
          highlight: "all",
        }),
        scene3d: makeSolar3D("8 Orbiting Planets"),
      },
      say: {
        hi: "सूरज के चारों तरफ 8 ग्रह यानी planets घूमते हैं। हर ग्रह अपने रास्ते पर चलता है।",
        roman: "Suraj ke charon taraf 8 grah yaani planets ghoomte hain. Har grah apne raaste par chalta hai.",
        en: "Eight planets go around the Sun. Each planet follows its own path.",
      },
    },
    {
      id: "solar-step-3",
      visual: {
        type: "bundle",
        diagram2d: makeSolar2D({
          title: "Closest vs Farthest",
          subtitle: "Mercury is #1, Neptune is #8",
          highlight: "mercury",
        }),
        scene3d: {
          type: "scene3d",
          theme: "space",
          title: "Mercury Nearest, Neptune Farthest",
          objects: [
            { id: "sun", shape: "sphere", position: [-2.6, 0, 0], radius: 0.9, color: "#fbbf24", texture: "sun", label: "Sun" },
            { id: "mercury", shape: "sphere", position: [-1.1, 0, 0], radius: 0.24, color: "#cbd5e1", label: "1. Mercury", bob: true },
            { id: "earth", shape: "sphere", position: [0.3, 0, 0], radius: 0.36, color: "#38bdf8", texture: "earth", label: "3. Earth" },
            { id: "neptune", shape: "sphere", position: [2.6, 0, 0], radius: 0.35, color: "#3b82f6", label: "8. Neptune" },
          ],
          arrows: [
            { from: [-2.0, -1.1, 0], to: [-1.1, -0.45, 0], color: "#fde047", label: "Nearest" },
            { from: [-1.7, -1.2, 0], to: [2.5, -0.5, 0], color: "#60a5fa", label: "Farthest" },
          ],
        },
      },
      say: {
        hi: "सूरज के सबसे पास वाला ग्रह Mercury यानी बुध है। सबसे दूर Neptune है।",
        roman: "Suraj ke sabse paas wala grah Mercury yaani Budh hai. Sabse door Neptune hai.",
        en: "Mercury is the planet nearest to the Sun. Neptune is the farthest.",
      },
    },
    {
      id: "solar-step-4",
      visual: {
        type: "bundle",
        diagram2d: makeSolar2D({
          title: "Planet Earth — 3rd from Sun",
          subtitle: "Right temperature for air, water & life",
          highlight: "earth",
        }),
        scene3d: {
          type: "scene3d",
          theme: "space",
          title: "Earth: Our Living Planet",
          objects: [
            { id: "earth", shape: "sphere", position: [0, 0, 0], radius: 1.25, color: "#38bdf8", texture: "earth", spin: 0.55, label: "Earth (3rd Planet)" },
            { id: "moon", shape: "sphere", position: [2.2, 0.25, 0], radius: 0.26, color: "#cbd5e1", orbitRadius: 2.2, orbitSpeed: 0.85, label: "Moon" },
          ],
        },
      },
      say: {
        hi: "हमारी पृथ्वी यानी Earth तीसरे नंबर पर आती है। यहीं हवा, पानी और जीवन है।",
        roman: "Hamari Prithvi yaani Earth teesre number par aati hai. Yahin hawa, paani aur jeevan hai.",
        en: "Our Earth is the third planet from the Sun. It has air, water, and life.",
      },
    },
    {
      id: "solar-step-5",
      visual: {
        type: "bundle",
        diagram2d: makeSolar2D({
          title: "Orbit = 1 Year, Spin = Day & Night",
          subtitle: "Earth completes 1 full orbit in 365 days",
          highlight: "earth",
          showOrder: true,
        }),
        scene3d: makeSolar3D("1 Year Orbit + Axis Spin"),
      },
      say: {
        hi: "पृथ्वी का सूरज के चारों ओर एक चक्कर 1 साल होता है। अपने अक्ष पर घूमने से दिन और रात बनते हैं।",
        roman: "Prithvi ka Suraj ke charon or ek chakkar 1 saal hota hai. Apne aksh par ghoomne se din aur raat bante hain.",
        en: "One trip around the Sun takes 1 year. Spinning on its axis gives us day and night.",
      },
    },
  ],
  question: {
    ask: {
      hi: "सूरज के सबसे पास कौन-सा planet है?",
      roman: "Suraj ke sabse paas kaun-sa planet hai?",
      en: "Which planet is nearest to the Sun?",
    },
    hint: {
      hi: "यह छोटा ग्रह है और हिंदी में इसे बुध कहते हैं। नाम M से शुरू होता है।",
      roman: "Yeh chhota grah hai aur Hindi mein ise Budh kehte hain. Naam M se shuru hota hai.",
      en: "It is a small planet starting with the letter M.",
    },
    expected: {
      kind: "keywords",
      anyOf: ["mercury", "budh", "बुध", "मरकरी"],
    },
    wrong: [
      {
        match: { kind: "keywords", anyOf: ["earth", "prithvi", "पृथ्वी", "dharti"] },
        misconception: "guessed-earth",
      },
      {
        match: { kind: "keywords", anyOf: ["venus", "shukra", "शुक्र", "वीनस"] },
        misconception: "guessed-venus",
      },
    ],
    harder: {
      ask: {
        hi: "सूरज से तीसरे नंबर पर कौन-सा ग्रह है, जहाँ हम रहते हैं?",
        roman: "Suraj se teesre number par kaun-sa grah hai, jahan hum rehte hain?",
        en: "Which planet is third from the Sun, where we live?",
      },
      hint: {
        hi: "यह हमारा अपना ग्रह है, जिसे हम पृथ्वी भी कहते हैं।",
        roman: "Yeh hamara apna grah hai, jise hum Prithvi bhi kehte hain.",
        en: "It is our home planet, starting with E.",
      },
      expected: {
        kind: "keywords",
        anyOf: ["earth", "prithvi", "पृथ्वी", "dharti", "अर्थ"],
      },
      wrong: [
        {
          match: { kind: "keywords", anyOf: ["mars", "mangal", "मंगल"] },
          misconception: "guessed-mars",
        },
      ],
    },
  },
  reteach: [
    {
      visual: {
        type: "bundle",
        diagram2d: {
          type: "diagram2d",
          theme: "space",
          title: "Light Ray Hits Planet #1 First",
          elements: [
            { kind: "circle", cx: 180, cy: 270, r: 68, fill: "#fef08a", fillTo: "#ea580c", glow: true, label: "Sun" },
            { kind: "arrow", x1: 256, y1: 270, x2: 430, y2: 270, color: "#fde047", strokeWidth: 5, dashed: true, animate: "flow", label: "First Ray" },
            { kind: "circle", cx: 470, cy: 270, r: 28, fill: "#cbd5e1", stroke: "#fef08a", strokeWidth: 3, animate: "pulse", label: "1. Mercury" },
            { kind: "circle", cx: 630, cy: 270, r: 34, fill: "#fde68a", opacity: 0.45, label: "2. Venus" },
            { kind: "circle", cx: 790, cy: 270, r: 38, fill: "#38bdf8", opacity: 0.45, label: "3. Earth" },
          ],
        },
        scene3d: {
          type: "scene3d",
          theme: "space",
          title: "Sunlight Reaches Mercury First",
          objects: [
            { id: "sun", shape: "sphere", position: [-2.5, 0, 0], radius: 0.9, color: "#fbbf24", texture: "sun", label: "Sun" },
            { id: "m", shape: "sphere", position: [-0.4, 0, 0], radius: 0.28, color: "#cbd5e1", label: "1. Mercury", bob: true },
            { id: "e", shape: "sphere", position: [1.9, 0, 0], radius: 0.42, color: "#38bdf8", texture: "earth", label: "3. Earth" },
          ],
          arrows: [{ from: [-1.5, 0, 0], to: [-0.7, 0, 0], color: "#fde047", label: "Closest" }],
        },
      },
      say: [
        {
          hi: "सोचो सूरज से रोशनी सीधी निकलती है। सबसे पहले यह जिस ग्रह पर पहुँचती है, वह बहुत छोटा और पास है।",
          roman: "Socho Suraj se roshni seedhi nikalti hai. Sabse pehle yeh jis grah par pahunchti hai, woh bahut chhota aur paas hai.",
          en: "Imagine light travelling straight from the Sun. The very first planet it hits is small and close.",
        },
        {
          hi: "उस पहले ग्रह का नाम Mercury यानी बुध है।",
          roman: "Us pehle grah ka naam Mercury yaani Budh hai.",
          en: "That first planet is called Mercury.",
        },
      ],
      reask: {
        hi: "अब बताओ, सूरज के सबसे करीब कौन-सा ग्रह है?",
        roman: "Ab batao, Suraj ke sabse kareeb kaun-sa grah hai?",
        en: "Now tell me: which planet is closest to the Sun?",
      },
    },
    {
      visual: {
        type: "bundle",
        diagram2d: {
          type: "diagram2d",
          theme: "blueprint",
          title: "Order Trick: My Very Educated Mother...",
          elements: [
            { kind: "rect", x: 110, y: 210, w: 150, h: 90, rx: 14, fill: "#f59e0b", stroke: "#fef3c7", strokeWidth: 3, animate: "pulse", label: "1. My = Mercury" },
            { kind: "rect", x: 295, y: 210, w: 145, h: 90, rx: 14, fill: "#334155", label: "2. Very = Venus" },
            { kind: "rect", x: 475, y: 210, w: 145, h: 90, rx: 14, fill: "#334155", label: "3. Educated = Earth" },
            { kind: "rect", x: 655, y: 210, w: 175, h: 90, rx: 14, fill: "#334155", label: "4..8 Mars -> Neptune" },
            { kind: "arrow", x1: 185, y1: 145, x2: 185, y2: 202, color: "#fbbf24", strokeWidth: 4, label: "Start Here (#1)" },
          ],
        },
        scene3d: {
          type: "scene3d",
          theme: "studio",
          title: "Planet #1 = Mercury",
          objects: [
            { id: "b1", shape: "box", position: [-2.1, 0.2, 0], scale: [1.1, 1.1, 0.8], color: "#f59e0b", label: "#1 Mercury", bob: true },
            { id: "b2", shape: "box", position: [-0.5, 0, 0], scale: [0.9, 0.8, 0.8], color: "#475569", label: "#2 Venus" },
            { id: "b3", shape: "box", position: [1.0, 0, 0], scale: [0.9, 0.8, 0.8], color: "#0284c7", label: "#3 Earth" },
            { id: "b4", shape: "box", position: [2.5, 0, 0], scale: [0.9, 0.8, 0.8], color: "#334155", label: "#4..8" },
          ],
        },
      },
      say: [
        {
          hi: "आठ ग्रहों को लाइन से याद करने की ट्रिक है: My Very Educated Mother Just Served Us Noodles।",
          roman: "Aath grahon ko line se yaad karne ki trick hai: My Very Educated Mother Just Served Us Noodles.",
          en: "A fun memory line for the 8 planets is: My Very Educated Mother Just Served Us Noodles.",
        },
        {
          hi: "पहला शब्द 'My' का M बताता है कि नंबर 1 पर Mercury है।",
          roman: "Pehla shabd 'My' ka M batata hai ki number 1 par Mercury hai.",
          en: "The first word 'My' starts with M, which stands for Mercury at number 1.",
        },
      ],
      reask: {
        hi: "तो बताओ, नंबर 1 पर सूरज के सबसे पास कौन है?",
        roman: "Toh batao, number 1 par Suraj ke sabse paas kaun hai?",
        en: "So who is at number 1, nearest to the Sun?",
      },
    },
  ],
};
