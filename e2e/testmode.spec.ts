import { expect, test } from '@playwright/test'

// Consent → tester ID → (dev clock to day 7) → day 7 card → survey → share.
// Also checks that nothing leaves the browser except requests to the app's own origin.
test('test mode: consent to survey to share, with nothing sent anywhere', async ({ page, context, baseURL, browserName }) => {
  const foreign: string[] = []
  page.on('request', (r) => { if (!r.url().startsWith(baseURL!) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) foreign.push(r.url()) })
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])

  await page.goto('/welcome')
  await expect(page.getByRole('heading', { name: /help us find out/i })).toBeVisible()
  await expect(page.getByText('What you write in your journal')).toBeVisible()
  await expect(page.getByText(/Under 18\?/)).toBeVisible()
  await page.getByRole('button', { name: 'I agree' }).click()
  const id = (await page.getByLabel(/^Tester ID/).textContent())!
  expect(id).toMatch(/^T-[A-Z0-9]{6}$/)
  await page.getByRole('button', { name: 'Continue' }).click()

  await page.getByRole('button', { name: /explore with demo data/i }).click()
  await page.waitForURL('**/')
  await expect(page.getByText('Day 7. Tell us how the week went?')).toHaveCount(0)

  // Developer fast-forward (dev server only) to day 7.
  await page.evaluate(() => localStorage.setItem('stride.dev.dayOffset', '6'))
  await page.reload()
  await expect(page.getByText('Day 7. Tell us how the week went?')).toBeVisible()
  await page.getByRole('link', { name: 'Answer the survey' }).click()

  await expect(page.getByText('Question 1 of 5')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Next' })).toBeDisabled()
  await page.getByLabel('Very disappointed').check()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('textbox').fill('Students with boards coming up')
  await page.getByRole('button', { name: 'Next' }).click()
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Skip this one' }).click()
  await expect(page.getByRole('heading', { name: 'Thank you. Really.' })).toBeVisible()

  // Shown only once: back on Today the card is gone.
  await page.goto('/')
  await expect(page.getByText('Day 7. Tell us how the week went?')).toHaveCount(0)

  await page.goto('/test/share')
  await expect(page.getByText('You choose whether to send this.')).toBeVisible()
  await expect(page.getByText(id, { exact: true })).toBeVisible()
  await page.getByText('Show the exact file').click()
  const json = JSON.parse((await page.locator('pre').textContent())!)
  expect(json.testerId).toBe(id)
  expect(json.survey.disappointment).toBe('very')
  expect(json.survey.whoBenefits).toBe('Students with boards coming up')
  const text = JSON.stringify(json)
  expect(text).not.toMatch(/journal text|mood|Aarav|chemistry|p-block/i)

  if (browserName === 'chromium') {
    await page.getByRole('button', { name: 'Copy summary' }).click()
    await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
    expect(JSON.parse(await page.evaluate(() => navigator.clipboard.readText())).testerId).toBe(id)
  }
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download file' }).click()
  expect((await download).suggestedFilename()).toBe(`stride-summary-${id}.json`)

  // The coach note is the only server call the app makes, and it goes to its own origin.
  expect(foreign).toEqual([])
})
