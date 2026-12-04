# Stride

A goals app for students aged 16–18 in India. You set three or more goals for the year. Each night you write a private journal entry, then pick three small steps for tomorrow, each linked to a yearly goal. A coach shapes your plan from **goal and completion data only**. Your journal is encrypted on your device and can never reach the coach or the server.

The app is local-first: everything lives in the browser (IndexedDB). There is one small server, and its only job is to relay coach notes to the Claude API.

---

## Quick start

Requires Node 22+ (developed on Node 26).

```bash
npm install
cp .env.example .env      # optional: add ANTHROPIC_API_KEY for the Claude coach
npm run dev               # app on http://localhost:5190, coach server on :8787
```

Without a key, everything works. The coach note is then written by the built-in rule-based coach and labelled as such.

**Demo mode:** on the welcome screen, tap "Just looking? Explore with demo data". This loads 60 days of goals, steps, moods, habits, routines, focus sessions and encrypted journal entries. The demo journal passphrase is `demo-stride`. To reset it, go to **You → Your data → Reset demo data**.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Coach server (8787) and Vite dev server (5190) together; Vite forwards `/api` to the server |
| `npm run dev:web` / `npm run dev:server` | Either half on its own |
| `npm run build` | Production build, including the service worker |
| `npm start` | Production server: serves `dist/` and `/api/coach` from one process |
| `npm test` | Unit and integration tests (Vitest, 194 tests) |
| `npm run test:e2e` | End-to-end tests (Playwright, mobile and desktop): onboarding → journal → plan |
| `npm run typecheck` | App, AI boundary, server and service worker type checks |
| `npm run lint` | ESLint, including the AI import boundary |

First-time end-to-end setup: `npx playwright install chromium`.

### Environment variables (server only)

| Variable | Default | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | none | Enables the Claude coach. Read only by the server and never sent to the browser. |
| `PORT` | `8787` | Server port for `npm start` (`npm run dev` always uses 8787 for the coach server). |
| `HOST` | `127.0.0.1` | Bind address. Set `0.0.0.0` in a container. |
| `TRUST_PROXY` | unset | Set to `1` only behind a proxy you control, so rate limiting uses `X-Forwarded-For`. |
| `BASE_PATH` | `/` | Build-time base path, for example `/stride/` for GitHub Pages. |

Never commit `.env`; it is gitignored.

---

## Architecture

```
src/
  app/         router, layouts (light rail on desktop, bottom tabs on mobile), theme
  ui/          shared components; SunriseRing is the signature element
  db/          Dexie schema, hooks, demo seed, export / delete-all
  journal/     crypto, in-memory key store, journal + weekly-reflection repos, editor, unlock, search
  ai/          coach logic shared by browser and server (may import only ai/ and shared/)
               coachNote.ts  summary type, allow-list validation, prompt, reply rules, fallback note
               mockCoach.ts  rule-based plans, weekly adjustments, daily ideas, week drafts
               patterns.ts   day/time pattern learning; guardrails.ts extreme-goal checks
  shared/      domain types and dates
  content/     resources.json (33 reads), support lines, mock community data
  features/    one folder per area (today, goals, daily, coach, weekly, reminders, habits,
               routines, focus, review, community, settings, backup, purchase…)
  sw.ts        service worker: offline shell + notification taps
server/        Hono app (POST /api/coach) and its entry point
e2e/           Playwright tests
```

### Privacy: the journal and mood never reach the coach

Enforced in five layers:

1. **ESLint:** `src/ai/**` may import only `src/ai` and `src/shared`.
2. **TypeScript:** `tsconfig.ai.json` compiles `src/ai` + `src/shared` alone with `noResolve`, so a stray import fails the type check. `CoachInput` and `CoachSummary` have no field for journal or mood data, and `@ts-expect-error` checks prove it.
3. **One narrow door:** `features/coach/buildCoachSummary.ts` is the only code that assembles coach data. It reads goals and daily steps, and nothing else.
4. **Allow-list on both ends:** the browser and the server both rebuild the summary field by field (`validateSummary`). Anything extra is dropped before it reaches Claude.
5. **Tests** (`tests/isolation.test.ts`):
   - Import-graph walks of `src/ai` and `server/app.ts`.
   - A canary string in real encrypted journal entries and reflections, plus two weeks of very low moods. The suite checks that none of it appears in the coach input, the coach summary, the exact bytes the browser sends, or what the server forwards to Claude.

