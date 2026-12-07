import { expect, test, type Page } from '@playwright/test'

const PASSPHRASE = 'mango lassi on rainy days' // test value for this app only
const JOURNAL_TEXT = 'E2E-JOURNAL-CANARY Finished the chemistry chapter and went for a short walk.'

async function addGoal(page: Page, category: RegExp, title: string) {
  await page.getByRole('button', { name: /add a goal|^goal \d/i }).first().click()
  await page.getByRole('button', { name: category }).click()
  await page.getByLabel('Your goal for the year').fill(title)
  await page.getByRole('radio', { name: 'Just starting' }).check({ force: true })
  await page.getByRole('radio', { name: /no, this is new/i }).check({ force: true })
  await page.getByRole('button', { name: 'See my plan' }).click()
  await expect(page.getByRole('heading', { name: title })).toBeVisible()
  await page.getByRole('button', { name: 'Save goal' }).click()
  await expect(page.getByText(title)).toBeVisible()
}

test('blocks students under 16 kindly', async ({ page }) => {
  await page.goto('/welcome')
  await page.getByRole('button', { name: 'Not now, use without test mode' }).click()
  await page.getByLabel('What should we call you?').fill('Riya')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByLabel('Age').fill('15')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { name: /isn.t open to you just yet/i })).toBeVisible()
})

test('onboarding, then a private journal entry, then tomorrow’s three', async ({ page }) => {
  // Test mode consent comes first; joining here means the rest of this test also runs the counters.
  await page.goto('/welcome')
  await page.getByRole('button', { name: 'I agree' }).click()
  await expect(page.getByText('Your tester ID')).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  // Onboarding
  await page.getByLabel('What should we call you?').fill('Meera')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByLabel('Age').fill('17')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { name: 'Your journal is yours alone' })).toBeVisible()
  await page.getByRole('button', { name: 'Set my passphrase' }).click()
  await page.getByLabel('Passphrase', { exact: true }).fill(PASSPHRASE)
  await page.getByLabel('Type it again').fill(PASSPHRASE)
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Save passphrase' }).click()
  await expect(page.getByRole('heading', { name: 'Your goals for the year' })).toBeVisible({ timeout: 15_000 })

  // The guardrail stops an extreme diet goal before it can be saved.
  await page.getByRole('button', { name: /^goal 1/i }).click()
  await page.getByRole('button', { name: /^Food habits/ }).click()
  await page.getByLabel('Your goal for the year').fill('Eat 800 calories a day')
  await expect(page.getByText(/can.t help with this one/i)).toBeVisible()
  await expect(page.getByRole('button', { name: 'See my plan' })).toBeDisabled()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Cancel' }).click()

  await addGoal(page, /^Study/, 'Score 90% in boards')
  await addGoal(page, /^Fitness/, 'Run 5K without stopping')
  await addGoal(page, /^Skill/, 'Play 5 songs on guitar')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'In-app reminders only' }).click()

  // Today
  await expect(page.getByRole('heading', { name: /meera/i })).toBeVisible()
  await expect(page.getByRole('img', { name: /0 of 3 steps done today/i }).first()).toBeAttached()

  // Journal first, then plan tomorrow
  await page.getByRole('link', { name: /journal, then plan tomorrow/i }).click()
  await expect(page.getByText('Only you can read this.').first()).toBeVisible()
  await page.getByRole('radio', { name: 'Good' }).click()
  await page.getByLabel('How was today?').fill(JOURNAL_TEXT)
  await page.getByRole('button', { name: 'Save and plan tomorrow' }).click()

  await expect(page.getByRole('heading', { name: 'Tomorrow’s three' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Your coach on tomorrow' })).toBeVisible()
  await expect(page.getByText(/^Based on:/)).toBeVisible({ timeout: 15_000 })
  await page.getByLabel('Step 1', { exact: true }).fill('1 hour on organic chemistry')
  await page.getByLabel('Step 2', { exact: true }).fill('20 min run-walk')
  await page.getByLabel('Step 3', { exact: true }).fill('Chord changes, 15 min')
  await page.getByRole('button', { name: 'Set these three' }).click()
  await expect(page.getByRole('heading', { name: 'Tomorrow’s three are set.' })).toBeVisible()
  await page.getByRole('button', { name: 'Back to Today' }).click()
  await expect(page.getByText('Tomorrow’s three are set')).toBeVisible()

  // The journal entry is stored encrypted: no plaintext anywhere in IndexedDB.
  const stored = await page.evaluate(() => new Promise<{ count: number; keys: string[]; leaked: boolean }>((resolve) => {
    const open = indexedDB.open('stride')
    open.onsuccess = () => {
      const q = open.result.transaction('journalEntries').objectStore('journalEntries').getAll()
      q.onsuccess = () => {
        const recs = q.result as Record<string, unknown>[]
        const dump = recs.map((r) => JSON.stringify(r) + new TextDecoder().decode(r.ciphertext as ArrayBuffer)).join('')
        resolve({ count: recs.length, keys: Object.keys(recs[0] ?? {}).sort(), leaked: dump.includes('E2E-JOURNAL-CANARY') || dump.includes('chemistry chapter') })
      }
    }
  }))
  expect(stored.count).toBe(1)
  expect(stored.keys).toEqual(['ciphertext', 'createdAt', 'date', 'id', 'iv', 'updatedAt'])
  expect(stored.leaked).toBe(false)

  // And it reads back after unlocking.
  await page.goto('/journal')
  await page.getByLabel('Passphrase').fill(PASSPHRASE)
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page.getByText(/Finished the chemistry chapter/)).toBeVisible({ timeout: 15_000 })
})
