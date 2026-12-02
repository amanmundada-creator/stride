// MOCK community content. Rooms, helpers and messages are invented for the
// prototype. Nothing is sent to or received from a server.
export interface Room { id: string; name: string; blurb: string }
export interface SeedMessage { author: string; helper?: boolean; text: string; minutesAgo: number }

export const ROOMS: Room[] = [
  { id: 'exams', name: 'Exam stress', blurb: 'Boards, entrance tests, and keeping your head' },
  { id: 'fitness', name: 'Getting started with fitness', blurb: 'First runs, home workouts, sore legs' },
  { id: 'sleep', name: 'Sleep and routines', blurb: 'Bedtimes, mornings, phone habits' },
  { id: 'motivation', name: 'Staying motivated', blurb: 'For the weeks when nothing feels easy' },
]

export const HELPERS = ['Ananya', 'Kabir']

export const SEED: Record<string, SeedMessage[]> = {
  exams: [
    { author: 'Ananya', helper: true, text: 'Welcome! This room is for anything exam-related. What’s on your mind this week?', minutesAgo: 600 },
    { author: 'Ishaan', text: 'Pre-boards in 3 weeks and I haven’t touched organic chem. Kind of panicking.', minutesAgo: 240 },
    { author: 'Ananya', helper: true, text: 'Three weeks is more time than it feels like. Could you pick just the five reactions that come up most and do those first? Small and specific helps the panic.', minutesAgo: 232 },
    { author: 'Meher', text: 'Same boat. I made a list of chapters and crossed off one a day. Helps me see progress.', minutesAgo: 120 },
  ],
  fitness: [
    { author: 'Kabir', helper: true, text: 'Hi all. No question is too basic here. Sore after a first run is normal; sharp pain is a reason to stop and check with a doctor.', minutesAgo: 900 },
    { author: 'Tanvi', text: 'Did my first 10 minutes of run-walk today!', minutesAgo: 180 },
    { author: 'Kabir', helper: true, text: 'That’s a proper start. Same again in two days and you’re building a habit.', minutesAgo: 170 },
  ],
  sleep: [
    { author: 'Ananya', helper: true, text: 'A steady wake-up time is the easiest place to start. What time do you usually wake up on school days?', minutesAgo: 1000 },
    { author: 'Rohan', text: 'I keep scrolling till 1am. I know I should stop but I don’t.', minutesAgo: 300 },
    { author: 'Ananya', helper: true, text: 'Super common. Charging the phone outside your room is the one change most people say actually works. Want to try it for three nights?', minutesAgo: 290 },
  ],
  motivation: [
    { author: 'Kabir', helper: true, text: 'Low-motivation weeks happen to everyone. Shrinking your steps is a smart move, not giving up.', minutesAgo: 700 },
    { author: 'Zoya', text: 'Missed 3 days of guitar. Feels pointless to restart.', minutesAgo: 200 },
    { author: 'Kabir', helper: true, text: 'Restarting is the skill. Five minutes today counts. What’s one song you actually enjoy playing?', minutesAgo: 190 },
  ],
}

/** Canned replies for the simulated helper, by room. */
export const HELPER_REPLIES: Record<string, string[]> = {
  exams: ['That sounds like a lot. What’s one small piece you could do in the next 30 minutes?', 'Thanks for sharing. Would breaking it into chapters help you see the path?'],
  fitness: ['Nice. Keep it easy enough to repeat; consistency beats intensity early on.', 'Good question. Starting slower is almost always the right call.'],
  sleep: ['Small changes add up. Which one feels easiest to try tonight?', 'That’s really common. A fixed wake-up time usually helps more than forcing an early bedtime.'],
  motivation: ['You showed up here, which already counts. What’s the smallest step that would feel okay today?', 'Low weeks pass. Make the step tiny so it can still happen.'],
}

export const CARE_REPLY = 'Thank you for telling us. You matter, and you don’t have to carry this alone. Please reach out to one of the support lines shown on your screen. They’re free, confidential and there to listen.'

/** MOCK accountability partner. */
export const MOCK_PARTNER = {
  name: 'Riya',
  streak: 9,
  goals: [
    { title: 'Run 3K by March', weekDone: 3, weekPlanned: 4 },
    { title: 'Read 12 books this year', weekDone: 4, weekPlanned: 5 },
    { title: 'Learn basic Python', weekDone: 2, weekPlanned: 3 },
  ],
}