Mood never reaches the coach in any form. When a student seems to be struggling, that's inferred from a drop in completions only.

### Journal encryption

- **Cipher:** AES-GCM 256, with the key derived from the passphrase through PBKDF2-SHA256 (600,000 iterations), a random salt, and a fresh 12-byte IV on every write.
- **The key:** non-extractable and held only in memory. It is dropped on reload, on "Lock", or after 1, 5 or 15 minutes of inactivity.
- **What's stored:** only `id, date, timestamps, iv, ciphertext`.
- **Search:** decrypts into memory only.
- **Weekly reflections** ("what worked / what didn't") use the same encryption.
- **Encrypted backup:** encrypts the whole database with the passphrase.
- **Forgetting the passphrase means the journal can't be recovered**, and onboarding says so.

### The coach

- **Plans, weekly adjustments, daily ideas, week drafts and patterns** are rule-based and run on the device. Each suggestion carries a "Why am I seeing this?" line built from the student's own numbers, and nothing changes until the student approves it.
- **The coach note** is the written paragraph on the Sunday review and when planning tomorrow.
  - **Request:** the browser POSTs a `CoachSummary` (goals, 14-day completion stats, streak) to `/api/coach`.
  - **Streaming:** the server streams it from the Claude API (`claude-opus-5-5`, `client.beta.messages.stream`, `effort: low`). Server-side fallbacks are on (`fallbacks: "default"`, beta `server-side-fallback-2026-07-01`), so if the model declines, the API retries it on a fallback model.
  - **Wire format:** newline-delimited JSON (`delta` / `done` / `error`).
  - **Rules every finished note must pass** (`finalizeCoachNote`):
    - It ends with exactly one `Based on:` line.
    - It never gives calorie targets, fasting or fast weight-loss advice. An unsafe reply is replaced by the rule-based note.
    - It points health goals to a doctor or trainer.
    - It mentions Tele-MANAS 14416 when completions drop sharply.
  - **Fallback:** any failure (offline, no key, 429, refusal, unsafe text) shows the rule-based note, labelled "Written by Stride's built-in coach".
- **Server hardening:**
  - **Body:** 8 KB limit, JSON content type only, and allow-list validation.
  - **Rate limit:** 8 requests a minute per caller, in memory.
  - **Headers:** secure headers and `no-store`.
  - **Logging:** request bodies are never logged.
  - **Binding:** localhost by default.
  - **Swapping the model:** change `COACH_MODEL` in `server/app.ts`.

### Reminders

User-chosen times: morning, evening and custom reminders with day selection.

- **Chrome builds with timed notifications (Notification Triggers):** the next week of reminders is scheduled through the service worker, so they arrive even when Stride is closed.
- **Everywhere else:** an in-app clock shows a system notification while Stride is open or running in the background.
- **Always:** an in-app banner as the fallback. Settings tells the student which of these applies, in plain words.
- **Taps:** tapping a notification opens the right screen (`src/sw.ts`).

### Design

The design is documented in `DESIGN.md` (tokens, components, rules) and `PRODUCT.md` (product truth); `.impeccable/` holds the design contract.

- **Type:** Bricolage Grotesque and Figtree, self-hosted.
- **Palette:** violet for actions, sunrise orange only for progress, and a warm white page with one deep violet dawn band on Today.
- **The sunrise ring:** a sun rises over the horizon as today's three steps are done. That rise is the app's single load animation.
- **Modes and access:** light and dark themes, reduced motion respected, visible keyboard focus, and AA contrast in both themes.

### No payments

