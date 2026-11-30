// lessons/library/robotics.ts — Showcase 2: How Robots Work (Local high-res GLB Robot + detailed 2D SVG with step zoom)

import type { Diagram2DSpec, Lesson, Scene3DSpec } from "@/lib/types";

const FULL_ROBOTICS_2D: Diagram2DSpec = {
  type: "diagram2d",
  theme: "blueprint",
  title: "How Robots Work — Sense, Think, Act",
  subtitle: "Sensors gather data · CPU Brain decides · Motors & Actuators move",
  svg:
    "<defs>" +
    "<linearGradient id='rbMetal' x1='0%' y1='0%' x2='100%' y2='100%'><stop offset='0%' stop-color='#60a5fa'/><stop offset='100%' stop-color='#1d4ed8'/></linearGradient>" +
    "<linearGradient id='rbCpu' x1='0%' y1='0%' x2='100%' y2='100%'><stop offset='0%' stop-color='#fde047'/><stop offset='100%' stop-color='#b45309'/></linearGradient>" +
    "<linearGradient id='rbBat' x1='0' y1='0' x2='1' y2='0'><stop offset='0%' stop-color='#22c55e'/><stop offset='100%' stop-color='#065f46'/></linearGradient>" +
    "<marker id='rbArr' markerWidth='9' markerHeight='9' refX='7' refY='4.5' orient='auto'><path d='M1 1 L8 4.5 L1 8 Z' fill='#38bdf8'/></marker>" +
    "<marker id='rbYArr' markerWidth='9' markerHeight='9' refX='7' refY='4.5' orient='auto'><path d='M1 1 L8 4.5 L1 8 Z' fill='#fde047'/></marker>" +
    "<filter id='rbGlow' x='-30%' y='-30%' width='160%' height='160%'><feGaussianBlur stdDeviation='5' result='b'/><feMerge><feMergeNode in='b'/><feMergeNode in='SourceGraphic'/></feMerge></filter>" +
    "</defs>" +

    /* ── ROBOT BODY centred at x=480 ── */
    /* Antenna beacon */
    "<line x1='480' y1='80' x2='480' y2='118' stroke='#94a3b8' stroke-width='5' stroke-linecap='round'/>" +
    "<circle class='bks-lit-pulse' cx='480' cy='74' r='11' fill='#fde047' filter='url(#rbGlow)'/>" +

    /* Head */
    "<rect x='396' y='118' width='168' height='96' rx='22' fill='url(#rbMetal)' stroke='#93c5fd' stroke-width='2.5'/>" +
    /* Eyes */
    "<circle cx='442' cy='162' r='20' fill='#0f172a' stroke='#38bdf8' stroke-width='2.5'/>" +
    "<circle cx='442' cy='162' r='8' fill='#38bdf8'/>" +
    "<circle cx='518' cy='162' r='20' fill='#0f172a' stroke='#38bdf8' stroke-width='2.5'/>" +
    "<circle cx='518' cy='162' r='8' fill='#38bdf8'/>" +

    /* Neck */
    "<rect x='458' y='214' width='44' height='22' rx='6' fill='#475569'/>" +

    /* Torso */
    "<rect x='358' y='236' width='244' height='164' rx='22' fill='url(#rbMetal)' stroke='#93c5fd' stroke-width='2.5'/>" +

    /* CPU chip */
    "<rect x='412' y='258' width='136' height='72' rx='14' fill='#0f172a' stroke='#fde047' stroke-width='2.5'/>" +
    "<rect x='430' y='272' width='100' height='40' rx='7' fill='url(#rbCpu)'/>" +
    "<text x='480' y='297' text-anchor='middle' fill='#0f172a' font-size='14' font-weight='800'>CPU BRAIN</text>" +

    /* Battery */
    "<rect x='416' y='346' width='128' height='34' rx='8' fill='url(#rbBat)' stroke='#34d399' stroke-width='2'/>" +
    "<text x='480' y='368' text-anchor='middle' fill='#f8fafc' font-size='13' font-weight='800'>⚡ BATTERY</text>" +

    /* Left shoulder joint + arm */
    "<circle cx='342' cy='264' r='20' fill='#f59e0b' stroke='#fef3c7' stroke-width='2.5'/>" +
    "<rect x='258' y='252' width='72' height='24' rx='10' fill='#2563eb' stroke='#93c5fd' stroke-width='2'/>" +

    /* Right shoulder joint + arm */
    "<circle cx='618' cy='264' r='20' fill='#f59e0b' stroke='#fef3c7' stroke-width='2.5'/>" +
    "<rect x='630' y='252' width='72' height='24' rx='10' fill='#2563eb' stroke='#93c5fd' stroke-width='2'/>" +

    /* Legs */
    "<rect x='402' y='400' width='52' height='92' rx='14' fill='#1e3a8a' stroke='#93c5fd' stroke-width='2'/>" +
    "<rect x='506' y='400' width='52' height='92' rx='14' fill='#1e3a8a' stroke='#93c5fd' stroke-width='2'/>" +
    /* Feet */
    "<rect x='394' y='484' width='68' height='20' rx='8' fill='#1d4ed8' stroke='#60a5fa' stroke-width='1.5'/>" +
    "<rect x='498' y='484' width='68' height='20' rx='8' fill='#1d4ed8' stroke='#60a5fa' stroke-width='1.5'/>" +

    /* ── SIGNAL FLOW ARROWS ── */
    /* Sensors → CPU (head bottom → torso top) */
    "<path class='bks-diagram-flow' d='M 480 214 L 480 256' fill='none' stroke='#38bdf8' stroke-width='3.5' stroke-dasharray='6 4' marker-end='url(#rbArr)'/>" +
    /* CPU → Left arm */
    "<path class='bks-diagram-flow' d='M 412 294 L 364 268' fill='none' stroke='#fde047' stroke-width='3' stroke-dasharray='6 4' marker-end='url(#rbYArr)'/>" +
    /* CPU → Right arm */
    "<path class='bks-diagram-flow' d='M 548 294 L 596 268' fill='none' stroke='#fde047' stroke-width='3' stroke-dasharray='6 4' marker-end='url(#rbYArr)'/>" +

    /* ── INLINE CALLOUT LABELS (all within x=200–700, safe for all step zooms) ── */

    /* 1. SENSORS — box attached right of head, arrow pointing to eye */
    "<rect x='574' y='120' width='124' height='42' rx='10' fill='rgba(15,23,42,0.92)' stroke='#38bdf8' stroke-width='1.5'/>" +
    "<text x='636' y='138' text-anchor='middle' fill='#7dd3fc' font-size='12.5' font-weight='800'>1. SENSORS</text>" +
    "<text x='636' y='154' text-anchor='middle' fill='#cbd5e1' font-size='10.5'>Camera · Sonar · IR</text>" +
    "<line x1='574' y1='141' x2='564' y2='152' stroke='#38bdf8' stroke-width='1.3' stroke-dasharray='3 3'/>" +

    /* 2. CPU BRAIN — already embedded in chip rect, add small floating tag */
    "<rect x='550' y='258' width='50' height='22' rx='7' fill='rgba(253,224,71,0.18)' stroke='#fde047' stroke-width='1'/>" +
    "<text x='575' y='273' text-anchor='middle' fill='#fef08a' font-size='9.5' font-weight='700'>2. CPU</text>" +

    /* 3. MOTORS — box near left shoulder, within x=200-360 (visible in step-3 zoom at x=0.26) */
    "<rect x='195' y='238' width='108' height='40' rx='9' fill='rgba(15,23,42,0.92)' stroke='#f59e0b' stroke-width='1.5'/>" +
    "<text x='249' y='255' text-anchor='middle' fill='#fde68a' font-size='12' font-weight='800'>3. MOTORS</text>" +
    "<text x='249' y='270' text-anchor='middle' fill='#cbd5e1' font-size='10'>Servo · Actuators</text>" +
    "<line x1='303' y1='258' x2='320' y2='264' stroke='#f59e0b' stroke-width='1.3' stroke-dasharray='3 3'/>" +

    /* 4. BATTERY — small tag right of battery bar */
    "<rect x='550' y='346' width='108' height='34' rx='8' fill='rgba(15,23,42,0.92)' stroke='#34d399' stroke-width='1.5'/>" +
    "<text x='604' y='360' text-anchor='middle' fill='#a7f3d0' font-size='12' font-weight='800'>4. BATTERY</text>" +
    "<text x='604' y='374' text-anchor='middle' fill='#cbd5e1' font-size='10'>Li-Ion · Solar</text>" +
    "<line x1='550' y1='363' x2='544' y2='363' stroke='#34d399' stroke-width='1.3' stroke-dasharray='3 3'/>",
};

