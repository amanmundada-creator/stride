# Stride (prototype)

A self-improvement app for 17–18 year olds in India. You set a few goals for the year. Each evening you write a private journal entry and pick three small steps for tomorrow. A coach suggests adjustments, explains each one, and never sees the journal.

This is a **local-first prototype**. There's no backend and no login. Everything lives in the browser's IndexedDB, and the AI coach runs on the device as a rule-based engine by default.

---

## Setup

Requires Node 20+ (built and tested on Node 26).

```bash
npm install
npm run dev          # http://localhost:5190
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm test` | Unit tests (Vitest, 169 tests) |
| `npm run typecheck` | App typecheck **plus** the separate AI-boundary check |
| `npm run lint` | ESLint, including the journal/AI import rule |
| `npm run build` | Production build + service worker (installable PWA) |
| `npm run preview` | Serve the production build |

Open it at phone width (390px) or install it from the browser menu ("Install app" / "Add to Home Screen").

### Demo mode

On the welcome screen, tap **"Just looking? Explore with demo data"**. You can also use **You → Your data → Try demo mode**. Demo mode fills in 60 days of goals, steps, moods, routines, habits, focus sessions, a partner, and encrypted journal entries and weekly reviews. The demo journal passphrase is **`demo-stride`**.

- **You → Your plan → "Demo: switch to Free"** shows the premium gates.
- **You → Support → "Demo: preview the wellbeing check"** shows the low-mood card on Today.
- **Reset demo data** restores everything.

---

## Architecture

```
src/
  app/        router, layouts (tabs / flows), theme
  ui/         Button, Card, Field, Choice, Stepper, Toggle, ProgressRing, ColumnChart, icons
  db/         Dexie schema (v3), hooks, demo seed, export / delete-all
  journal/    crypto, in-memory key store, journal + weekly-review repos, editor, unlock, search
  ai/         AiCoach interface, MockCoach, LlmCoach adapter, guardrails, pattern helpers
  shared/     domain types the AI may see, date utils
  content/    resources.json (33 reads), support lines, mock community data
  features/   onboarding, goals, daily, today, streaks, reminders, mood, wellbeing,
              review, coach, resources, pricing, routines, habits, focus, weekly,
              community, badges, backup, settings
tests/        DB-level tests, the isolation suite, Phase 4 integration tests
```

**Stack:** React 19, TypeScript (strict), Vite, Tailwind v4, React Router, Dexie (IndexedDB), vite-plugin-pwa, Vitest with fake-indexeddb. Fonts are self-hosted through Fontsource, so there are no third-party requests. The app has no analytics and no network calls.

### The journal ↔ AI wall

The coach may only receive **goal data, completion data, the coach's own approved preferences, and mood scores (only if the user turns that on)**. This is enforced in four places:

1. **ESLint.** Anything under `src/ai/**` may import only from `src/ai` and `src/shared`. Importing `journal`, `db`, `features`, `app` or `ui` is an error.
2. **TypeScript.** `tsconfig.ai.json` compiles `src/ai` + `src/shared` alone with `noResolve`, so a stray import fails `npm run typecheck`.
3. **One narrow door.** `features/coach/buildCoachInput.ts` is the only code that assembles coach data. It never touches the journal, and it runs everything through `ai/minimize.ts`, which rebuilds the input field by field from an allow-list. The `LlmCoach` minimises again before sending.
4. **Tests** (`tests/isolation.test.ts`):
   - An import-graph walk from `src/ai/index.ts`.
   - A canary string in real encrypted journal entries never appears in coach input, coach outputs, or anything sent to the LLM endpoint.
   - Mood is excluded by default.
   - Smuggled fields are stripped.
   - A `@ts-expect-error` shows `CoachInput` has no place for journal data.

Weekly-review reflections are treated like the journal: they're encrypted and stored in `src/journal`.

### Encryption

