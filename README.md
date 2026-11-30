# BolKeSeekho — बोलकर सीखो

Voice-first STEM learning companion for Class 6–8 students in Hindi-medium schools. Speak naturally in **Hindi**, **Hinglish**, or **English**—no typing, no login, and adaptive 3D/2D visuals that run smoothly on both high-end desktops and low-end mobile phones.

---

## Key Features

- **Adaptive Device-Aware Rendering Engine (`src/lib/visuals/capability.ts`):**
  - Probes hardware acceleration (WebGL2/WebGL, non-software GPU renderer, `MAX_TEXTURE_SIZE`, CPU cores, device memory, and `saveData`) **before** loading any 3D code.
  - **High-config devices:** Loads interactive **3D Three.js** scenes (`ThreeScene`) with orbit/zoom controls, per-sentence part highlighting, and overlap-free 3D labels.
  - **Low-config / constrained devices:** Skips loading 3D models completely and renders lightweight **2D visuals** (`Diagram2D`) with smooth **per-step focal zoom & pan** (`zoomRegion`) that automatically zooms into the exact part being explained as the lesson steps progress. Supports internet `<img>` diagrams for dynamic AI topics with automatic fallback to inline SVG.
- **2 Built-In Showcase Lessons (3D + 2D in Code):**
  1. **Solar System (`solar-system`)** — 6 interactive steps covering the Sun, inner rocky planets, outer giants, size comparisons, Earth & Moon, and rotation/revolution.
  2. **How Robots Work (`robotics`)** — 4 interactive steps using a real, high-resolution articulated **3D Robot GLB** (`public/models/robot.glb`, MIT) stored locally in the repo (zero internet required) plus a detailed 2D Robotics SVG (`Sensors`, `CPU Brain`, `Motors & Actuators`, `Battery`) with per-step focal zoom.
- **Bilingual Voice & NLU Engine:**
  - Deterministic Hindi / Hinglish / English NLU with phonetic skeleton matching and 3-alternative STT scoring.
  - Misconception diagnosis and gentle 2-step visual re-teaching (never says *"galat"* or *"wrong"*).
  - One-tap **Voice Mute / Unmute** toggle in the header, large live captions, key facts, follow-up question input, and tap-to-answer quiz options.
  - Mobile-friendly layout with picture-tile fallback (`TopicGrid`), mic permission help, and text fallback.

---

## Quick Start (No API Key Needed)

```bash
npm install
npm run dev
```

Or with Docker:

```bash
docker compose up --build
```

Open `http://localhost:3000` in Chrome.

- **Works out of the box with zero `.env` or API keys** (`OFFLINE` mode) using the built-in **Solar System** and **How Robots Work** lessons and offline cross-question knowledge base.

---

## Optional AI Mode

To enable open-ended topics beyond the 2 built-in showcase lessons:

1. Copy `.env.example` to `.env.local` (never commit `.env` or `.env.local`):
   ```bash
   cp .env.example .env.local
   ```
2. Set `LLM_PROVIDER` (`gemini` or `anthropic`), `LLM_API_KEY`, and `LLM_MODEL` (see `.env.example`).
3. Restart `npm run dev` (or `docker compose up --build`).

All environment variables are read **at runtime** (`force-dynamic` API routes), never baked into the client bundle. If any AI call fails, times out, or hits the rate limit (20 req/min per IP, daily cap `LLM_DAILY_CAP`), the app silently falls back to the built-in library.

---

## Browser & Device Notes

- **Chrome recommended:** Speech recognition uses the browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`). Non-Chrome browsers automatically receive a text fallback box.
- **Secure origin required:** Microphone access requires `https://` or `http://localhost`. For testing on an Android phone over USB, use `adb forward tcp:3000 tcp:3000` and open `http://localhost:3000`.
- **Captions-only mode:** If the device has no installed TTS voice for Hindi/English, the app automatically runs in `captions-only` mode with timed reading intervals.

---

## Privacy

- **Zero audio stored:** BolKeSeekho never records, saves, or uploads audio to its own backend.
- **Zero transcript logging:** Spoken transcripts are processed in-memory only and never logged or persisted.
- **Zero accounts or analytics:** Only the selected language (`hi` / `hinglish` / `en`) is stored in `localStorage` (`bks.lang`).

---

## Running Tests & Verification

```bash
npm test              # Vitest unit tests (NLU, numbers, lessons, visuals, voice, reducer, LLM)
npm run type-check    # Strict TypeScript check (tsc --noEmit)
npm run lint          # ESLint
npm run build         # Production Next.js build
```

---

## Project Structure & Docs

- `src/lib/voice/` — Pure voice state machine (`machine.ts`), STT/TTS adapters (`tts.ts` with mute toggle & Firefox lag fix), and NLU.
- `src/lib/visuals/` — Adaptive device capability detector (`capability.ts`), 3D Three.js renderer (`ThreeScene.tsx`), and 2D focal-zoom SVG renderer (`Diagram2D.tsx`).
- `src/lib/lessons/library/` — Built-in offline showcase lessons (`solar-system.ts`, `robotics.ts`).
- `public/models/robot.glb` — Bundled MIT-licensed 3D robot model for offline use.
- `docs/ARCHITECTURE.md` — Architecture and feature overview.
- `BolKeSeekho-Pitch-Deck.pdf` — Hackathon pitch deck.
