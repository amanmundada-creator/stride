// Proof photos for completed steps, and the photo streak they build.
//
// Rules: a photo can only be taken live with the camera inside Stride (no gallery), only
// for today's steps, and it's stored on this device. If the student opts in, the photo and
// the step's words go to Stride's server for a Claude check; a photo the check says doesn't
// match doesn't count. When the check can't run (offline, no server), the photo counts.
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type StepPhoto } from '../../db/schema'
import { addDays, todayKey } from '../../shared/dates'
import type { DateKey, DailyGoal } from '../../shared/types'
import { newId } from '../../shared/id'
import { parsePhotoCheck } from '../../ai/photoCheck'

export const counts = (p: Pick<StepPhoto, 'check'>) => p.check !== 'not_matched'

/** Consecutive days with at least one counting photo. Today without a photo yet doesn't break it. */
export function photoStreak(photos: Pick<StepPhoto, 'date' | 'check'>[], today: DateKey = todayKey()): { current: number; longest: number; todayDone: boolean } {
  const days = new Set(photos.filter(counts).map((p) => p.date))
  const sorted = [...days].filter((d) => d <= today).sort()
  let longest = 0
  let run = 0
  let prev: DateKey | null = null
  for (const d of sorted) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1
    longest = Math.max(longest, run)
    prev = d
  }
  const todayDone = days.has(today)
  let current = 0
  for (let d = todayDone ? today : addDays(today, -1); days.has(d); d = addDays(d, -1)) current++
  return { current, longest, todayDone }
}

export const usePhotoMeta = () => useLiveQuery(() => db.stepPhotos.toArray(), [])
/** Photos count only while their step is still ticked. */
export async function currentPhotoStreak() {
  const [photos, done] = await Promise.all([db.stepPhotos.toArray(), db.dailyGoals.toArray().then((all) => all.filter((g) => !!g.completedAt).map((g) => g.id))])
  const doneIds = new Set(done)
  return photoStreak(photos.filter((p) => doneIds.has(p.stepId)), todayKey())
}
export const usePhotoStreak = () => useLiveQuery(currentPhotoStreak, [])

async function toBase64(buf: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buf)
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}

/** Saves a proof photo for one of today's steps, marks the step done, and runs the opt-in check. */
export async function addPhoto(step: DailyGoal, jpeg: Blob, opts: { check: boolean }): Promise<string> {
  const image = await jpeg.arrayBuffer()
  const id = newId()
  // One photo per step: a retake replaces the old one.
  const old = await db.stepPhotos.where('stepId').equals(step.id).toArray()
  await db.transaction('rw', db.stepPhotos, db.photoBlobs, db.dailyGoals, async () => {
    await db.stepPhotos.bulkDelete(old.map((o) => o.id))
    await db.photoBlobs.bulkDelete(old.map((o) => o.id))
    await db.stepPhotos.add({ id, stepId: step.id, date: step.date, takenAt: Date.now(), check: opts.check ? 'checking' : 'unchecked' })
    await db.photoBlobs.add({ id, image })
    if (!step.completedAt) await db.dailyGoals.update(step.id, { completedAt: Date.now() })
  })
  if (opts.check) void runCheck(id, step.title, image)
  return id
}

async function runCheck(id: string, stepTitle: string, image: ArrayBuffer) {
  let next: Pick<StepPhoto, 'check' | 'reason'> = { check: 'unchecked', reason: 'Couldn’t reach the photo check, so this one counts.' }
  try {
    const res = await fetch('/api/photo-check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ step: stepTitle, image: await toBase64(image), mediaType: 'image/jpeg' }),
    })
    if (res.ok) {
      const r = parsePhotoCheck(await res.text())
      if (r) next = { check: r.matches ? 'matched' : 'not_matched', reason: r.reason }
    }
  } catch { /* offline: counts under the camera-only rule */ }
  await db.stepPhotos.update(id, next)
}

export async function removePhoto(id: string) {
  await db.transaction('rw', db.stepPhotos, db.photoBlobs, async () => {
    await db.stepPhotos.delete(id)
    await db.photoBlobs.delete(id)
  })
}
