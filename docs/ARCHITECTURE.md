# BolKeSeekho — Architecture & Feature Overview

## 1. Core Design
BolKeSeekho is a voice-first, bilingual (Hindi, Hinglish, English) STEM learning companion for Class 6–8 students.
- **No login, no database, no `.env` required**: Starts directly on the main screen with built-in offline showcase lessons (`solar-system` and `robotics`) and deterministic offline NLU.
- **Voice Machine**: Pure reducer (`src/lib/voice/machine.ts`) + effect runner, with Web Speech API STT/TTS, Firefox TTS lag mitigation, and a header **Voice Mute/Unmute** toggle (`src/lib/voice/tts.ts`).
- **Adaptive 3D / 2D Visual Engine**:
  - `src/lib/visuals/capability.ts` detects device GPU/memory capability and selects `3d` or `2d` automatically (with manual toggle in the header).
  - `ThreeScene.tsx` renders WebGL 3D scenes with overlap-free labels, plus local MIT-licensed GLB support (`public/models/robot.glb`).
  - `Diagram2D.tsx` renders crisp SVG diagrams with smooth per-step `zoomRegion` focal zoom.
- **Clean Stage UI**: No distracting render-window title or intensity slider bar; large live captions, key facts, follow-up question input, and tap-to-answer quiz options.

## 2. Verification
- `npm test` (Vitest): 8 test files, 94 tests passing.
- `npm run type-check`: TypeScript strict (`tsc --noEmit`).
- `npm run lint`: ESLint clean.
- `npm run build`: Production Next.js build clean.

