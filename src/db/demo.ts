// Demo mode: 60 days of realistic, deterministic data so every screen has something to show.
import { db, type FocusSession, type HabitLog, type Profile, type RoutineRun, type WeeklyReviewRecord } from './schema'
import { addDays, fromKey, todayKey, weekKey } from '../shared/dates'
import type { DailyGoal, GoalAnswers, GoalCategory, MoodEntry, MoodLevel, YearlyGoal } from '../shared/types'
import { createCryptoMeta, encryptText } from '../journal/crypto'
import { keyStore } from '../journal/keyStore'
import type { JournalContent, JournalRecord } from '../journal/types'
import { generateMilestones, weeklyStepsFor } from '../features/goals/milestones'
import { defaultReminders } from '../features/reminders/reminders'
import { DEFAULT_ROUTINES } from '../features/routines/routines'

export const DEMO_PASSPHRASE = 'demo-stride'
export const DEMO_DAYS = 60

function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface DemoGoalSpec {
  id: string; category: GoalCategory; title: string; answers: GoalAnswers
  steps: string[]; hour: [number, number]; weight: number; baseRate: number
}

const GOALS: DemoGoalSpec[] = [
  { id: 'demo-run', category: 'fitness', title: 'Run 5K without stopping', answers: { currentLevel: 'beginner', hoursPerWeek: 3, pastAttempts: 'tried_stopped' },
    steps: ['20 min run-walk', 'Easy 2 km jog', 'Bodyweight circuit, 15 min', 'Stretch for 10 min', 'Run 3 × 5 min'], hour: [6, 7], weight: 3, baseRate: 0.78 },
  { id: 'demo-boards', category: 'study', title: 'Score 90%+ in Class 12 boards', answers: { currentLevel: 'some', hoursPerWeek: 12, pastAttempts: 'ongoing' },
    steps: ['Physics: 1 hr on rotational motion', 'Maths past paper, section A', 'Chemistry: revise p-block', 'Maths: 20 integration problems', 'English: one letter-writing practice', 'Physics numericals, 45 min'], hour: [17, 21], weight: 4, baseRate: 0.66 },
  { id: 'demo-sleep', category: 'sleep', title: 'In bed by 11 pm', answers: { currentLevel: 'beginner', hoursPerWeek: 7, pastAttempts: 'tried_stopped' },
    steps: ['Phone charging outside room by 10:30', 'Lights out by 11', 'No reels after 10 pm'], hour: [22, 23], weight: 2, baseRate: 0.6 },
  { id: 'demo-guitar', category: 'skill', title: 'Play 5 songs on guitar', answers: { currentLevel: 'beginner', hoursPerWeek: 3, pastAttempts: 'never' },
    steps: ['Practise G–C–D changes, 20 min', 'Learn the intro to a new song', 'Strumming pattern, 15 min', 'Play one full song slowly'], hour: [18, 20], weight: 2, baseRate: 0.74 },
]

