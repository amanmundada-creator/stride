import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../src/db/schema'
import { seedDemo } from '../src/db/demo'
import { setDailyGoals } from '../src/features/daily/dailyRepo'
import { addPhoto, currentPhotoStreak, removePhoto } from '../src/features/photos/photos'
import { todayKey, addDays } from '../src/shared/dates'

beforeEach(async () => { await seedDemo(1_000) })

describe('daily steps', () => {
  it('can stand on their own, not linked to a yearly goal', async () => {
    const day = addDays(todayKey(), 1)
    await setDailyGoals(day, [{ title: 'Clean my desk', yearlyGoalId: '' }, { title: 'Call Nani', yearlyGoalId: '' }, { title: 'Read 10 pages', yearlyGoalId: (await db.yearlyGoals.toArray())[0]!.id }])
    const rows = await db.dailyGoals.where('date').equals(day).sortBy('order')
    expect(rows.map((r) => r.yearlyGoalId === '')).toEqual([true, true, false])
    await expect(setDailyGoals(day, [{ title: '', yearlyGoalId: '' }, { title: 'a', yearlyGoalId: '' }, { title: 'b', yearlyGoalId: '' }])).rejects.toThrow()
  })
})

describe('photo proof', () => {
  it('saves on the device, ticks the step, sends nothing when the AI check is off, and builds the streak', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const today = todayKey()
    await setDailyGoals(today, [{ title: 'Revise p-block', yearlyGoalId: '' }, { title: 'b', yearlyGoalId: '' }, { title: 'c', yearlyGoalId: '' }])
    const step = (await db.dailyGoals.where('date').equals(today).sortBy('order'))[0]!
    const before = (await currentPhotoStreak()).current
    const id = await addPhoto(step, new Blob([new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3])], { type: 'image/jpeg' }), { check: false })
    expect(fetchSpy).not.toHaveBeenCalled()
    expect((await db.dailyGoals.get(step.id))!.completedAt).toBeTruthy()
    expect((await db.stepPhotos.get(id))!.check).toBe('unchecked')
    expect((await db.photoBlobs.get(id))!.image.byteLength).toBe(6)
    const after = await currentPhotoStreak()
    expect(after.todayDone).toBe(true)
    expect(after.current).toBe(before + 1)
    // A retake replaces the old photo; removing takes it out of the streak.
    const id2 = await addPhoto(step, new Blob([new Uint8Array([9])], { type: 'image/jpeg' }), { check: false })
    expect(await db.stepPhotos.where('stepId').equals(step.id).count()).toBe(1)
    await removePhoto(id2)
    expect((await currentPhotoStreak()).todayDone).toBe(false)
    fetchSpy.mockRestore()
  })
})
