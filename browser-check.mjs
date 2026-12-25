import { chromium } from 'playwright-core'
import { app } from './server.mjs'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const server = app('').listen(0, '::1')
await once(server, 'listening')
const base =
  process.env.CAMPUS_TEST_URL || 'http://[::1]:' + server.address().port
let browser
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const p = await browser.newPage({
    viewport: { width: 1440, height: 1060 },
    locale: 'en-US',
  })
  const errors = []
  await p.addInitScript({ path: 'node_modules/axe-core/axe.min.js' })
  const audit = async () => {
    await p.evaluate(() =>
      Promise.all(document.getAnimations().map((a) => a.finished)),
    )
    const issues = await p.evaluate(async () =>
      (
        await axe.run({
          runOnly: {
            type: 'tag',
            values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
          },
        })
      ).violations.map((v) => [
        v.id,
        v.nodes[0].target,
        v.nodes[0].failureSummary,
      ]),
    )
    if (issues.length) console.log(p.url(), issues)
    return issues.length
  }
  let violations = 0
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error(m.text())
    }
  })
  p.setDefaultTimeout(process.env.CAMPUS_TEST_URL ? 25000 : 5000)
  const goto = async (k) => {
    await p.goto(base + '/#' + k)
    await p.locator('main h1').waitFor()
  }
  const click = async (name) =>
    p.getByRole('button', { name, exact: true }).click()
  const has = async (s) => p.getByText(s, { exact: false }).first().waitFor()
  const field = (k, v) => p.locator('[name="' + k + '"]').fill(v)
  await mkdir('screenshots', { recursive: true })
  const shot = async (name) => {
    if (process.env.CAMPUS_TEST_URL) return
    await p.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(document.getAnimations().map((a) => a.finished))
    })
    await p.screenshot({
      path: 'screenshots/' + name + '.png',
      animations: 'disabled',
      fullPage: true,
    })
  }
  await goto('dashboard')
  await p.waitForLoadState('load')
  console.log(
    'Cold navigation ms',
    await p.evaluate(
      () => performance.getEntriesByType('navigation')[0].loadEventEnd,
    ),
  )
  await shot('desktop')
  violations += await audit()
  await goto('center')
  await shot('action-center')
  const download = p.waitForEvent('download')
  await click('Export calendar')
  assert.equal((await download).suggestedFilename(), 'campus-demo.ics')
  await goto('dashboard')
  await p.keyboard.press('Control+k')
  await field('find', 'festival')
  await has('No matching tools')
  await p.keyboard.press('Escape')
  await click('Notifications')
  await p.keyboard.press('Escape')
  await p.getByRole('button', { name: /TechFest/ }).click()
  await has('robotics')
  await p.keyboard.press('Escape')
  await goto('assistant')
  await click('बस कब चलती है?')
  await has('मुफ़्त')
  const ask = async (q) => {
    await p.locator('#ask input').fill(q)
    await click('Send question')
  }
  await ask('Library hours?')
  await has('11 PM')
  await ask('Where?')
  await has('beside Central Lawn')
  await ask('Astronomy lab?')
  await has('don’t have')
  console.log('Navigation, events and assistant OK')
  await goto('reader')
  const upload = (name, buffer) =>
    p
      .locator('#pdf')
      .setInputFiles({ name, mimeType: 'application/pdf', buffer })
  await upload('bad.pdf', Buffer.from('bad'))
  await has('Cannot read PDF')
  await upload(
    'notice.pdf',
    await (async () => {
      const fixture = await browser.newPage()
      await fixture.setContent(
        '<p>Urgent. Only final year students are eligible. Apply by 15 January 2099 at Room 5.</p>',
      )
      const pdf = await fixture.pdf()
      await fixture.close()
      return pdf
    })(),
  )
  await has('Text imported')
  await click('Analyze notice')
  await has('Deadline · 15 January 2099')
  await click('Save to Action Center')
  await has('Saved to Action Center')
  await field('notice', 'आवेदन 15 जनवरी 2099 तक जमा करें।')
  await click('Analyze notice')
  await has('Deadline · 15 जनवरी')
  await field('notice', 'Submit by 31 February 2099.')
  await click('Analyze notice')
  await has('Verify date')
  console.log('PDF, notice and date validation OK')
  await goto('center')
  await has('Room 5')
  await field('title', 'Return books')
  await field('day', '2099-01-10')
  await click('Add reminder')
  await p.reload()
  await has('Return books')
  const row = p.locator('article').filter({ hasText: 'Return books' })
  await row.getByText('Done').click()
  await row.getByText('Undo').click()
  await row.getByText('Remove').click()
  await goto('lost')
  await click('Add item')
  await p.locator('select[name=type]').last().selectOption('Lost')
  await field('nameText', 'Black earbuds')
  await field('place', 'Library')
  await field('detail', 'Small black case')
  await click('Post demo item')
  await has('Possible match')
  await field('q', 'wireless')
  await p.locator('main select[name=type]').selectOption('Found')
  await click('Claim item')
  await field('proof', 'fake@example.org')
  await click('Submit demo claim')
  await has('remove contact')
  await field('proof', 'Small orange sticker')
  await click('Submit demo claim')
  await has('Pending verification')
  await p.reload()
  await has('Pending verification')
  await click('Simulate return')
  await p.locator('[name=status]').selectOption('Closed')
  await has('Closed · Demo')
  console.log('Reminders, search, match, claim, privacy and persistence OK')
  await goto('complaints')
  await field('details', 'Internet unavailable in Block B')
  await has('Dear IT Help Desk')
  await click('Submit demo complaint')
  await has('Submitted')
  await click('Simulate next status')
  await has('In review')
  await p.reload()
  await has('In review')
  await click('Simulate next status')
  await has('Resolved')
  await goto('scholarships')
  await field('marks', '70')
  await field('income', '100000')
  await field('until', '2027-01-15')
  await has('Income eligible')
  assert.equal(await p.locator('#results article').count(), 1)
  await field('marks', '12')
  await has('No matching scholarships')
  await click('Reset')
  await p.waitForFunction(
    () => document.querySelectorAll('#results article').length === 4,
  )
  console.log('Complaint and award flows OK')
  for (const k of [
    'reader',
    'assistant',
    'center',
    'lost',
    'complaints',
    'scholarships',
    'events',
    'notices',
  ]) {
    await goto(k)
    await p.waitForFunction(
      () =>
        document.querySelector('main h1').textContent ===
        document.querySelector('header strong').textContent,
    )
    violations += await audit()
  }
  await goto('dashboard')
  await click('Use dark mode')
  await p.reload()
  await has('Welcome back')
  await p.getByRole('button', { name: 'Use light mode' }).waitFor()
  await shot('dark')
  for (const width of [768, 390, 320]) {
    await p.setViewportSize({ width, height: 844 })
    for (const k of [
      'dashboard',
      'center',
      'assistant',
      'reader',
      'lost',
      'complaints',
      'scholarships',
      'events',
      'notices',
    ]) {
      await goto(k)
      await p.waitForFunction(
        (k) =>
          location.hash === '#' + k &&
          document.title.startsWith(
            document.querySelector('header strong').innerText,
          ),
        k,
      )
      await p.waitForFunction(
        (k) =>
          document.querySelector('header strong').textContent ===
          {
            dashboard: 'Dashboard',
            center: 'Action Center',
            reader: 'Notice Reader',
            assistant: 'AI Campus Assistant',
            lost: 'Lost & Found',
            complaints: 'Complaints',
            scholarships: 'Scholarship Finder',
            events: 'Upcoming events',
            notices: 'Campus notices',
          }[k],
        k,
      )
      assert.equal(
        await p
          .locator('button:visible')
          .evaluateAll(
            (nodes) =>
              nodes.filter(
                (n) => !(n.getAttribute('aria-label') || n.textContent.trim()),
              ).length,
          ),
        0,
      )
      if (width === 390) violations += await audit()
      if (width === 390 && k === 'dashboard') await shot('mobile')
      const layout = await p.evaluate(() => [
        document.documentElement.scrollWidth,
        innerWidth,
      ])
      assert.ok(layout[0] <= layout[1], k + ' ' + width + ' ' + layout)
    }
  }
  await click('Open navigation')
  await p.keyboard.press('Escape')
  assert.equal(
    await p.evaluate(() => document.activeElement.getAttribute('aria-label')),
    'Open navigation',
  )
  await click('Use light mode')
  await goto('reader')
  await field('notice', '<img src=x onerror=alert(1)> Read this notice.')
  await click('Analyze notice')
  await p.getByRole('heading', { name: 'Summary' }).waitFor()
  assert.equal(await p.locator('#result img').count(), 0)
  const slow = await browser.newPage()
  await slow.route('**/api/mode', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 800))
    await route.continue()
  })
  await slow.goto(base + '/#reader')
  await slow.getByRole('button', { name: 'Try sample' }).click()
  await slow
    .getByRole('heading', { name: 'Summary' })
    .waitFor({ timeout: 3000 })
  await slow.waitForLoadState('networkidle')
  await slow.close()
  console.log('Delayed mode response OK')
  const mock = app('mock-secret', async () =>
    Response.json({
      candidates: [{ content: { parts: [{ text: '{"ids":[0]}' }] } }],
    }),
  ).listen(0, '::1')
  await once(mock, 'listening')
  try {
    await p.goto('http://[::1]:' + mock.address().port + '/#assistant')
    await has('Questions go to Gemini')
    await ask('Library?')
    await has('AI · During finals')
    await p.goto('http://[::1]:' + mock.address().port + '/#reader')
    await p.locator('#consent').check()
    await click('Try sample')
    await has('Gemini · source sentences')
    await p.goto('http://[::1]:' + mock.address().port + '/#center')
    await click('Prioritize with Gemini')
    await has('Gemini suggestions')
    console.log('Mock Gemini assistant, notice and recommendation UI OK')
  } finally {
    mock.close()
  }
  assert.deepEqual(errors, [])
  assert.equal(violations, 0)
  console.log('Layouts, themes, keyboard, HTML escaping and console OK')
} finally {
  await browser?.close()
  server.close()
}
