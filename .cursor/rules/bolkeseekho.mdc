# BolKeSeekho — Project Rules
# (spec §17 — also in CLAUDE.md and .cursor/rules/bolkeseekho.mdc)

1. The spec in `docs/SPEC.md` is the source of truth. Update `docs/PLAN.md` when the plan changes.
2. The app must start and show its main screen with no `.env` and no keys.
3. TypeScript strict, no `any`, no unused code. Prefer small files and pure functions.
4. Pure logic gets unit tests. Side effects live in adapters. The voice machine is a pure reducer plus an effect runner.
5. Dependencies stay minimal: next, react, react-dom, zod, tailwindcss, vitest. Ask before adding anything else.
6. No runtime requests to third-party hosts except the speech and AI calls the spec names.
7. No API key in client code, no logging of transcripts, no audio stored, no analytics, no login, no database.
8. User-facing strings live only in the language packs. Never tell the child galat or wrong. Praise effort first.
9. Keep English technical terms in English. Mark uncertain Hindi with TODO(hindi-review).
10. Animate only transform and opacity. Respect prefers-reduced-motion. Clamp every visual parameter.
11. Comment every browser-specific workaround with the symptom it addresses.
12. After each phase: lint, typecheck, tests, then a conventional commit.
13. Run `scripts/verify-clean-start.sh` after any change to Docker, dependencies or environment handling.
14. Stop at each CHECKPOINT and wait for the human to test on a real phone.
15. Never commit `.env`. Keep `.env.example` current with every env var the code reads.

---

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
