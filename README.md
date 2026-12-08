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
| `npm test` | Unit and integration tests (Vitest, 226 tests) |
| `npm run test:e2e` | End-to-end tests (Playwright, mobile and desktop): onboarding → journal → plan, and test mode from consent to share |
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

## Daily steps, the coach chat, photo proof and rewards

### Daily steps you can change

- Today's three can be changed any time from **Today → Change**.
- A step doesn't have to belong to a yearly goal: pick **Just for today** when planning. In the data this is `yearlyGoalId: ""`. Per-goal progress, coach summaries and weekly stats only count linked steps; totals and streaks count every step.

### Ask your coach (AI chat)

Students pay once before they get the app, so there is no paywall inside it. The AI coach is on for everyone, and a switch in **You → Coach** turns it off; the built-in, rule-based coach then does everything on the device.

- **Where:** "Ask your coach" on Today, or `/coach/chat`.
- **What Claude sees:** the student's typed messages and the coach's earlier replies (last 12 turns, 600 characters per message), plus the same `CoachSummary` the coach notes use (goal titles and categories, 14-day step counts, streak). Never the journal, reflections or mood.
- **Safety:**
  - The chat has the same rules as the notes (no calorie or weight-loss targets, doctor or trainer for health, no shaming).
  - Every reply passes `isSafeCoachText`.
  - A self-harm or crisis message is answered with Tele-MANAS (14416), 112 and a link to Support. This happens on the device before anything is sent, and the server checks again without calling the model.
- **Where it's kept:** the conversation lives only in this browser (`localStorage`, cleared by "Delete everything" or the chat's Clear button).
- **Offline, or GitHub Pages:** the chat says the AI coach can't be reached. Nothing breaks.

### Photo proof and the photo streak

- **Taking a photo:** tap the camera on one of today's steps. The photo is taken **live in Stride with the camera** (`getUserMedia`). There is no gallery or file upload, so old or downloaded pictures can't be used. It's resized to 1024px, saved as a JPEG on the device, and the step is ticked. A retake replaces it.
- **Optional AI check (both modes, as chosen):** with **You → Coach → Check my step photos with AI** on (off by default), the photo and that step's words go to `POST /api/photo-check`. Claude decides whether the photo plausibly shows the step (structured JSON output). A photo that doesn't match is ringed red, shows the reason, and doesn't count. If the check can't run (offline, no server, no key), the photo counts under the camera-only rule. The server stores nothing and never logs bodies.
- **Photo streak:** consecutive days with at least one counting photo on a step that is still ticked. Today without a photo doesn't break it until the day ends. It shows as a chip in Today's dawn band.
- **Rewards (You → Rewards, `/rewards`):** unlocked by the **longest** photo streak, so a missed day never takes one away. All on the device, no money involved.

| Streak | Reward |
|---|---|
| 3 days | First flame badge |
| 7 days | Monsoon sky for the sunrise ring |
| 14 days | Two weeks of proof badge |
| 30 days | Golden hour sky |
| 60 days | Aurora sky |
| 100 days | Midnight sun sky |

Each reward sky keeps the ring's count at 4.5:1 contrast or better and the sun at 3:1. Photos are stored in two Dexie tables: `stepPhotos` (details) and `photoBlobs` (the image bytes, so lists stay light). They are included in the encrypted backup.

---

## Test mode (the Sean Ellis product-market-fit test)

Stride can run a one-week test with real students. It answers one question: would they be **very disappointed** if they could no longer use Stride? If 40% or more say yes, that's the usual sign of product-market fit.

### What a tester sees

1. **Consent, on first launch** (and once on installs that existed before test mode). The screen says what's counted, what's never collected, and asks under-18s to decide with a parent or guardian. The choices are **I agree** or **Not now, use without test mode**. Nothing is counted before "I agree", and the test starts that day.
2. **A tester ID** such as `T-4F9K2Q`. It's random, linked to nothing, and shown again in You → Test mode.
3. **The app as normal.** In the background, a few counts are kept on the device.
4. **Day 7:** a card on Today asks for the survey. It shows once: it goes away when the survey is answered or the tester taps "Not now". The survey is always reachable from You → Test mode → **Finish my test**, and can be retaken; answering again replaces the earlier answers and the retake is counted.
5. **Share my test summary** (after the survey, or from You → Test mode). It shows a readable preview of exactly what's in the summary, then **Copy summary** or **Download file** (JSON). The note reads: "You choose whether to send this. It doesn't include anything you wrote in your journal or goals."

