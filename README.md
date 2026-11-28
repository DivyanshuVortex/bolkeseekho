# BolKeSeekho — बोलकर सीखो

Voice-first learning companion for Class 6–8 students in Hindi-medium schools. Speak naturally in Hindi, Hinglish, or English—no typing, no login, works on low-end Android phones.

**Demo video:** _[YouTube link placeholder]_

---

## One-Command Start (No API Key Needed)

```bash
docker compose up --build
```

Open `http://localhost:3000` in Chrome.

- **Works out of the box with zero `.env` or API keys** (`OFFLINE` mode):
  - Deterministic Hindi / Hinglish / English NLU (with phonetic skeleton matching & 3-alternative STT scoring)
  - 5 complete built-in lessons (**Fractions**, **Light**, **Solar System**, **Photosynthesis**, **Water Cycle**) with animated inline SVGs
  - Misconception diagnosis & gentle 2-step visual re-teaching (never says *"galat"* or *"wrong"*)
  - Picture-tile fallback (`TopicGrid`), mic permission help, and text fallback

---

## Optional AI Mode

To enable open-ended topics beyond the 5 built-in lessons:

1. Copy `.env.example` to `.env` (never commit `.env`):
   ```bash
   cp .env.example .env
   ```
2. Set `LLM_PROVIDER` (`gemini` or `anthropic`), `LLM_API_KEY`, and `LLM_MODEL` (see `.env.example` for model IDs).
3. Restart `docker compose up --build` (or `npm run dev`).

All environment variables are read **at runtime** (`force-dynamic` API routes), never baked into the client bundle. If any AI call fails, times out, or hits the rate limit (20 req/min per IP, daily cap `LLM_DAILY_CAP`), the app silently falls back to the built-in library.

---

## Browser & Device Notes

- **Chrome only:** Speech recognition uses the browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`), which is supported in Chrome (desktop & Android). Non-Chrome browsers automatically receive a friendly prompt and a text fallback box.
- **Secure origin required:** Microphone access requires `https://` or `http://localhost`. For testing on a phone over USB, use `adb forward tcp:3000 tcp:3000` and open `http://localhost:3000`.
- **Android start beep:** Android Chrome plays a short system chime each time `SpeechRecognition.start()` runs; this is OS-controlled and cannot be muted from the web page.
- **Captions-only mode:** If the device has no installed TTS voice for Hindi/English (common on Linux desktops), the app automatically runs in `captions-only` mode with timed reading intervals.

---

## Privacy

- **Zero audio stored:** BolKeSeekho never records, saves, or uploads audio to its own backend.
- **Zero transcript logging:** Spoken transcripts are processed in-memory only and never logged or persisted.
- **Zero accounts or analytics:** Only the selected language (`hi` / `hinglish` / `en`) is stored in `localStorage` (`bks.lang`).
- *Note:* Chrome's Web Speech `SpeechRecognition` sends mic audio to Google's speech servers for transcription as part of standard browser behavior.

---

## Running Tests & Verification

```bash
npm install
npm test              # Vitest unit tests (NLU, numbers, lessons, voice, reducer, LLM)
npm run lint          # ESLint
npx tsc --noEmit      # Strict TypeScript check
npm run build         # Production standalone build
```

Clean Docker clone verification (run from a host with Docker installed):
```bash
./scripts/verify-clean-start.sh
```