- AES-GCM 256 with a key derived from the passphrase: PBKDF2-SHA256, 600,000 iterations, random 16-byte salt, fresh 12-byte IV for every write.
- The key is **non-extractable** and lives only in memory (`journal/keyStore.ts`). Reloading, pressing Lock, or inactivity (1/5/15 min, configurable) drops it.
- The passphrase is never stored. An encrypted known value (the "verifier") is used to check it.
- Stored journal records hold only `id, date, createdAt, updatedAt, iv, ciphertext`.
- Search decrypts into memory only. Nothing is indexed.
- **Forgetting the passphrase means the journal can't be recovered.** Onboarding says so plainly.

### Other notes

- **Streaks with grace.** A day counts if at least one step is done. The first missed day in each ISO week is covered automatically by a freeze. Today never counts as missed. Streak messages are tested against a list of shaming words.
- **Milestones.** 12 per goal, ramping by level and past attempts. Fitness grows at most about 10% a month and has steady months.
- **Premium gate.** `features/pricing/PremiumGate.tsx` wraps the AI plan, weekly check-in, coach ideas when planning, Year in review, and encrypted backup.

---

## Swapping the mock AI for a real LLM

The app talks to the coach only through the `AiCoach` interface (`src/ai/types.ts`):

```ts
plan(input, goalId, today)      -> GoalPlan
weekly(input, today)            -> Suggestion[]       // with title, detail, why, evidence, payload
daily(input, forDate)           -> DailySuggestion[]  // 3 ideas tied to yearly goals
weekDraft(input, weekStart)     -> DayDraft[]         // 7 days × 3 steps
```

`MockCoach` implements all four with rules. `LlmCoach` (`src/ai/llmCoach.ts`) is the real adapter. To turn it on, set an environment variable and restart:

```bash
echo 'VITE_COACH_ENDPOINT=https://your-proxy.example.com/coach' > .env.local
npm run dev
```

**Never put a provider API key in this app.** Anything shipped to the browser is readable by anyone. The adapter calls **your own proxy**, and the proxy holds the key.

What the adapter sends (a `POST` with a JSON body):

```json
{ "task": "weekly", "instructions": "<coach rules>", "input": { "goals": [], "milestones": [], "completions": [], "preferences": {} }, "today": "2026-12-02" }
```

What it expects back:

| task | response |
|---|---|
| `plan` | `{ "tips": string[] }`. The adapter takes only the wording; the numbers (steps, minutes, milestones) always come from the rule-based plan. |
| `weekly` | `Suggestion[]`. Each item is `{ title, detail, why, evidence[], payload }`, where `payload` is one of the kinds in `SuggestionPayload` |
| `daily` | `[{ yearlyGoalId, title, why }]` × 3 |

The adapter treats the model as untrusted:

- It shape-checks every reply and runs the text through `checkGoalSafety` / `isSafeCoachText`.
- It rejects increases over about 10%, unknown goal IDs, and mood-based ideas when mood isn't shared.
- On any error, timeout or refusal it **falls back to `MockCoach`**.
- `weekDraft` always uses the rule-based schedule.

### Example proxy (Node + `@anthropic-ai/sdk`)

```ts
// server/coach-proxy.ts — run on your server, never in the app.
import http from "node:http";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY (or an `ant auth login` profile)

const SHAPES: Record<string, string> = {
  plan: '{"tips": string[]}  (2-4 short, kind tips)',
  weekly: '[{"title","detail","why","evidence": string[],"payload": {...}}]  (max 4; payload kinds: raise|ease|add_step|move_reminder|avoid_day|lighter_week)',
  daily: '[{"yearlyGoalId","title","why"}]  (exactly 3, each tied to a goal in input.goals)',
};

http.createServer(async (req, res) => {
  if (req.method !== "POST") return res.writeHead(405).end();
  let body = "";
  for await (const chunk of req) body += chunk;
  try {
    const { task, instructions, input, ...extra } = JSON.parse(body);
    if (!SHAPES[task]) return res.writeHead(400).end();

    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      output_config: { effort: "medium" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default", // if the model declines, the API retries on a fallback model
      system: `${instructions}\nReply with JSON only, no prose. Shape: ${SHAPES[task]}`,
      messages: [{ role: "user", content: JSON.stringify({ task, ...extra, input }) }],
    });

    if (response.stop_reason === "refusal") return res.writeHead(502).end(); // app falls back to the rule-based coach
    const text = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    const json = JSON.parse(text); // invalid JSON throws -> 502 -> app falls back
    res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(json));
  } catch {
    res.writeHead(502).end();
  }
}).listen(8787);
```