Testers can turn test mode off in You → Test mode at any time. That stops counting and deletes the counts from the device.

### How to run a test

1. Deploy the app (for example GitHub Pages) and send testers the link. Ask them to add it to their home screen.
2. A week later, testers tap "Finish my test", answer the survey, then copy or download their summary.
3. Testers send the summary to you however suits them, for example pasted into WhatsApp or email, or the file attached. Stride never sends anything itself.

**Developer fast-forward (to test day 7 without waiting):** in `npm run dev` only, a small **DEV** button sits at the bottom right. "+6 days" moves "today" forward so the day-7 card appears; "Reset" goes back. It's gated on Vite's `DEV` flag: a production build doesn't include the panel at all, and the clock offset is never read there.

### What's counted, exactly

Everything lives in one Dexie table (`testStats`). It is written only by `src/features/testmode/testStats.ts`, whose recorders accept only a date, a random step ID, a boolean, or nothing.

| Summary field | Meaning |
|---|---|
| `testerId`, `appVersion`, `startDate`, `generatedOn` | Who (anonymously), which build, when the test started, when the summary was made |
| `daysSinceStart` | Days since consent (day 1 = consent day, so day 7 shows 6) |
| `daysOpened`, `daysOpenedUnprompted`, `daysOpenedFromReminder` | Distinct days Stride was opened. Opening from a reminder notification tap is *prompted*; every other open is *unprompted*. |
| `daysWithGoalDone` | Days with at least one daily step done |
| `goalsSet`, `goalsDone`, `completionRate` | Daily steps set (3 per planned day; editing a day doesn't count twice), steps done (unticking takes it back), done ÷ set |
| `journalEntries` | Days with a saved journal entry: the count only |
| `coachQuestions` | Coach interactions the tester started: opening a coach adjustment from Today, approving or skipping an adjustment, using a coach idea while planning, and opening a "Why am I seeing this?" |
| `longestStreak`, `currentStreak` | Streaks during the test, with the app's usual rest-day grace |
| `onboardingCompleted` | Finished setup (installs that join later count as finished) |
| `survey` | The disappointment answer (very / somewhat / not), four optional text answers as typed (500 characters max each), and the retake count |

**Never in the summary, an export, a log or a network request:** journal text, mood values, goal text and daily step text. Names, phone numbers and emails are never collected by test mode. The survey asks testers not to type them. The first name or nickname from onboarding stays on the device and isn't part of the summary.

How that is enforced:

- **Types:** `TestStats` has no field that could hold any of that text.
- **Allow-list builder:** `buildSummary()` builds the summary field by field from `TestStats` only. On the dashboard side, `parseSummary()` drops anything extra in a pasted file.
- **Tests:** `tests/testmode.test.ts` runs the real app paths with canary strings in a goal, three daily steps, a journal entry and a mood. It then checks that none of it reaches the summary, the readable preview or the stored stats, and that the summary's keys are exactly the allow-list. The end-to-end test also checks that no request leaves the app's own origin.

The passphrase-encrypted backup (You → Your data) includes test progress, so a tester can move phones mid-test. The screen warns that a backup is not a summary and shouldn't be sent to anyone. Loading demo data keeps the consent decision, and demo data is never counted.

### Reading the results: `results.html`

Open `/results.html` on the deployed site (or `http://localhost:5190/results.html` in development). It isn't linked from the app. It runs entirely in that browser tab: summaries are parsed in memory and nothing is uploaded or saved.

- **Add summaries:** paste one or many (any surrounding message text is ignored), or open several `.json` files at once. If the same tester sends twice, the newest summary counts. Items that aren't valid Stride summaries are skipped and counted.
- **Headline:** the share of survey answers that are "very disappointed", against the 40% benchmark, with how many more would reach it. Testers who haven't answered are left out of the percentage.
- **The split:** very / somewhat / not, as one segmented bar.
- **Key numbers and averages per tester:** days opened, unprompted opens, days with a step done, completion rate, journal entries, coach interactions, longest streak.
- **What "very disappointed" testers do differently:** the same averages for that group against everyone else who answered.
- **Every tester:** a table with one row per tester.
- **What testers wrote:** answers grouped by question, with "very disappointed" first.
- **Export CSV:** one row per tester. Answers starting with `=`, `+`, `-` or `@` are prefixed with `'` so spreadsheets don't run them as formulas, and cells with commas, semicolons or quotes are quoted.
- **Show sample data:** ten made-up testers, clearly labelled, for demos before real data arrives.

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

### Server routes

| Route | Sends to Claude | Limits |
|---|---|---|
| `POST /api/coach` | Coach summary (goal titles, step counts, streak) | 8 KB, allow-list, rate limit |
| `POST /api/coach/chat` | Coach summary plus the student's chat messages | 24 KB, 12 turns, 600 chars per message, crisis short-circuit |
| `POST /api/photo-check` | One JPEG plus that step's words (only when the student opted in) | 1 MB, JPEG only, base64 checked, structured output |

All three share one rate limiter (8 requests a minute per caller), secure headers and `no-store`, and none of them logs request bodies. All use `claude-opus-5-5` with server-side refusal fallbacks (`fallbacks: "default"`).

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
- **Test mode (`tests/testmode.test.ts`):** summary privacy with canaries, nothing counted before consent, open/step/journal/coach counters, streaks, survey timing (day 7, once only, retakes), backup round trip including test progress, and dashboard maths (4 of 10 is 40%, an empty dataset doesn't crash, pasted text parsing, CSV escaping).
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
| `impeccable` (test mode round) | The design detector on every changed screen (one off-scale radius, fixed), a fresh-context finish review (seven fixes applied: the Welcome ring no longer uses up Today's sunrise, no kicker labels, orange kept for progress only, band colour only on Today and Welcome, Figtree on the journal lock, day-7 card placement, radius tokens everywhere), and the documenter, which updated DESIGN.md |
| `claude-api` | Model ID, streaming API, refusal-fallback parameters and error handling for `/api/coach`, taken from the skill's docs, not memory |
| `security-review` | Review of the encryption, privacy and server changes. No vulnerabilities at the reporting bar; two hardening notes applied (trusted-proxy rate limiting, localhost binding). Run again on test mode: the stats module, summary builder, dashboard parsing and CSV export, the dev clock and the service-worker change. |
| `emil-design-eng`, `animate` | Motion decisions: one session load entrance (the sunrise), the about-400ms goal-completion moment, 160ms tab crossfade, 280ms sheets, transitions rather than keyframes for anything tapped twice, reduced motion keeps fades and drops movement |
| `mobile-native` | Phone platform details: tap delay, long-press selection on controls only, overscroll, safe areas, one theme colour per scheme, 16px inputs |
| `dataviz` | The results dashboard: form choice (hero figure, meter with benchmark, tall segmented bar, emphasis comparison), and the chart colours, checked with its palette validator in light and dark |

The screenshot review loop (390, 768 and 1280px, light and dark, for every screen) used Playwright scripts. Before and after shots are in `.impeccable/review/` (gitignored).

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
| Payments | **None in the app.** Students pay once before they get the app; there is no paywall or checkout inside it. |
| AI coach chat and photo check | **Real code.** Need `ANTHROPIC_API_KEY` and the server; tested with a fake Claude client. On the build machine (no key) the chat showed its offline reply, and screenshots used canned replies. |
| Camera-only photo proof, photo streak, rewards | **Real** (local). The live camera was tested with Chromium's fake camera, not a phone. |

## Before a real launch

- **Protect `/api/coach`:** it has no login, so anyone who can reach a deployed server can spend your API budget within the rate limit. Add authentication, and use a shared rate-limit store if you run more than one server.
- **Parental consent:** India's DPDP Act 2023 treats everyone under 18 as a child and requires verifiable parental consent before processing their data.
- **Reminders:** reliable reminders while the app is closed need Web Push from a backend.
- **Helper rooms:** need trained, vetted helpers, human moderation and a safeguarding policy.
- **Professional review:** have the wellbeing copy, helplines (re-check Tele-MANAS and iCall details periodically) and health resources reviewed by professionals.
- **GitHub Pages:** it has no server, so a Pages deployment always uses the rule-based coach, the chat shows its offline reply, and photo checks are skipped (photos still count under the camera-only rule).
- **Photos of students:** if the AI photo check is used, photos of minors (and anyone else in frame) go to your server and to Anthropic. Get parental consent that covers it, and keep the server's no-logging rule.