Every feature is free. `src/features/purchase/futurePurchase.ts` is a commented placeholder for a possible future one-time purchase. There is no pricing or checkout UI.

---

## Tests

- **Unit and integration (Vitest):**
  - Encryption round trip, wrong passphrase and tamper detection.
  - Streak and rest-day logic.
  - Extreme-goal guardrails.
  - Journal and mood isolation from the AI layer and server.
  - Coach note rules.
  - The server route: streaming, refusal, unsafe reply, 503 without key, size cap, bad input, rate limit and proxy trust.
  - Reminders: days, next occurrences, delivery mode.
  - Pattern learning, milestones, moderation, badges, backup, weekly drafts.
- **End to end (Playwright, mobile 390px and desktop 1440px):**
  - Under-16 block.
  - Onboarding with the guardrail blocking an extreme diet goal.
  - Three goals.
  - A private journal entry.
  - The coach note with "Based on:".
  - Tomorrow's three.
  - A check that IndexedDB holds only ciphertext, and that the entry reads back after unlocking.

---

## Skills used to build this

| Skill | Used for |
|---|---|
| `frontend-design` | Visual direction, type and palette choices, and copy rules for every screen |
| `impeccable` | Project context, PRODUCT.md, the design contract, the craft floor and app-screen mode rules. Also the design detector, a fresh-context **finish reviewer** (two review rounds, eight fixes) and the **documenter** that wrote DESIGN.md. Its direction roll (concept seed) was skipped because the brief pinned the identity. |
| `claude-api` | Model ID, streaming API, refusal-fallback parameters and error handling for `/api/coach`, taken from the skill's docs, not memory |
| `security-review` | Review of the encryption, privacy and server changes. No vulnerabilities at the reporting bar; two hardening notes applied (trusted-proxy rate limiting, localhost binding). |

Requested but not installed: `webapp-testing` (instead: Playwright, installed as a dev dependency, for end-to-end tests and screenshots, plus click-throughs in the built-in browser pane) and `product-self-knowledge` (`claude-api` covered the API facts).

---

## What's real and what's mocked

| Area | Status |
|---|---|
| Goals, milestones, daily steps, streak with rest day, guardrails | **Real** (local) |
| Journal encryption, auto-lock, search, encrypted backup | **Real** (Web Crypto) |
| Mood check-ins, low-mood support card, Year in review | **Real** (computed on the device) |
| Coach note via Claude API | **Real code.** It needs `ANTHROPIC_API_KEY`. It is tested with a fake Claude client; on the build machine (no key) only the fallback path was seen in a browser. |
| Rule-based coach: plans, adjustments, ideas, patterns, week drafts | **Real** (local rules) |
| Reminders | **Real.** Scheduled while closed only on browsers with timed notifications; otherwise while open plus banners. |
| Habits, routines with timers, focus mode, weekly review | **Real** (local) |
| Resources (33 tips) | **Real content** written for this app, labelled general information, not clinically reviewed |
| Health sync | **Mocked:** simulated steps and sleep |
| Accountability partner | **Mocked:** any `STR-XXXX` code pairs you with "Riya". The "What Riya sees" preview is your real share data. |
| Helper rooms, verified helpers, report and block | **Mocked:** seeded messages and canned replies. The self-harm, profanity and contact-sharing checks are real. |
| Payments | **None.** One commented placeholder only. |

## Before a real launch

- **Protect `/api/coach`:** it has no login, so anyone who can reach a deployed server can spend your API budget within the rate limit. Add authentication, and use a shared rate-limit store if you run more than one server.
- **Parental consent:** India's DPDP Act 2023 treats everyone under 18 as a child and requires verifiable parental consent before processing their data.
- **Reminders:** reliable reminders while the app is closed need Web Push from a backend.
- **Helper rooms:** need trained, vetted helpers, human moderation and a safeguarding policy.
- **Professional review:** have the wellbeing copy, helplines (re-check Tele-MANAS and iCall details periodically) and health resources reviewed by professionals.
- **GitHub Pages:** it has no server, so a Pages deployment always uses the rule-based coach.
