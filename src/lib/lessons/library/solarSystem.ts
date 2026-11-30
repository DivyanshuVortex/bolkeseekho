// lessons/library/solarSystem.ts — Showcase 1: Detailed 6-step Solar System lesson using generic 2D SVG & 3D engines

import type { Lesson, Scene3DSpec } from "@/lib/types";

const FULL_SOLAR_ORBIT_3D = (title: string): Scene3DSpec => ({
  type: "scene3d",
  theme: "space",
  title,
  objects: [
    { id: "sun", shape: "sphere", position: [0, 0, 0], radius: 0.72, color: "#fbbf24", texture: "sun", label: "Sun", spin: 0.35 },
    { id: "mercury", shape: "sphere", position: [1.15, 0, 0], radius: 0.14, color: "#cbd5e1", orbitRadius: 1.15, orbitSpeed: 1.45, label: "Mercury" },
    { id: "venus", shape: "sphere", position: [1.58, 0, 0], radius: 0.21, color: "#fde68a", texture: "banded", orbitRadius: 1.58, orbitSpeed: 1.05, label: "Venus" },
    { id: "earth", shape: "sphere", position: [2.08, 0, 0], radius: 0.25, color: "#38bdf8", texture: "earth", orbitRadius: 2.08, orbitSpeed: 0.8, label: "Earth", spin: 0.8 },
    { id: "mars", shape: "sphere", position: [2.56, 0, 0], radius: 0.18, color: "#f87171", orbitRadius: 2.56, orbitSpeed: 0.62, label: "Mars" },
    { id: "jupiter", shape: "sphere", position: [3.28, 0, 0], radius: 0.48, color: "#fb923c", texture: "banded", orbitRadius: 3.28, orbitSpeed: 0.4, label: "Jupiter" },
    { id: "saturn", shape: "sphere", position: [4.1, 0, 0], radius: 0.38, color: "#fcd34d", texture: "banded", ringColor: "#fef3c7", orbitRadius: 4.1, orbitSpeed: 0.28, label: "Saturn" },
    { id: "uranus", shape: "sphere", position: [4.75, 0, 0], radius: 0.26, color: "#67e8f9", ringColor: "#bae6fd", orbitRadius: 4.75, orbitSpeed: 0.2 },
    { id: "neptune", shape: "sphere", position: [5.35, 0, 0], radius: 0.25, color: "#3b82f6", orbitRadius: 5.35, orbitSpeed: 0.15, label: "Neptune" },
  ],
  particles: [
    { kind: "orbit", origin: [0, 0, 0], spread: 2.9, color: "#94a3b8", count: 16 },
  ],
});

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
        diagram2d: {
          type: "diagram2d",
          theme: "space",
          title: "1. The Sun — Our Star Engine",
          subtitle: "Holds 99.8% of the Solar System mass & anchors every orbit with gravity",
          svg: "<defs><radialGradient id='corona' cx='50%' cy='50%' r='50%'><stop offset='0%' stop-color='#fef9c3'/><stop offset='38%' stop-color='#fbbf24'/><stop offset='68%' stop-color='#ea580c' stop-opacity='0.65'/><stop offset='100%' stop-color='#ea580c' stop-opacity='0'/></radialGradient><radialGradient id='coreG' cx='45%' cy='42%' r='55%'><stop offset='0%' stop-color='#ffffff'/><stop offset='40%' stop-color='#fef08a'/><stop offset='100%' stop-color='#f97316'/></radialGradient><marker id='rayArr' markerWidth='9' markerHeight='9' refX='7' refY='4.5' orient='auto'><path d='M1 1 L8 4.5 L1 8 Z' fill='#fde047'/></marker></defs><circle class='bks-lit-pulse' cx='480' cy='290' r='165' fill='url(#corona)'/><circle cx='480' cy='290' r='92' fill='url(#coreG)' stroke='#fef08a' stroke-width='3'/><circle cx='480' cy='290' r='40' fill='#ffffff' fill-opacity='0.45' stroke='#fef9c3' stroke-width='2' stroke-dasharray='5 4'/><path class='bks-diagram-flow' d='M 480 185 L 480 120' stroke='#fde047' stroke-width='3' stroke-dasharray='7 5' marker-end='url(#rayArr)'/><path class='bks-diagram-flow' d='M 578 250 L 645 215' stroke='#fde047' stroke-width='3' stroke-dasharray='7 5' marker-end='url(#rayArr)'/><path class='bks-diagram-flow' d='M 382 250 L 315 215' stroke='#fde047' stroke-width='3' stroke-dasharray='7 5' marker-end='url(#rayArr)'/><rect x='82' y='150' width='205' height='56' rx='12' fill='#0f172a' fill-opacity='0.9' stroke='#fbbf24' stroke-width='1.5'/><text x='184' y='174' text-anchor='middle' fill='#fef08a' font-size='13' font-weight='800'>Core: 15 Million °C</text><text x='184' y='193' text-anchor='middle' fill='#cbd5e1' font-size='11.5'>Hydrogen turns into Helium</text><rect x='672' y='150' width='205' height='56' rx='12' fill='#0f172a' fill-opacity='0.9' stroke='#f97316' stroke-width='1.5'/><text x='774' y='174' text-anchor='middle' fill='#fed7aa' font-size='13' font-weight='800'>99.8% Total Mass</text><text x='774' y='193' text-anchor='middle' fill='#cbd5e1' font-size='11.5'>Gravity keeps planets in orbit</text><rect x='345' y='458' width='270' height='42' rx='12' fill='#0f172a' fill-opacity='0.9' stroke='#fde047' stroke-width='1.4'/><text x='480' y='484' text-anchor='middle' fill='#fef9c3' font-size='13' font-weight='700'>Light reaches Earth in ~8 minutes</text>",
        },
        scene3d: {
          type: "scene3d",
          theme: "space",
          title: "The Sun: Gravity & Heat Source",
          objects: [
            { id: "sun", shape: "sphere", position: [0, 0, 0], radius: 1.25, color: "#fbbf24", texture: "sun", label: "Sun (Core Star)", spin: 0.35 },
            { id: "earth-tiny", shape: "sphere", position: [2.85, 0, 0], radius: 0.24, color: "#38bdf8", texture: "earth", orbitRadius: 2.85, orbitSpeed: 0.85, spin: 0.8, label: "Earth" },
          ],
          particles: [
            { kind: "spark", origin: [0, 0, 0], spread: 1.75, color: "#fde047", count: 14 },
          ],
        },
      },
      visualPatch: {
        zoomRegion: { x: 0.5, y: 0.54, scale: 1.1 },
        badge: "Step 1: The Sun",
      },
      say: {
        hi: "हमारे solar system के केंद्र में सूरज है, जो 99.8% द्रव्यमान रखकर अपनी gravity से सभी ग्रहों को बाँधता है। इसके अंदर हाइड्रोजन से हीलियम बनकर विशाल गर्मी और रोशनी पैदा होती है।",
        roman: "Hamare solar system ke center mein Suraj hai, jo 99.8% mass rakhta hai aur gravity se sabhi planets ko baandhta hai. Iske andar Hydrogen se Helium banne par garmi aur light milti hai.",
        en: "At the center of our solar system sits the Sun, holding 99.8% of all mass and anchoring every planet with gravity. Inside its core, hydrogen fuses into helium to release heat and light.",
      },
      focusPerSentence: [["sun"], ["sun", "earth-tiny", "parker-probe"]],
      control: {
        kind: "slider",
        label: { hi: "सूरज की ऊर्जा (Solar Flares)", roman: "Solar Flare Rate", en: "Solar Flare Activity" },
        min: 0,
        max: 100,
        default: 65,
        unit: "%",
        bind: { targetId: "sun", property: "rate" },
      },
      facts: [
        { hi: "सूरज एक G-type पीला तारा है जो करीब 4.6 अरब साल पुराना है।", roman: "Suraj ek G-type yellow dwarf star hai jo lagbhag 4.6 billion saal purana hai.", en: "The Sun is a yellow dwarf star roughly 4.6 billion years old." },
        { hi: "सूरज इतना विशाल है कि इसमें 13 लाख (1.3 million) पृथ्वियाँ समा सकती हैं।", roman: "Suraj itna bada hai ki ismein 13 lakh (1.3 million) Earths sama sakti hain.", en: "Over 1.3 million Earths could fit inside the Sun's volume." },
        { hi: "इसके कोर का तापमान ~1.5 करोड़ °C और सतह का तापमान ~5,500°C है।", roman: "Core ka temperature ~15 million °C aur surface ka ~5,500°C hota hai.", en: "The Sun's core hits 15 million °C while its surface glows at 5,500 °C." },
        { hi: "सूरज की रोशनी को 15 करोड़ km दूर धरती तक आने में 8 मिनट 20 सेकंड लगते हैं।", roman: "Sunlight ko Earth tak aane mein lagbhag 8 minutes 20 seconds lagte hain.", en: "Sunlight travels 150 million km to reach Earth in 8 minutes 20 seconds." },
      ],
      suggestedQuestions: [
        { hi: "सूरज में आग बिना ऑक्सीजन के कैसे जलती है?", roman: "Suraj mein bina oxygen ke light kaise banti hai?", en: "How does the Sun shine without oxygen?" },
        { hi: "सूरज कितना बड़ा तारा है?", roman: "Suraj Earth se kitna bada hai?", en: "How big is the Sun compared to Earth?" },
      ],
    },
    {
      id: "solar-step-2",
      visual: {
        type: "bundle",
        diagram2d: {
          type: "diagram2d",
          theme: "space",
          title: "2. The 4 Rocky Inner Planets",
          subtitle: "Small, solid metal-rock worlds orbiting closest to the Sun",
          svg: "<defs><radialGradient id='sunEdge' cx='0%' cy='50%' r='90%'><stop offset='0%' stop-color='#fef9c3'/><stop offset='55%' stop-color='#fb923c'/><stop offset='100%' stop-color='#ea580c' stop-opacity='0'/></radialGradient></defs><circle cx='40' cy='290' r='135' fill='url(#sunEdge)'/><text x='56' y='295' fill='#451a03' font-size='16' font-weight='800'>SUN</text><path d='M 185 120 Q 250 290 185 460' fill='none' stroke='#334155' stroke-width='1.5' stroke-dasharray='5 5'/><path d='M 335 105 Q 405 290 335 475' fill='none' stroke='#475569' stroke-width='1.5' stroke-dasharray='5 5'/><path d='M 505 95 Q 585 290 505 485' fill='none' stroke='#38bdf8' stroke-width='2'/><path d='M 675 105 Q 745 290 675 475' fill='none' stroke='#f87171' stroke-width='1.5' stroke-dasharray='5 5'/><line x1='815' y1='105' x2='815' y2='485' stroke='#94a3b8' stroke-width='4' stroke-dasharray='3 9'/><text x='838' y='290' fill='#94a3b8' font-size='13' font-weight='700' transform='rotate(-90 838 290)' text-anchor='middle'>ASTEROID BELT</text><circle cx='217' cy='290' r='16' fill='#cbd5e1' stroke='#f8fafc' stroke-width='1.5'/><rect x='155' y='324' width='124' height='46' rx='10' fill='#0f172a' stroke='#cbd5e1' stroke-width='1.2'/><text x='217' y='344' text-anchor='middle' fill='#f8fafc' font-size='12.5' font-weight='800'>1. Mercury</text><text x='217' y='361' text-anchor='middle' fill='#94a3b8' font-size='11'>Closest &amp; Smallest</text><circle cx='370' cy='290' r='26' fill='#fde68a' stroke='#f59e0b' stroke-width='2.5'/><rect x='305' y='198' width='132' height='46' rx='10' fill='#0f172a' stroke='#fde68a' stroke-width='1.2'/><text x='371' y='218' text-anchor='middle' fill='#fef08a' font-size='12.5' font-weight='800'>2. Venus (~465°C)</text><text x='371' y='235' text-anchor='middle' fill='#cbd5e1' font-size='11'>Hottest Greenhouse</text><circle cx='545' cy='290' r='28' fill='#0284c7' stroke='#7dd3fc' stroke-width='2.5'/><ellipse cx='540' cy='284' rx='12' ry='8' fill='#22c55e'/><circle cx='586' cy='256' r='7' fill='#e2e8f0'/><rect x='480' y='336' width='132' height='46' rx='10' fill='#0f172a' stroke='#38bdf8' stroke-width='1.4'/><text x='546' y='356' text-anchor='middle' fill='#7dd3fc' font-size='12.5' font-weight='800'>3. Earth + Moon</text><text x='546' y='373' text-anchor='middle' fill='#cbd5e1' font-size='11'>Oceans &amp; Life</text><circle cx='710' cy='290' r='20' fill='#ef4444' stroke='#fca5a5' stroke-width='2'/><rect x='648' y='198' width='126' height='46' rx='10' fill='#0f172a' stroke='#f87171' stroke-width='1.2'/><text x='711' y='218' text-anchor='middle' fill='#fecaca' font-size='12.5' font-weight='800'>4. Mars</text><text x='711' y='235' text-anchor='middle' fill='#cbd5e1' font-size='11'>Rusty Red Planet</text>",
        },
        scene3d: {
          type: "scene3d",
          theme: "space",
          title: "Inner Rocky Planets (1 to 4)",
          objects: [
            { id: "sun", shape: "sphere", position: [-3.1, 0, 0], radius: 0.9, color: "#fbbf24", texture: "sun", label: "Sun" },
            { id: "merc", shape: "sphere", position: [-1.75, 0, 0], radius: 0.19, color: "#cbd5e1", label: "1. Mercury", bob: true },
            { id: "venus", shape: "sphere", position: [-0.7, 0, 0], radius: 0.3, color: "#fde68a", texture: "banded", label: "2. Venus (Hottest)" },
            { id: "earth", shape: "sphere", position: [0.55, 0, 0], radius: 0.33, color: "#38bdf8", texture: "earth", spin: 0.6, label: "3. Earth" },
            { id: "mars", shape: "sphere", position: [1.7, 0, 0], radius: 0.23, color: "#ef4444", label: "4. Mars" },
          ],
          particles: [
            { kind: "rising", origin: [2.75, -0.9, 0], spread: 0.5, color: "#94a3b8", count: 14 },
          ],
        },
      },
      visualPatch: {
        zoomRegion: { x: 0.48, y: 0.54, scale: 1.38 },
        badge: "Step 2: Inner Planets",
      },
      say: {
        hi: "पहले चार ग्रह — Mercury, Venus, Earth और Mars — छोटे और चट्टानी हैं। बुध सबसे पास होने पर भी शुक्र सबसे गर्म है क्योंकि उसके घने बादल गर्मी रोक लेते हैं।",
        roman: "Pehle chaar grah — Mercury, Venus, Earth aur Mars — chhote aur rocky hain. Mercury sabse paas hai, par Venus sabse garam hai kyunki uske ghane baadal heat rok lete hain.",
        en: "The first four planets — Mercury, Venus, Earth, and Mars — are small, rocky worlds. Even though Mercury is closest to the Sun, Venus is hottest because its thick clouds trap heat.",
      },
      focusPerSentence: [["merc", "venus", "earth", "mars"], ["venus"]],
      quickCheck: {
        prompt: {
          hi: "सबसे गर्म ग्रह कौन-सा है?",
          roman: "Sabse garam grah kaunsa hai?",
          en: "Which planet is the hottest in our solar system?",
        },
        choices: [
          { hi: "Mercury (बुध)", roman: "Mercury", en: "Mercury" },
          { hi: "Venus (शुक्र)", roman: "Venus", en: "Venus" },
          { hi: "Mars (मंगल)", roman: "Mars", en: "Mars" },
        ],
        correctIndex: 1,
        feedback: {
          hi: "सही जवाब! Venus के घने CO₂ बादल heat को बाहर नहीं जाने देते।",
          roman: "Sahi jawab! Venus ke thick CO2 clouds heat ko trap kar lete hain.",
          en: "Correct! Venus's thick CO2 clouds trap heat in a runaway greenhouse effect.",
        },
      },
      facts: [
        { hi: "Mercury पर हवा न होने के कारण दिन में +430°C गर्मी और रात में -180°C ठंड होती है।", roman: "Mercury par hawa na hone se din mein +430°C aur raat mein -180°C ho jaata hai.", en: "Mercury has no atmosphere, swinging from +430 °C by day to -180 °C at night." },
        { hi: "Venus सबसे गर्म ग्रह (~465°C) है और यह उल्टी दिशा में घूमता है।", roman: "Venus sabse garam planet (~465°C) hai aur ulta (backwards) ghoomta hai.", en: "Venus is the hottest planet (465 °C) and rotates backwards compared to Earth." },
        { hi: "Mars की मिट्टी में iron oxide (जंग) होने से वह लाल दिखता है।", roman: "Mars ki mitti mein iron oxide hone ke karan woh Red Planet dikhta hai.", en: "Mars looks red because its surface dust is rich in rusty iron oxide." },
        { hi: "सौरमंडल का सबसे ऊँचा ज्वालामुखी Olympus Mons मंगल ग्रह पर है (Everest से 3 गुना ऊँचा!)।", roman: "Sabse ooncha pahaad Olympus Mons Mars par hai — Everest se 3 guna ooncha!", en: "Mars hosts Olympus Mons, the solar system's tallest volcano (3x taller than Everest)." },
      ],
      suggestedQuestions: [
        { hi: "Mercury से ज़्यादा गर्म Venus क्यों है?", roman: "Venus sabse garam kyon hai?", en: "Why is Venus hotter than Mercury?" },
        { hi: "Mars लाल क्यों दिखता है?", roman: "Mars red kyon dikhta hai?", en: "Why is Mars called the Red Planet?" },
      ],
    },
    {
      id: "solar-step-3",
      visual: {
        type: "bundle",
        diagram2d: {
          type: "diagram2d",
          theme: "space",
          title: "3. Asteroid Belt & Outer Giant Planets",
          subtitle: "Beyond the rocky belt orbit 2 Gas Giants and 2 Freezing Ice Giants",
          svg: "<defs><linearGradient id='jupG' x1='0' y1='0' x2='0' y2='1'><stop offset='0%' stop-color='#fdba74'/><stop offset='30%' stop-color='#ea580c'/><stop offset='55%' stop-color='#fed7aa'/><stop offset='80%' stop-color='#c2410c'/><stop offset='100%' stop-color='#fb923c'/></linearGradient><linearGradient id='satG' x1='0' y1='0' x2='0' y2='1'><stop offset='0%' stop-color='#fef08a'/><stop offset='50%' stop-color='#eab308'/><stop offset='100%' stop-color='#ca8a04'/></linearGradient></defs><line x1='110' y1='105' x2='110' y2='485' stroke='#94a3b8' stroke-width='6' stroke-dasharray='4 10'/><text x='86' y='295' fill='#cbd5e1' font-size='13' font-weight='800' transform='rotate(-90 86 295)' text-anchor='middle'>ASTEROID BELT</text><circle cx='280' cy='280' r='82' fill='url(#jupG)' stroke='#fed7aa' stroke-width='2'/><ellipse cx='306' cy='304' rx='18' ry='11' fill='#dc2626' fill-opacity='0.85'/><rect x='200' y='382' width='160' height='48' rx='10' fill='#0f172a' stroke='#fb923c' stroke-width='1.5'/><text x='280' y='403' text-anchor='middle' fill='#fed7aa' font-size='13' font-weight='800'>5. Jupiter (Biggest)</text><text x='280' y='420' text-anchor='middle' fill='#cbd5e1' font-size='11'>Great Red Spot Storm</text><ellipse cx='515' cy='280' rx='105' ry='28' transform='rotate(-18 515 280)' fill='none' stroke='#fef3c7' stroke-width='9' stroke-opacity='0.75'/><circle cx='515' cy='280' r='64' fill='url(#satG)'/><ellipse cx='515' cy='280' rx='105' ry='28' transform='rotate(-18 515 280)' fill='none' stroke='#fde68a' stroke-width='3'/><rect x='435' y='382' width='160' height='48' rx='10' fill='#0f172a' stroke='#fcd34d' stroke-width='1.5'/><text x='515' y='403' text-anchor='middle' fill='#fef08a' font-size='13' font-weight='800'>6. Saturn</text><text x='515' y='420' text-anchor='middle' fill='#cbd5e1' font-size='11'>Ice &amp; Rock Rings</text><ellipse cx='705' cy='280' rx='14' ry='54' transform='rotate(12 705 280)' fill='none' stroke='#bae6fd' stroke-width='3'/><circle cx='705' cy='280' r='40' fill='#67e8f9'/><rect x='642' y='382' width='126' height='48' rx='10' fill='#0f172a' stroke='#67e8f9' stroke-width='1.4'/><text x='705' y='403' text-anchor='middle' fill='#cffafe' font-size='13' font-weight='800'>7. Uranus</text><text x='705' y='420' text-anchor='middle' fill='#cbd5e1' font-size='11'>Spins on its Side</text><circle cx='850' cy='280' r='39' fill='#2563eb' stroke='#93c5fd' stroke-width='2'/><rect x='788' y='382' width='124' height='48' rx='10' fill='#0f172a' stroke='#60a5fa' stroke-width='1.4'/><text x='850' y='403' text-anchor='middle' fill='#bfdbfe' font-size='13' font-weight='800'>8. Neptune</text><text x='850' y='420' text-anchor='middle' fill='#cbd5e1' font-size='11'>Supersonic Winds</text>",
        },
        scene3d: {
          type: "scene3d",
          theme: "space",
          title: "Outer Giants (Jupiter to Neptune)",
          objects: [
            { id: "jupiter", shape: "sphere", position: [-2.3, 0.1, 0], radius: 0.95, color: "#fb923c", texture: "banded", spin: 0.5, label: "5. Jupiter (Gas Giant)" },
            { id: "saturn", shape: "sphere", position: [0.1, 0.1, 0], radius: 0.72, color: "#fcd34d", texture: "banded", ringColor: "#fef3c7", label: "6. Saturn (Rings)" },
            { id: "uranus", shape: "sphere", position: [2.0, 0, 0], radius: 0.45, color: "#67e8f9", ringColor: "#bae6fd", label: "7. Uranus" },
            { id: "neptune", shape: "sphere", position: [3.2, 0, 0], radius: 0.44, color: "#3b82f6", label: "8. Neptune (Ice Giant)" },
          ],
          particles: [
            { kind: "orbit", origin: [-3.4, 0, 0], spread: 0.8, color: "#94a3b8", count: 10 },
          ],
        },
      },
      visualPatch: {
        zoomRegion: { x: 0.52, y: 0.55, scale: 1.1 },
        badge: "Step 3: Outer Giants",
      },
      say: {
        hi: "मंगल के बाद Asteroid Belt है, और उसके पार चार विशाल बाहरी ग्रह — Jupiter, Saturn, Uranus और Neptune हैं। इनमें Jupiter सबसे बड़ा और Saturn सुंदर बर्फीले छल्लों वाला है।",
        roman: "Mars ke baad Asteroid Belt hai, aur uske paar chaar giant planets — Jupiter, Saturn, Uranus aur Neptune hain. Jupiter sabse bada hai aur Saturn ke rings ice aur rock se bane hain.",
        en: "Beyond the Asteroid Belt orbit four giant outer worlds: Jupiter and Saturn made of gas, plus Uranus and Neptune made of freezing ices. Jupiter is the biggest, while Saturn shines with wide icy rings.",
      },
      focusPerSentence: [["jupiter", "saturn", "uranus", "neptune"], ["jupiter", "saturn"]],
      facts: [
        { hi: "Jupiter का 'Great Red Spot' एक विशाल तूफ़ान है जो सदियों से चल रहा है।", roman: "Jupiter ka 'Great Red Spot' ek massive storm hai jo Earth se bhi bada hai.", en: "Jupiter's Great Red Spot is a raging hurricane larger than planet Earth." },
        { hi: "Saturn इतना हल्का (low density) है कि एक बड़े पानी के टब में तैर सकता है!", roman: "Saturn ki density paani se bhi kam hai — agar itna bada tub ho toh float kar sake!", en: "Saturn is less dense than water, with bright rings made of billions of ice chunks." },
        { hi: "Uranus लगभग 98° झुका हुआ है, यानी वह अपनी करवट लेटकर लुढ़कता है।", roman: "Uranus lagbhag 98° tilted hai — woh ek rolling ball ki tarah ghoomta hai.", en: "Uranus is tilted 98 degrees on its side, rolling around the Sun like a barrel." },
        { hi: "Neptune पर हवाएँ 2,000 km/hour की रफ़्तार से चलती हैं।", roman: "Neptune sabse door hai aur wahan 2,000 km/h ki supersonic winds chalti hain.", en: "Neptune is the farthest planet (-200 °C) with supersonic winds above 2,000 km/h." },
      ],
      suggestedQuestions: [
        { hi: "Saturn के rings किस चीज़ के बने हैं?", roman: "Saturn ke rings kaise bante hain?", en: "What are Saturn's rings made of?" },
        { hi: "सबसे दूर और ठंडा ग्रह कौन-सा है?", roman: "Sabse door aur thanda planet kaunsa hai?", en: "Which planet is coldest and farthest?" },
      ],
    },
    {
      id: "solar-step-4",
      visual: {
        type: "bundle",
        diagram2d: {
          type: "diagram2d",
          theme: "space",
          title: "4. Dramatic Size Comparison",
          subtitle: "Jupiter could hold 1,300 Earths — and the Sun could hold 1,300,000!",
          svg: "<defs><linearGradient id='jupG4' x1='0' y1='0' x2='0' y2='1'><stop offset='0%' stop-color='#fdba74'/><stop offset='45%' stop-color='#ea580c'/><stop offset='100%' stop-color='#fb923c'/></linearGradient><linearGradient id='satG4' x1='0' y1='0' x2='0' y2='1'><stop offset='0%' stop-color='#fef08a'/><stop offset='100%' stop-color='#eab308'/></linearGradient></defs>" +
            /* baseline */
            "<line x1='70' y1='360' x2='890' y2='360' stroke='#334155' stroke-width='1.5'/>" +
            /* Mercury */
            "<circle cx='105' cy='360' r='11' fill='#cbd5e1' stroke='#94a3b8' stroke-width='1.5'/>" +
            "<rect x='55' y='378' width='100' height='34' rx='8' fill='rgba(15,23,42,0.88)' stroke='#cbd5e1' stroke-width='1.2'/>" +
            "<text x='105' y='398' text-anchor='middle' fill='#f8fafc' font-size='13' font-weight='800'>Mercury</text>" +
            /* Venus */
            "<circle cx='210' cy='360' r='20' fill='#fde68a' stroke='#f59e0b' stroke-width='2'/>" +
            "<rect x='160' y='386' width='100' height='34' rx='8' fill='rgba(15,23,42,0.88)' stroke='#fde68a' stroke-width='1.2'/>" +
            "<text x='210' y='406' text-anchor='middle' fill='#fef08a' font-size='13' font-weight='800'>Venus</text>" +
            /* Earth */
            "<circle cx='320' cy='360' r='22' fill='#0284c7' stroke='#7dd3fc' stroke-width='2.5'/>" +
            "<ellipse cx='316' cy='354' rx='10' ry='7' fill='#22c55e'/>" +
            "<rect x='268' y='386' width='104' height='34' rx='8' fill='rgba(15,23,42,0.88)' stroke='#38bdf8' stroke-width='1.4'/>" +
            "<text x='320' y='406' text-anchor='middle' fill='#7dd3fc' font-size='13' font-weight='800'>Earth (1x)</text>" +
            /* Mars */
            "<circle cx='420' cy='360' r='14' fill='#ef4444' stroke='#fca5a5' stroke-width='2'/>" +
            "<rect x='370' y='380' width='100' height='34' rx='8' fill='rgba(15,23,42,0.88)' stroke='#f87171' stroke-width='1.2'/>" +
            "<text x='420' y='400' text-anchor='middle' fill='#fecaca' font-size='13' font-weight='800'>Mars</text>" +
            /* Jupiter — centred at 560, r=88 */
            "<circle cx='560' cy='296' r='88' fill='url(#jupG4)' stroke='#fed7aa' stroke-width='2.5'/>" +
            "<ellipse cx='578' cy='318' rx='17' ry='10' fill='#dc2626' fill-opacity='0.82'/>" +
            "<rect x='480' y='396' width='160' height='36' rx='9' fill='rgba(15,23,42,0.92)' stroke='#fb923c' stroke-width='1.5'/>" +
            "<text x='560' y='419' text-anchor='middle' fill='#fed7aa' font-size='14' font-weight='800'>Jupiter (11× Earth!)</text>" +
            /* Saturn — centred at 745, r=64 */
            "<ellipse cx='745' cy='310' rx='92' ry='22' transform='rotate(-15 745 310)' fill='none' stroke='#fef3c7' stroke-width='7' stroke-opacity='0.75'/>" +
            "<circle cx='745' cy='310' r='64' fill='url(#satG4)'/>" +
            "<ellipse cx='745' cy='310' rx='92' ry='22' transform='rotate(-15 745 310)' fill='none' stroke='#fde68a' stroke-width='2.5'/>" +
            "<rect x='678' y='396' width='134' height='36' rx='9' fill='rgba(15,23,42,0.92)' stroke='#fcd34d' stroke-width='1.5'/>" +
            "<text x='745' y='419' text-anchor='middle' fill='#fef08a' font-size='14' font-weight='800'>Saturn (9×)</text>" +
            /* Uranus + Neptune squeezed into right pocket as smaller circles */
            "<circle cx='862' cy='332' r='25' fill='#67e8f9' stroke='#bae6fd' stroke-width='2'/>" +
            "<rect x='830' y='362' width='64' height='28' rx='7' fill='rgba(15,23,42,0.88)' stroke='#67e8f9' stroke-width='1'/>" +
            "<text x='862' y='380' text-anchor='middle' fill='#cffafe' font-size='11.5' font-weight='800'>Uranus</text>" +
            "<circle cx='862' cy='440' r='22' fill='#3b82f6' stroke='#93c5fd' stroke-width='2'/>" +
            "<rect x='830' y='467' width='64' height='28' rx='7' fill='rgba(15,23,42,0.88)' stroke='#60a5fa' stroke-width='1'/>" +
            "<text x='862' y='484' text-anchor='middle' fill='#bfdbfe' font-size='11.5' font-weight='800'>Neptune</text>",
        },
        scene3d: {
          type: "scene3d",
          theme: "space",
          title: "Relative Planet Sizes",
          objects: [
            { id: "merc", shape: "sphere", position: [-3.1, 0, 0], radius: 0.18, color: "#cbd5e1", label: "Mercury (Tiny)" },
            { id: "earth", shape: "sphere", position: [-1.8, 0, 0], radius: 0.36, color: "#38bdf8", texture: "earth", spin: 0.6, label: "Earth (1x)" },
            { id: "saturn", shape: "sphere", position: [0.1, 0, 0], radius: 0.88, color: "#fcd34d", texture: "banded", ringColor: "#fef3c7", label: "Saturn (9x)" },
            { id: "jupiter", shape: "sphere", position: [2.45, 0, 0], radius: 1.28, color: "#fb923c", texture: "banded", label: "Jupiter (11x)", bob: true },
          ],
          arrows: [
            { from: [-3.1, -1.0, 0], to: [2.45, -1.4, 0], color: "#fbbf24", label: "Smallest to Biggest" },
          ],
        },
      },
      visualPatch: {
        zoomRegion: { x: 0.5, y: 0.56, scale: 1.0 },
        badge: "Step 4: Sizes",
      },
      say: {
        hi: "आकार की तुलना करें तो Mercury सबसे छोटा और Earth से 11 गुना चौड़ा Jupiter सबसे बड़ा ग्रह है। वहीं सूरज इन सबसे भी विशाल है — वह धरती से 109 गुना चौड़ा है।",
        roman: "Size compare karein toh Mercury sabse chhota aur Earth se 11 guna chauda Jupiter sabse bada planet hai. Lekin Suraj in sabse bhi huge hai — Earth se 109 guna chauda!",
        en: "Comparing sizes shows Mercury is the smallest planet while Jupiter is the giant, 11 Earths wide. Yet even Jupiter is dwarfed by the Sun, which spans 109 Earths across.",
      },
      focusPerSentence: [["merc", "jupiter"], ["earth", "jupiter"]],
      quickCheck: {
        prompt: {
          hi: "सौरमंडल का सबसे बड़ा ग्रह कौन-सा है?",
          roman: "Solar system ka sabse bada planet kaunsa hai?",
          en: "Which is the largest planet in our solar system?",
        },
        choices: [
          { hi: "Saturn (शनि)", roman: "Saturn", en: "Saturn" },
          { hi: "Jupiter (बृहस्पति)", roman: "Jupiter", en: "Jupiter" },
          { hi: "Earth (पृथ्वी)", roman: "Earth", en: "Earth" },
        ],
        correctIndex: 1,
        feedback: {
          hi: "बिल्कुल सही! Jupiter में 1,300 से ज़्यादा पृथ्वियाँ समा सकती हैं।",
          roman: "Bilkul sahi! Jupiter ke andar 1,300 se zyada Earths fit ho sakti hain.",
          en: "Spot on! Jupiter is so huge that over 1,300 Earths could fit inside it.",
        },
      },
      facts: [
        { hi: "छोटे से बड़े क्रम में: Mercury < Mars < Venus < Earth < Neptune < Uranus < Saturn < Jupiter।", roman: "Size order: Mercury < Mars < Venus < Earth < Neptune < Uranus < Saturn < Jupiter.", en: "Size order (smallest to biggest): Mercury, Mars, Venus, Earth, Neptune, Uranus, Saturn, Jupiter." },
        { hi: "Jupiter में 1,300 से ज़्यादा पृथ्वियाँ समा सकती हैं।", roman: "Jupiter ke andar 1,300 se zyada Earths sama sakti hain.", en: "Over 1,300 Earths could fit inside Jupiter." },
        { hi: "Earth और Venus आकार में लगभग बराबर हैं, इसलिए Venus को Earth की 'Twin Sister' कहते हैं।", roman: "Earth aur Venus lagbhag same size ke hain, isliye Venus ko Earth ka twin kehte hain.", en: "Earth and Venus are nearly the same diameter, earning Venus the nickname 'Earth's twin'." },
        { hi: "Pluto को 2006 में छोटा होने के कारण Dwarf Planet की श्रेणी में रखा गया।", roman: "Pluto bahut chhota hai, isliye 2006 se ise Dwarf Planet mana jaata hai.", en: "Pluto was reclassified as a Dwarf Planet in 2006 — it is even smaller than Earth's Moon." },
      ],
      suggestedQuestions: [
        { hi: "सबसे बड़ा ग्रह कौन-सा है?", roman: "Sabse bada planet kaunsa hai?", en: "Which planet is the biggest?" },
        { hi: "सबसे छोटा ग्रह कौन-सा है?", roman: "Sabse chhota planet kaunsa hai?", en: "Which planet is the smallest?" },
      ],
    },
    {
      id: "solar-step-5",
      visual: {
        type: "bundle",
        diagram2d: {
          type: "diagram2d",
          theme: "space",
          title: "5. Earth — The Living Goldilocks Planet",
          subtitle: "Right distance for liquid oceans, protective atmosphere & Moon tides",
          svg: "<defs><radialGradient id='atmo' cx='50%' cy='50%' r='50%'><stop offset='72%' stop-color='#38bdf8' stop-opacity='0.28'/><stop offset='100%' stop-color='#38bdf8' stop-opacity='0'/></radialGradient><radialGradient id='eGlow' cx='38%' cy='35%' r='65%'><stop offset='0%' stop-color='#7dd3fc'/><stop offset='50%' stop-color='#0284c7'/><stop offset='100%' stop-color='#0c4a6e'/></radialGradient></defs><circle class='bks-lit-pulse' cx='430' cy='285' r='165' fill='url(#atmo)'/><circle cx='430' cy='285' r='115' fill='url(#eGlow)' stroke='#7dd3fc' stroke-width='3'/><path d='M 365 235 Q 405 210 435 245 Q 455 275 415 295 Q 375 305 365 265 Z' fill='#22c55e' fill-opacity='0.88'/><path d='M 465 280 Q 505 265 520 310 Q 500 355 460 335 Z' fill='#16a34a' fill-opacity='0.85'/><ellipse cx='430' cy='180' rx='36' ry='9' fill='#f8fafc' fill-opacity='0.75'/><circle cx='715' cy='215' r='34' fill='#cbd5e1' stroke='#f8fafc' stroke-width='2'/><path d='M 575 265 Q 645 230 680 220' fill='none' stroke='#94a3b8' stroke-width='2.5' stroke-dasharray='6 5'/><rect x='620' y='265' width='195' height='46' rx='10' fill='#0f172a' stroke='#cbd5e1' stroke-width='1.3'/><text x='717' y='286' text-anchor='middle' fill='#f8fafc' font-size='12.5' font-weight='800'>Moon (1 Natural Satellite)</text><text x='717' y='303' text-anchor='middle' fill='#94a3b8' font-size='11'>Creates Ocean Tides</text><rect x='80' y='135' width='200' height='54' rx='12' fill='#0f172a' stroke='#38bdf8' stroke-width='1.4'/><text x='180' y='158' text-anchor='middle' fill='#7dd3fc' font-size='12.5' font-weight='800'>Atmosphere &amp; Ozone</text><text x='180' y='176' text-anchor='middle' fill='#cbd5e1' font-size='11'>Blocks harmful UV &amp; keeps O₂</text><rect x='80' y='370' width='200' height='54' rx='12' fill='#0f172a' stroke='#22c55e' stroke-width='1.4'/><text x='180' y='393' text-anchor='middle' fill='#86efac' font-size='12.5' font-weight='800'>Goldilocks Zone (#3)</text><text x='180' y='411' text-anchor='middle' fill='#cbd5e1' font-size='11'>71% Liquid Water Oceans</text>",
        },
        scene3d: {
          type: "scene3d",
          theme: "space",
          title: "Earth + Atmosphere + Moon",
          objects: [
            { id: "earth", shape: "sphere", position: [0, 0, 0], radius: 1.05, color: "#0284c7", texture: "earth", spin: 0.55, label: "Earth (71% Water)" },
            { id: "atmo", shape: "sphere", position: [0, 0, 0], radius: 1.24, color: "#7dd3fc", texture: "glass" },
            { id: "moon", shape: "sphere", position: [2.35, 0.25, 0], radius: 0.28, color: "#cbd5e1", orbitRadius: 2.35, orbitSpeed: 0.85, label: "Moon" },
          ],
        },
      },
      visualPatch: {
        zoomRegion: { x: 0.5, y: 0.52, scale: 1.15 },
        badge: "Step 5: Earth & Moon",
      },
      say: {
        hi: "हमारी पृथ्वी तीसरे नंबर पर 'Goldilocks Zone' में है जहाँ तरल पानी, हवा और जीवन संभव है। इसका प्राकृतिक उपग्रह चाँद समुद्र में ज्वार-भाटा यानी tides लाता है।",
        roman: "Hamari Earth teesre number par 'Goldilocks Zone' mein hai jahan liquid water, hawa aur life hai. Earth ka natural satellite Moon oceans mein tides laata hai.",
        en: "Earth sits third inside the Sun's 'Goldilocks Zone' with liquid oceans and breathable air for life. Its Moon pulls gently on the oceans to create daily tides.",
      },
      focusPerSentence: [["earth", "atmo"], ["moon", "apollo-lm"]],
      control: {
        kind: "slider",
        label: { hi: "पृथ्वी के घूमने की गति", roman: "Earth Spin Speed", en: "Earth Rotation Speed" },
        min: 0,
        max: 100,
        default: 50,
        unit: "%",
        bind: { targetId: "earth", property: "spin" },
      },
      facts: [
        { hi: "पृथ्वी की सतह का 71% भाग पानी से ढका है, इसलिए यह अंतरिक्ष से नीली (Blue Planet) दिखती है।", roman: "Earth ki 71% surface paani se dhaki hai, isliye ise Blue Planet kehte hain.", en: "Water covers 71% of Earth's surface, earning it the name 'The Blue Planet'." },
        { hi: "हमारी हवा में 78% नाइट्रोजन और 21% ऑक्सीजन है, जो साँस लेने के लिए ज़रूरी है।", roman: "Atmosphere mein 78% Nitrogen aur 21% Oxygen hai jo jeevan ko support karti hai.", en: "Earth's atmosphere has 78% Nitrogen and 21% Oxygen, plus an ozone shield against UV rays." },
        { hi: "चाँद की रोशनी असल में सूरज की रोशनी का परावर्तन (reflection) है — उसका अपना प्रकाश नहीं है।", roman: "Moon ki apni light nahi hoti — woh Suraj ki light reflect karke chamakta hai.", en: "The Moon has no light of its own; moonlight is actually reflected sunlight." },
        { hi: "पृथ्वी का चुंबकीय क्षेत्र (magnetic field) हमें खतरनाक सौर हवाओं से बचाता है।", roman: "Earth ka magnetic field hume harmful solar winds se safe rakhta hai.", en: "Earth's magnetic field acts like an invisible shield blocking harmful solar storms." },
      ],
      suggestedQuestions: [
        { hi: "चाँद कैसे चमकता है?", roman: "Chaand kyon aur kaise chamakta hai?", en: "Why does the Moon shine at night?" },
        { hi: "पृथ्वी पर ही जीवन क्यों संभव है?", roman: "Sirf Earth par hi life kyon hai?", en: "Why is life possible on Earth?" },
      ],
    },
    {
      id: "solar-step-6",
      visual: {
        type: "bundle",
        diagram2d: {
          type: "diagram2d",
          theme: "space",
          title: "6. Rotation (Day/Night) & Revolution (1 Year)",
          subtitle: "24-hour spin gives Day & Night; 365-day tilted orbit gives Seasons",
          svg: "<defs><marker id='orbA' markerWidth='10' markerHeight='10' refX='8' refY='5' orient='auto'><path d='M1 1 L9 5 L1 9 Z' fill='#fbbf24'/></marker></defs><circle cx='215' cy='285' r='82' fill='#0284c7' stroke='#7dd3fc' stroke-width='2.5'/><path d='M 215 203 A 82 82 0 0 1 215 367 Z' fill='#0f172a' fill-opacity='0.78'/><line x1='180' y1='175' x2='250' y2='395' stroke='#fde047' stroke-width='2.5' stroke-dasharray='5 4'/><text x='172' y='288' text-anchor='middle' fill='#fef08a' font-size='14' font-weight='800'>DAY</text><text x='256' y='288' text-anchor='middle' fill='#94a3b8' font-size='14' font-weight='800'>NIGHT</text><text x='215' y='430' text-anchor='middle' fill='#f8fafc' font-size='13' font-weight='800'>Spin on 23.5° Axis = 24 Hours</text><ellipse cx='670' cy='285' rx='185' ry='105' fill='none' stroke='#38bdf8' stroke-width='2' stroke-dasharray='7 5'/><circle class='bks-lit-pulse' cx='670' cy='285' r='36' fill='#fbbf24' stroke='#fef08a' stroke-width='2'/><text x='670' y='290' text-anchor='middle' fill='#451a03' font-size='12' font-weight='800'>Sun</text><circle cx='485' cy='285' r='16' fill='#38bdf8'/><circle cx='855' cy='285' r='16' fill='#38bdf8'/><circle cx='670' cy='180' r='16' fill='#38bdf8'/><circle cx='670' cy='390' r='16' fill='#38bdf8'/><path class='bks-diagram-flow' d='M 695 182 Q 830 195 852 260' fill='none' stroke='#fbbf24' stroke-width='3' stroke-dasharray='8 5' marker-end='url(#orbA)'/><text x='670' y='430' text-anchor='middle' fill='#7dd3fc' font-size='13' font-weight='800'>1 Full Orbit = 365 Days (Seasons)</text>",
        },
        scene3d: FULL_SOLAR_ORBIT_3D("Full 8-Planet Orbiting System"),
      },
      visualPatch: {
        zoomRegion: { x: 0.5, y: 0.54, scale: 1.15 },
        badge: "Step 6: Orbits & Seasons",
      },
      say: {
        hi: "पृथ्वी का अपनी धुरी पर 24 घंटे में घूमना दिन और रात बनाता है। 23.5° झुकाव के साथ सूरज की 365 दिन की परिक्रमा से मौसम बदलते हैं।",
        roman: "Earth ka apni axis par 24 hours mein ghoomna din aur raat banata hai. 23.5° tilt ke saath Suraj ki 365 din ki orbit se seasons badalte hain!",
        en: "Earth spins once every 24 hours to create day and night. Its 365-day orbit on a 23.5-degree tilt creates our four seasons.",
      },
      focusPerSentence: [["earth"], ["sun", "jupiter", "saturn", "neptune"]],
      facts: [
        { hi: "Rotation (अपनी धुरी पर घूमना): 24 घंटे = 1 दिन और रात।", roman: "Rotation (axis spin): 24 hours mein poora hota hai = Day & Night.", en: "Rotation on its axis takes 24 hours, giving us Day and Night." },
        { hi: "Revolution (सूरज की परिक्रमा): 365 दिन और 6 घंटे = 1 साल (हर 4 साल में Leap Year!)।", roman: "Revolution (Sun orbit): 365 days 6 hours = 1 Year (4 saal mein Leap Year!).", en: "Revolution around the Sun takes 365.25 days, adding a Leap Day every 4 years." },
        { hi: "23.5° के झुकाव के बिना पृथ्वी पर कभी सर्दी-गर्मी के मौसम नहीं बदलते!", roman: "23.5° tilt ki wajah se hi garmi, sardi aur barish ke seasons aate hain!", en: "Seasons happen because Earth's 23.5-degree tilt aims hemispheres toward/away from the Sun." },
        { hi: "Mercury का 1 साल सिर्फ़ 88 दिनों का है, जबकि Neptune का 1 साल 165 धरती-साल का होता है।", roman: "Mercury ka 1 saal sirf 88 din ka hota hai, par Neptune ka 1 saal 165 Earth years ka!", en: "A year on Mercury is just 88 Earth days, while one year on Neptune takes 165 Earth years!" },
      ],
      suggestedQuestions: [
        { hi: "मौसम (Seasons) कैसे बदलते हैं?", roman: "Seasons kyon aur kaise badalte hain?", en: "Why do seasons change on Earth?" },
        { hi: "Neptune का 1 साल इतना लंबा क्यों है?", roman: "Neptune ka saal itna lamba kyon hai?", en: "Why is a year on Neptune so long?" },
      ],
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
            { kind: "circle", cx: 630, cy: 270, r: 34, fill: "#fde68a", opacity: 0.75, label: "2. Venus" },
            { kind: "circle", cx: 790, cy: 270, r: 38, fill: "#38bdf8", opacity: 0.75, label: "3. Earth" },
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
