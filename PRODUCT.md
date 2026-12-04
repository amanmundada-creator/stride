# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Students aged 17–18 in India (16 is the minimum age), typically in Class 11–12 balancing boards, entrance exams, tuition, sport and hobbies. They use Stride on their own phone, mostly in short moments: a check-off during the day and a few minutes at night before bed. Desktop use happens too, for planning and reviews.

## Product Purpose

Help a student turn three or more yearly goals into three small daily steps, keep going through bad days, and reflect privately. Success is steady consistency over months, not perfect days.

## Positioning

A goals app with a journal that is encrypted on the device and can never reach the coach or any server. The coach personalises plans using only goal and completion data, and explains every suggestion.

## Operating Context

- Nightly ritual: private journal first, then pick exactly three steps for tomorrow, each linked to a yearly goal.
- Daytime: one-tap check-off on the Today screen, reminders at chosen times, focus sessions, habits and routines.
- Sunday: weekly review with adjustments the student approves or rejects.
- Local-first: all data lives in the browser (IndexedDB). A small server exists only to relay coach requests to the Claude API.

## Capabilities and Constraints

- Onboarding with age gate, privacy intro and journal passphrase.
- Yearly goals with monthly milestones; guardrails block or soften extreme diet and weight goals.
- Streak with one rest day a week; kind, never shaming, failure messages.
- Mood check-ins and a gentle low-mood support card (Tele-MANAS 14416, iCall). Mood never reaches the coach.
- Habits, morning and evening routines, Pomodoro focus mode, Year in review computed locally, curated general-information resources.
- Mocked community: accountability partner (goal progress only) and helper rooms with verified helpers, report and block.
- No payments and no pricing or checkout UI. A future one-time purchase is only a code placeholder.
- No analytics or tracking.

## Brand Commitments

- Name: Stride (placeholder).
- Pinned by the client brief: violet and orange palette, Bricolage Grotesque and Figtree, a sunrise progress ring as the one memorable element.
- Tone: calm, modern and youthful, never childish. Kind language; failure is direction, not judgement.

## Evidence on Hand

No real users, testimonials or metrics exist. Demo data (60 days for a sample student) is synthetic and labelled as demo mode. The resources are original general-information tips, not clinically reviewed.

## Product Principles

1. Privacy is structural: journal text and mood can never reach the coach, enforced in code.
2. Consistency over perfection: rewards and copy celebrate showing up.
3. Explain every nudge: each suggestion says why, using the student's own data.
4. Small and kind: steps sized for a tired day; no shame, no pressure tactics.
5. Health safety first: no calorie targets, fasting or fast weight loss; point to a doctor, dietitian or trainer.

## Accessibility & Inclusion

Large tap targets, visible keyboard focus, WCAG AA contrast in light and dark themes, reduced motion respected. English UI with Hindi and Hinglish text supported in user content and safety checks.