const JOURNAL: JournalContent[] = [
  { body: 'Ran without stopping for 6 minutes today. Doesn’t sound like much but last month I couldn’t do 2. Legs feel like jelly.' },
  { body: 'Physics test went okay. Rotational motion still feels like magic. Asked Sharma sir a doubt after class and he was actually nice about it.' },
  { body: 'Didn’t do much today. Felt tired since morning. Watched reels till late, which I know is the reason. Trying again tomorrow.', prompts: { drained: 'Scrolling. Group chat drama.' } },
  { body: 'Mumma made poha and we talked for a while at breakfast. Small thing but it set the day right.', prompts: { wentWell: 'Breakfast with Mumma. Finished the maths paper.' } },
  { body: 'Practised the G to C change for 20 min. Fingertips hurt. Riya said it gets better after two weeks.' },
  { body: 'Mock test result came. 71 in chemistry. I expected more. Not going to spiral about it, I know which chapters to fix.', prompts: { drained: 'Comparing marks with everyone in the class group.' } },
  { body: 'Slept at 10:50!! First time in forever. Woke up before the alarm.' },
  { body: 'Cricket in the colony after a long time. Forgot how much I like just playing without it being "exercise".' },
  { body: 'Bad day. Everything felt heavy. Wrote this just so I show up. That’s enough for today.' },
  { body: 'Revised p-block with Aditya over video call. Teaching him the trends helped me remember them better.', prompts: { wentWell: 'Study call with Aditya.' } },
  { body: 'Power cut in the evening so no studying after 7. Sat on the terrace instead. It was peaceful.' },
  { body: 'Got through the full intro of Wonderwall slowly. Played it for Didi, she laughed but in a nice way.' },
  { body: 'Exam stress is real this week. Chest feels tight when I think about the syllabus. Making a list helped a little.', prompts: { drained: 'Thinking about the whole syllabus at once.' } },
  { body: 'Took the day slower. Walked instead of ran. Still counts.' },
  { body: 'Teacher said my answer writing has improved. Holding on to that one.', prompts: { wentWell: 'Feedback on answer writing.' } },
  { body: 'Stayed up late again for no reason. Need to keep the phone outside the room. Writing it here so I actually do it.' },
  { body: 'Ran 2 km in one go! Stopped once at the gate but that’s it. Uncle at the park gave a thumbs up lol.' },
  { body: 'Family function all day. No study, no run. That’s fine. Saw cousins after months.' },
  { body: 'Maths integration is finally clicking. 18 out of 20 right.', prompts: { wentWell: 'Integration practice.' } },
  { body: 'Felt lonely in the evening. Messaged Riya and we talked for an hour. Glad I reached out.' },
  { body: 'Sunday. Planned the week, cleaned my desk, did nothing else. Kind of needed it.' },
  { body: 'Third night in a row in bed by 11. Mornings are so much easier.' },
  { body: 'Chemistry practical viva tomorrow. Nervous but prepared.' },
  { body: 'Didn’t want to run but went anyway for 10 min. Ended up doing 20.', prompts: { wentWell: 'Showed up even when I didn’t want to.' } },
  { body: 'Nani called from Ranchi. She asked about my studies and then just told stories for half an hour. Needed that.' },
  { body: 'Organic chem reactions are a maze. Made flashcards for 15 named reactions. Will test myself tomorrow on the bus.' },
  { body: 'Group chat was full of results talk again. Muted it for the evening and actually got work done.', prompts: { drained: 'Results talk.', wentWell: 'Muting the chat.' } },
  { body: 'Rain all day so no run. Did the bodyweight circuit in my room instead. Neighbours probably heard me jumping.' },
  { body: 'Barely slept, kept thinking about the physics viva. It went fine in the end. Most of the worry was for nothing.' },
  { body: 'Learnt the chords for one full song. Slow, but I can play the whole thing now.', prompts: { wentWell: 'Finished a full song!' } },
  { body: 'Tuition ran late, came home tired and snapped at Didi. Said sorry later. Need to eat something before tuition.' },
  { body: 'Cleaning day before the puja. No goals done except sleep. Home smells of phenyl and sweets.' },
  { body: 'Puja at home. Too many laddoos, very happy. Taking the day off from everything and not feeling bad about it.' },
  { body: 'Back to routine after the puja. Slow start but did two of three. Good enough.' },
  { body: 'Tried studying in the library instead of at home. Way fewer distractions. Might make it a habit on Saturdays.' },
  { body: 'Bio diagrams take forever but drawing them helps me remember. Heart and kidney done.' },
  { body: 'Felt a bit low without a clear reason. Went for a short walk at dusk. Helped a little.', prompts: { drained: 'Not sure. Just tired.' } },
  { body: 'Papa asked if I had thought about colleges. I don’t know yet and that’s okay for now. Wrote down three things I like instead.' },
  { body: 'First time running past the temple without stopping. That’s the 2 km mark. Small win.' },
  { body: 'Did a timed maths paper. Ran out of time on the last section. Next time: skip and come back.', prompts: { wentWell: 'Finished section A fast.' } },
  { body: 'Quiet day. Studied, practised, slept on time. Boring in the best way.' },
  { body: 'Riya and I made a pact to keep phones out of our rooms after 10:30. Day one done.' },
]