const FULL_ROBOTICS_3D: Scene3DSpec = {
  type: "scene3d",
  theme: "studio",
  title: "3D Articulated Robot",
  objects: [
    {
      id: "robot",
      shape: "box",
      position: [0, -0.1, 0],
      radius: 1.55,
      color: "#3b82f6",
      texture: "metallic",
      label: "Robot",
      assetUrl: "/models/robot.glb",
      assetMeta: {
        title: "Expressive Robot",
        author: "Tomás Laulhé (Three.js)",
        license: "MIT",
        provider: "Local Offline 3D Asset",
      },
      spin: 0.25,
    },
  ],
};

export const roboticsLesson: Lesson = {
  id: "robotics-v1",
  topicId: "robotics",
  source: "library",
  title: {
    hi: "रोबोटिक्स (How Robots Work)",
    roman: "How Robots Work (Robotics)",
    en: "How Robots Work",
  },
  baseVisual: {
    type: "bundle",
    diagram2d: FULL_ROBOTICS_2D,
    scene3d: FULL_ROBOTICS_3D,
  },
  steps: [
    {
      id: "robot-step-1",
      visualPatch: {
        focusIds: ["robot"],
        dimOthers: false,
        cameraHint: [0, 0.5, 4.1],
        zoomRegion: { x: 0.54, y: 0.34, scale: 1.25 },
        badge: "Step 1: Sensors (Sense)",
      },
      say: {
        hi: "रोबोट ठीक हमारी तरह काम करता है: पहले महसूस करना (Sense), फिर सोचना (Think), और फिर काम करना (Act)। सबसे पहले उसके Sensors — जैसे कैमरा और अल्ट्रासोनिक सेंसर — आसपास की दुनिया देखते हैं।",
        roman: "Robot bilkul hamari tarah kaam karta hai: pehle Sense, phir Think, aur phir Act! Sabse pehle uske Sensors — jaise camera aur ultrasonic sensor — aas-paas ki duniya dekhte hain.",
        en: "A robot works in three steps: Sense, Think, and Act! First, its Sensors — like cameras, microphones, and distance sensors — gather information from the world around it.",
      },
      focusPerSentence: [["robot"]],
      facts: [
        { hi: "Ultrasonic Sensor चमगादड़ की तरह आवाज़ की तरंगों से दूरी नापता है।", roman: "Ultrasonic Sensor bats ki tarah sound waves se distance naapta hai.", en: "Ultrasonic sensors bounce sound waves off objects to measure distance, just like bats." },
        { hi: "कैमरा और Infrared (IR) सेंसर रोबोट को रंग, रेखाएँ और रुकावटें पहचानने में मदद करते हैं।", roman: "Camera aur IR sensors robot ko colours aur obstacles pehchanne mein help karte hain.", en: "Cameras and Infrared (IR) sensors help robots detect lines, colors, and obstacles." },
        { hi: "Touch और Pressure सेंसर बताते हैं कि रोबोट ने किसी चीज़ को कितनी ज़ोर से पकड़ा है।", roman: "Touch sensors batate hain ki robot ne kisi cheez ko kitne pressure se pakda hai.", en: "Touch and pressure sensors stop robot hands from crushing delicate objects." },
        { hi: "बिना Sensors के कोई भी मशीन अपने आसपास के बदलावों को समझ नहीं सकती।", roman: "Bina Sensors ke robot apne aas-paas ke changes ko samajh nahi sakta.", en: "Without sensors, a robot is blind to changes in its environment." },
      ],
      suggestedQuestions: [
        { hi: "रोबोट बिना आँखों के दूरी कैसे नापता है?", roman: "Robot distance kaise naapta hai?", en: "How do robots measure distance?" },
        { hi: "Sense-Think-Act क्या होता है?", roman: "Sense-Think-Act loop kya hota hai?", en: "What is the Sense-Think-Act loop?" },
      ],
      quickCheck: {
        prompt: {
          hi: "रोबोट में हमारी आँखों और कानों जैसा काम कौन करता है?",
          roman: "Robot mein hamari aankhon aur kaanon jaisa kaam kaun karta hai?",
          en: "Which part of a robot acts like eyes and ears to gather information?",
        },
        choices: [
          { hi: "Sensors (सेंसर)", roman: "Sensors", en: "Sensors" },
          { hi: "Battery (बैटरी)", roman: "Battery", en: "Battery" },
          { hi: "Wheels (पहिए)", roman: "Wheels", en: "Wheels" },
        ],
        correctIndex: 0,
        feedback: {
          hi: "शाबाश! Sensors ही रोबोट को आसपास की जानकारी देते हैं।",
          roman: "Shabash! Sensors hi robot ko aas-paas ki information dete hain.",
          en: "Spot on! Sensors gather information from the environment.",
        },
      },
    },
    {
      id: "robot-step-2",
      visualPatch: {
        focusIds: ["robot"],
        dimOthers: false,
        cameraHint: [0, 0.2, 3.8],
        zoomRegion: { x: 0.5, y: 0.52, scale: 1.3 },
        badge: "Step 2: CPU Brain (Think)",
      },
      say: {
        hi: "Sensors से मिला डेटा रोबोट के दिमाग — यानी Microcontroller या CPU — में जाता है। वहाँ लिखा हुआ Program (कोड) तय करता है कि आगे क्या करना है!",
        roman: "Sensors se mila data robot ke brain — yaani Microcontroller ya CPU — mein jaata hai. Wahan likha hua Program (code) decide karta hai ki aage kya karna hai!",
        en: "Data from the sensors travels to the robot's brain — a Microcontroller or CPU! Inside, a computer Program decides what action to take next.",
      },
      focusPerSentence: [["robot"]],
      facts: [
        { hi: "Arduino और Raspberry Pi छात्रों के बीच सबसे मशहूर रोबोटिक दिमाग हैं।", roman: "Arduino aur Raspberry Pi students mein sabse popular robot brains hain.", en: "Arduino and Raspberry Pi are popular microcontroller brains used in student robots." },
        { hi: "कोड में 'If-Else' नियम होते हैं: जैसे 'अगर सामने दीवार हो, तो दाएँ मुड़ो'!", roman: "Code mein 'If-Else' rules hote hain: jaise 'agar saamne wall ho, toh right mudo'!", en: "Programs use 'If-Else' logic: 'If an obstacle is ahead, turn right!'" },
        { hi: "आधुनिक रोबोट AI (Artificial Intelligence) से तस्वीरें और आवाज़ भी समझ सकते हैं।", roman: "Modern robots AI se images aur voice bhi samajh sakte hain.", en: "Modern robots use AI to recognize faces, objects, and spoken commands." },
        { hi: "CPU एक सेकंड में लाखों-करोड़ों गणनाएँ कर सकता है।", roman: "CPU ek second mein laakhon calculations kar sakta hai.", en: "A robot's CPU can process millions of instructions every single second." },
      ],
      suggestedQuestions: [
        { hi: "रोबोट को प्रोग्राम (Program) कैसे किया जाता है?", roman: "Robot ko program kaise karte hain?", en: "How do we program a robot?" },
      ],
    },
    {
      id: "robot-step-3",
      visualPatch: {
        focusIds: ["robot"],
        dimOthers: false,
        cameraHint: [-1.4, 0.1, 4.0],
        zoomRegion: { x: 0.38, y: 0.48, scale: 1.25 },
        badge: "Step 3: Motors & Actuators (Act)",
      },
      say: {
        hi: "सोचने के बाद रोबोट काम (Act) करता है! इसके जोड़ों में Electric Motors और Actuators लगे होते हैं जो बिजली को गति में बदलकर हाथ, पैर या पहिए चलाते हैं।",
        roman: "Sochne ke baad robot Act karta hai! Iske joints mein Electric Motors aur Actuators lage hote hain jo bijli ko movement mein badalkar haath, pair ya wheels chalate hain.",
        en: "After thinking, the robot Acts! Electric Motors and Actuators in its joints convert electricity into motion to move arms, legs, or wheels.",
      },
      focusPerSentence: [["robot"]],
      facts: [
        { hi: "Servo Motor सटीक कोण (angle) पर घूम सकती है, इसलिए रोबोटिक हाथों में यही लगती है।", roman: "Servo Motor exact angle par ghoom sakti hai, isliye robot arms mein yahi lagti hai.", en: "Servo Motors rotate to exact angles, making them ideal for robot arms and joints." },
        { hi: "Actuator का मतलब कोई भी हिस्सा जो ऊर्जा को हरकत (motion) में बदले।", roman: "Actuator ka matlab koi bhi part jo energy ko motion mein badle.", en: "An Actuator is any mechanism that turns electrical energy into physical movement." },
        { hi: "पहियों वाले रोबोट समतल ज़मीन पर तेज़ चलते हैं, और पैरों वाले सीढ़ियाँ चढ़ सकते हैं।", roman: "Wheels wale robots fast chalte hain, aur legs wale stairs chadh sakte hain.", en: "Wheeled robots roll fast on flat floors, while legged robots can climb stairs." },
        { hi: "फैक्ट्री के रोबोटिक हाथ सेकंडों में कारों के पुर्ज़े जोड़ सकते हैं।", roman: "Factory ke robotic arms seconds mein cars ke parts assemble kar sakte hain.", en: "Industrial robotic arms can weld and assemble cars with millimeter precision." },
      ],
      suggestedQuestions: [
        { hi: "Servo Motor और सामान्य मोटर में क्या अंतर है?", roman: "Servo motor normal motor se kaise alag hoti hai?", en: "What is special about a Servo Motor?" },
      ],
    },
    {
      id: "robot-step-4",
      visualPatch: {
        focusIds: ["robot"],
        dimOthers: false,
        cameraHint: [1.3, -0.1, 4.0],
        zoomRegion: { x: 0.55, y: 0.58, scale: 1.25 },
        badge: "Step 4: Battery & Real-World Uses",
      },
      say: {
        hi: "इन सबको चलाने के लिए ऊर्जा Battery या Solar Panel से मिलती है। आज रोबोट अंतरिक्ष (जैसे Mars Rover), अस्पतालों और खेतों तक में हमारी मदद कर रहे हैं!",
        roman: "In sabko chalane ke liye energy Battery ya Solar Panel se milti hai. Aaj robots space (Mars Rover), hospitals aur farming mein hamari madad kar rahe hain!",
        en: "Everything is powered by a Battery or Solar Panel! Today, robots help us everywhere — from Mars Rovers in space to hospitals and smart farms.",
      },
      focusPerSentence: [["robot"]],
      facts: [
        { hi: "हल्के वजन और ज़्यादा ऊर्जा के लिए Lithium-Ion बैटरियाँ सबसे ज़्यादा इस्तेमाल होती हैं।", roman: "Halke weight aur zyada power ke liye Lithium-Ion batteries use hoti hain.", en: "Lithium-Ion batteries are widely used because they pack high energy into low weight." },
        { hi: "मंगल ग्रह पर NASA के Curiosity और Perseverance रोवर असल में 6 पहियों वाले रोबोट हैं!", roman: "Mars par NASA ke Curiosity aur Perseverance rovers 6-wheeled robots hain!", en: "NASA's Curiosity and Perseverance Mars Rovers are actually 6-wheeled robots!" },
        { hi: "अस्पतालों में Surgical Robots डॉक्टरों को बहुत बारीक ऑपरेशन करने में मदद करते हैं।", roman: "Hospitals mein Surgical Robots doctors ko micro-surgeries mein help karte hain.", en: "Surgical robots help doctors perform ultra-precise operations." },
        { hi: "रोबोट खतरनाक जगहों — जैसे गहरे समुद्र या ज्वालामुखी — में भी जा सकते हैं।", roman: "Robots dangerous places — jaise deep ocean ya volcanoes — mein bhi jaa sakte hain.", en: "Robots can safely explore deep oceans, volcanoes, and disaster zones." },
      ],
      suggestedQuestions: [
        { hi: "क्या Mars Rover भी एक रोबोट है?", roman: "Kya Mars Rover bhi ek robot hai?", en: "Is a Mars Rover a robot?" },
      ],
      quickCheck: {
        prompt: {
          hi: "रोबोट के जोड़ों और पहियों को कौन घुमाता है?",
          roman: "Robot ke joints aur wheels ko kaun ghumata hai?",
          en: "Which component turns electricity into motion to move a robot's joints?",
        },
        choices: [
          { hi: "Motors & Actuators", roman: "Motors & Actuators", en: "Motors & Actuators" },
          { hi: "Camera Lens", roman: "Camera Lens", en: "Camera Lens" },
          { hi: "Screen", roman: "Screen", en: "Screen" },
        ],
        correctIndex: 0,
        feedback: {
          hi: "बिल्कुल सही! Motors और Actuators ही रोबोट को चलाते हैं।",
          roman: "Bilkul sahi! Motors aur Actuators hi robot ko move karte hain.",
          en: "Correct! Motors and Actuators convert electrical power into movement.",
        },
      },
    },
  ],
  question: {
    ask: {
      hi: "बताओ, रोबोट में हमारे दिमाग की तरह सोचने और निर्णय लेने का काम कौन करता है?",
      roman: "Batao, robot mein hamare brain ki tarah sochne aur decide karne ka kaam kaun karta hai?",
      en: "Tell me, which part acts as the robot's brain to think and make decisions?",
    },
    hint: {
      hi: "यह एक छोटा कंप्यूटर चिप होता है — नाम 'C' या 'M' से शुरू होता है (जैसे CPU या Microcontroller)!",
      roman: "Ye ek chhoti computer chip hoti hai — naam 'C' ya 'M' se shuru hota hai (jaise CPU ya Microcontroller)!",
      en: "It's the computer chip inside — starts with 'C' or 'M' (like CPU or Microcontroller)!",
    },
    expected: {
      kind: "keywords",
      anyOf: ["cpu", "microcontroller", "processor", "computer", "chip", "brain", "arduino"],
    },
    wrong: [
      {
        match: { kind: "keywords", anyOf: ["sensor", "sensors", "camera"] },
        misconception: "named-sensor-not-brain",
      },
      {
        match: { kind: "keywords", anyOf: ["motor", "motors", "wheel", "wheels"] },
        misconception: "named-motor-not-brain",
      },
    ],
  },
  reteach: [
    {
      visual: {
        type: "bundle",
        diagram2d: {
          type: "diagram2d",
          theme: "blueprint",
          title: "Sense → Think → Act",
          layout: {
            kind: "flow",
            direction: "lr",
            nodes: [
              { id: "s", label: "1. Sensors (Input)", color: "#38bdf8", icon: "👁️" },
              { id: "t", label: "2. CPU Brain (Think)", color: "#fde047", icon: "🧠" },
              { id: "a", label: "3. Motors (Act)", color: "#22c55e", icon: "⚙️" },
            ],
          },
        },
        scene3d: FULL_ROBOTICS_3D,
      },
      say: [
        {
          hi: "आसान तरीके से समझो: Sensors देखते हैं, CPU Brain सोचता है, और Motors हाथ-पैर चलाते हैं!",
          roman: "Aasaan tarike se samjho: Sensors dekhte hain, CPU Brain sochta hai, aur Motors haath-pair chalate hain!",
          en: "Think of it simply: Sensors see, the CPU Brain thinks, and Motors move!",
        },
      ],
      reask: {
        hi: "तो बताओ, रोबोट का दिमाग क्या कहलाता है?",
        roman: "Toh batao, robot ka brain kya kehlata hai?",
        en: "So what acts as the robot's brain?",
      },
    },
    {
      visual: {
        type: "bundle",
        diagram2d: FULL_ROBOTICS_2D,
        scene3d: FULL_ROBOTICS_3D,
      },
      say: [
        {
          hi: "कंप्यूटर की तरह रोबोट के अंदर भी एक CPU या Microcontroller चिप होती है जो फैसले लेती है।",
          roman: "Computer ki tarah robot ke andar bhi ek CPU ya Microcontroller chip hoti hai jo decisions leti hai.",
          en: "Just like a computer, a robot has a CPU or Microcontroller chip inside that makes decisions.",
        },
      ],
      reask: {
        hi: "अब बताओ — रोबोट में सोचने का काम कौन करता है?",
        roman: "Ab batao — robot mein sochne ka kaam kaun karta hai?",
        en: "Now tell me — which part does the thinking in a robot?",
      },
    },
  ],
};