**Before going live, add the following to the proxy:**

- **Authentication:** per-user tokens, so strangers can't spend your API credit.
- **Rate limiting.**
- **CORS** limited to your app's origin.
- **Logging rules:** the request contains goal titles and step titles, so treat it as personal data and don't log bodies.
- **Structured outputs:** for stricter replies, switch to the SDK's structured outputs (`output_config.format` with a JSON schema).

---

## What's mocked and what's real

| Area | Status |
|---|---|
| Goals, milestones, daily steps, streaks, freeze | **Real** (local) |
| Journal encryption, lock screen, search | **Real** (Web Crypto, in memory) |
| Mood check-ins, wellbeing check, Year in review | **Real** (computed on the device) |
| Reminders | **Real** in-app banners and browser notifications, **only while the app is open or in the background**. Without a push server, browsers can't fire a notification at a set time while the app is closed. |
| AI coach | **Rule-based on the device** (real logic, not a stub). The LLM adapter is real code, tested only against a fake `fetch`; it has never called a live model. |
| Safety guardrails, room moderation | **Real** rule-based checks (regex). They will miss things a trained classifier wouldn't. |
| Routines, timers, habits, focus mode, weekly review | **Real** (local) |
| Health sync | **Mocked**: fills steps and sleep with simulated numbers |
| Accountability partner | **Mocked**: any `STR-XXXX` code pairs you with a sample partner ("Riya"). The "What Riya sees" preview is your real share, built by `buildPartnerShare`. |
| Helper rooms, verified helpers, report and block | **Mocked**: seeded messages and canned helper replies. Report sends nothing. Block works locally. |
| Pricing, UPI and UPI AutoPay checkout, ₹29 trial | **Mocked**: no money moves, the UPI ID isn't stored, approval is simulated. The feature gate and cancel-AutoPay logic are real. |
| Encrypted backup and restore | **Real**: whole database, encrypted with a key from the journal passphrase |
| Export / delete everything | **Real** |
| Resources | 33 original short tips, labelled "General information", with a doctor/trainer note on health topics. Not reviewed by a clinician. |

---

## Before a real launch

These are outside the prototype's scope, but they block a launch:

- **DPDP Act 2023.** Indian law treats everyone under 18 as a child and requires *verifiable parental consent* before processing their data. Most of this audience is 17. That affects onboarding, analytics (there are none now), the coach proxy, and payments.
- **Payments for minors.** A real UPI AutoPay integration needs a licensed payment gateway, mandate handling, pre-debit notifications, and a policy for buyers under 18. The checkout currently asks under-18s to check with a parent.
- **Helper rooms.** These need real trained and vetted helpers, human moderation, a safeguarding policy, escalation paths, and data retention rules. The keyword checks are a first line only.
- **Wellbeing and safety copy.** Have it reviewed by a mental-health professional. The helplines (Tele-MANAS 14416 / 1800-891-4416, iCall 91529 87821, Mon–Sat 10 am–8 pm) were checked against official sources in December 2026 and should be re-checked periodically.
- **Health content.** The resources and guardrails should be reviewed by a doctor, dietitian or trainer.
- **Push reminders.** Reliable reminders while the app is closed need a push service (Web Push, with a small backend).