/** Wipes the database and fills it with 60 days of demo data. Leaves the journal unlocked. */
export async function seedDemo(iterations?: number) {
  const rand = mulberry32(17)
  const today = todayKey()
  const start = addDays(today, -(DEMO_DAYS - 1))
  const nowHour = new Date().getHours()

  const { key, meta } = await createCryptoMeta(DEMO_PASSPHRASE, iterations)

  const profile: Profile = {
    id: 'me', name: 'Aarav', age: 17, createdAt: fromKey(start).getTime(), onboarded: true, demo: true,
    aiMayReadMood: false, lockAfterMinutes: 5, reminders: defaultReminders(), cryptoMeta: meta,
    subscription: { plan: 'yearly', method: 'upi_autopay', startedAt: fromKey(start).getTime(), renewsAt: fromKey(start).getTime() + 365 * 86_400_000, autopay: true },
    inviteCode: 'STR-AR7K',
    partner: { name: 'Riya', code: 'STR-RY4M', connectedAt: fromKey(addDays(start, 10)).getTime() },
  }

  const goals: YearlyGoal[] = GOALS.map((g) => ({
    id: g.id, category: g.category, title: g.title, answers: g.answers,
    weeklySteps: weeklyStepsFor(g.category, g.answers), startDate: start, createdAt: fromKey(start).getTime(),
  }))
  const milestones = GOALS.flatMap((g) => generateMilestones(g.id, g.category, g.answers, start))

  const pickGoal = () => {
    const total = GOALS.reduce((s, g) => s + g.weight, 0)
    let r = rand() * total
    for (const g of GOALS) { if ((r -= g.weight) <= 0) return g }
    return GOALS[0]!
  }

  // Days with nothing done, to exercise the freeze and a kind reset.
  const offDays = new Set([DEMO_DAYS - 41, DEMO_DAYS - 28, DEMO_DAYS - 27, DEMO_DAYS - 12].map((i) => addDays(start, i)))
  const roughPatch = (i: number) => i >= DEMO_DAYS - 34 && i <= DEMO_DAYS - 26 // exam-stress stretch

  const daily: DailyGoal[] = []
  const moods: MoodEntry[] = []
  for (let i = 0; i < DEMO_DAYS; i++) {
    const date = addDays(start, i)
    const dow = fromKey(date).getDay()
    const weekend = dow === 0 || dow === 6
    const chosen: DemoGoalSpec[] = []
    while (chosen.length < 3) {
      const g = pickGoal()
      if (chosen.filter((c) => c.id === g.id).length < (g.category === 'study' ? 2 : 1)) chosen.push(g)
    }
    let doneToday = 0
    chosen.forEach((g, order) => {
      let p = g.baseRate - (weekend ? 0.12 : 0) - (roughPatch(i) ? 0.35 : 0) + Math.min(0.12, i * 0.002)
      if (g.category === 'study' && weekend) p -= 0.1
      const isToday = date === today
      let done = !offDays.has(date) && rand() < p
      if (isToday) done = order === 0 && nowHour >= 8 // one done so far today
      const [h0, h1] = g.hour
      const at = new Date(fromKey(date))
      at.setHours(h0 + Math.floor(rand() * (h1 - h0 + 1)), Math.floor(rand() * 60))
      if (done) doneToday++
      daily.push({
        id: `demo-d-${i}-${order}`, date, order, yearlyGoalId: g.id, source: 'user',
        title: g.steps[Math.floor(rand() * g.steps.length)]!,
        completedAt: done ? at.getTime() : undefined,
      })
    })
    if (date !== today || nowHour >= 9) {
      const base = 2.4 + doneToday * 0.55 + (weekend ? 0.3 : 0) - (roughPatch(i) ? 1.1 : 0) + (rand() - 0.5) * 1.4
      if (rand() > 0.08) moods.push({ id: `demo-m-${i}`, date, level: Math.max(1, Math.min(5, Math.round(base))) as MoodLevel, at: fromKey(date).getTime() + 21 * 3600_000 })
    }
  }

  // ~45 journal entries spread over the 60 days, encrypted like real ones.
  const journal: JournalRecord[] = []
  let j = 0
  for (let i = 0; i < DEMO_DAYS - 1; i++) {
    if (rand() < 0.25) continue
    const date = addDays(start, i)
    const content = JOURNAL[j++ % JOURNAL.length]!
    const sealed = await encryptText(key, JSON.stringify(content))
    const t = fromKey(date).getTime() + 22 * 3600_000
    journal.push({ id: `demo-j-${i}`, date, createdAt: t, updatedAt: t, iv: sealed.iv, ciphertext: sealed.ciphertext })
  }

  // Routines, habits, focus sessions and weekly reviews.
  const routines = [{ id: 'morning' as const, items: DEFAULT_ROUTINES.morning() }, { id: 'evening' as const, items: DEFAULT_ROUTINES.evening() }]
  const runs: RoutineRun[] = []
  const habits: HabitLog[] = []
  const focus: FocusSession[] = []
  for (let i = 0; i < DEMO_DAYS; i++) {
    const date = addDays(start, i)
    const isToday = date === today
    for (const r of routines) {
      const p = r.id === 'morning' ? 0.62 : 0.45
      if (isToday && (r.id === 'evening' || nowHour < 9)) continue
      if (rand() < p + 0.15) {
        const full = rand() < p
        const ids = full ? r.items.map((it) => it.id) : r.items.slice(0, 2 + Math.floor(rand() * 2)).map((it) => it.id)
        runs.push({ id: `${r.id}:${date}`, date, kind: r.id, doneItemIds: ids, completedAt: full ? fromKey(date).getTime() + (r.id === 'morning' ? 7 : 22) * 3600_000 : undefined })
      }
    }
    if (rand() < 0.8 && !(isToday && nowHour < 10)) {
      habits.push({ id: `water:${date}`, habit: 'water', date, value: 3 + Math.floor(rand() * 7), source: 'manual' })
      habits.push({ id: `sleep:${date}`, habit: 'sleep', date, value: Math.round((6 + rand() * 2.8) * 2) / 2, source: 'manual' })
      habits.push({ id: `screen:${date}`, habit: 'screen', date, value: Math.round((2 + rand() * 4) * 2) / 2, source: 'manual' })
      if (rand() < 0.7) habits.push({ id: `steps:${date}`, habit: 'steps', date, value: Math.round((2500 + rand() * 8000) / 100) * 100, source: rand() < 0.5 ? 'health_mock' : 'manual' })
      habits.push({ id: `no_sugar:${date}`, habit: 'no_sugar', date, value: rand() < 0.55 ? 1 : 0, source: 'manual' })
    }
    if (!isToday && rand() < 0.42) {
      const study = daily.find((d) => d.date === date && d.yearlyGoalId === 'demo-boards')
      focus.push({ id: `demo-f-${i}`, date, minutes: rand() < 0.7 ? 25 : 45, dailyGoalId: study?.id, at: fromKey(date).getTime() + 18 * 3600_000 })
    }
  }
  const REVIEWS = [
    { worked: 'Running before school. Mornings are quieter.', change: 'Stop studying in bed, it turns into scrolling.' },
    { worked: 'Library on Saturday was great for maths.', change: 'Plan lighter on tuition days.' },
    { worked: 'Phone outside the room 4 nights out of 7.', change: 'Start chemistry earlier in the week.' },
    { worked: 'Guitar every evening for 15 min, even short sessions.', change: 'Sleep earlier before tests.' },
    { worked: 'Breaking big chapters into small steps.', change: 'Be kinder to myself on off days.' },
    { worked: 'Walk with Riya on Sunday.', change: 'Fewer steps on busy days, not zero.' },
  ]
  const reviews: WeeklyReviewRecord[] = []
  for (let w = 1; w <= REVIEWS.length; w++) {
    const sunday = addDays(today, -((fromKey(today).getDay() + 7) % 7) - 7 * (w - 1))
    if (sunday < start || sunday >= today) continue
    const sealed = await encryptText(key, JSON.stringify(REVIEWS[w - 1]))
    const t = fromKey(sunday).getTime() + 19 * 3600_000
    reviews.push({ id: weekKey(sunday), weekKey: weekKey(sunday), createdAt: t, updatedAt: t, iv: sealed.iv, ciphertext: sealed.ciphertext })
  }

  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()))
    await db.profile.put(profile)
    await db.yearlyGoals.bulkAdd(goals)
    await db.milestones.bulkAdd(milestones)
    await db.dailyGoals.bulkAdd(daily)
    await db.moods.bulkAdd(moods)
    await db.journalEntries.bulkAdd(journal)
    await db.routines.bulkPut(routines)
    await db.routineRuns.bulkAdd(runs)
    await db.habitLogs.bulkAdd(habits)
    await db.focusSessions.bulkAdd(focus)
    await db.weeklyReviews.bulkAdd(reviews)
  })
  keyStore.set(key)
}
