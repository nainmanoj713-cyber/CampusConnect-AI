import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { app, answer } from './server.mjs'
import {
  readNotice,
  notices,
  matchItem,
  items,
  claim,
  ticket,
  stages,
  awards,
  eligible,
} from './public/data.mjs'

test('summary selects action and extracts time', () => {
  const r = readNotice(notices[0][2])
  assert.match(r.summary, /Submit/)
  assert.equal(r.deadlines[0].date, '28 December 2026 at 5 PM')
  assert.doesNotMatch(r.summary, /Check your/)
})
test('multiple deadlines, Hindi, event dates and empty input', () => {
  assert.deepEqual(
    readNotice(
      'Meeting on 12 May. Apply by June 1, 2027. फॉर्म 15 जून तक जमा करें।',
    ).deadlines.map((x) => x.date),
    ['June 1, 2027', '15 जून'],
  )
  assert.throws(() => readNotice(' '))
  assert.equal(readNotice(notices[1][2]).deadlines.length, 0)
})
test('lost and found search, filters and claim validation', () => {
  assert.deepEqual(
    items.filter((i) => matchItem(i, 'library', 'Found')),
    [items[0]],
  )
  assert.equal(matchItem(items[0], 'Earbuds', 'Lost'), false)
  assert.throws(() => claim(items[0], ' '))
  const result = claim(items[0], 'blue tag')
  assert.equal(result.claim, 'blue tag')
  assert.throws(() => claim(result, 'another tag'))
})
test('complaint routing and initial status', () => {
  const t = ticket('Wi-Fi & internet', 'No connection in Block A', 1001)
  assert.equal(t.department, 'IT Help Desk')
  assert.equal(stages[t.stage], 'Submitted')
  assert.throws(() => ticket('invalid', 'No connection', 1001))
  assert.throws(() => ticket('Other', ' ', 1001))
})
test('scholarship boundaries and blank filters', () => {
  assert.ok(eligible(awards[1], 'Postgraduate', '60', '300000'))
  assert.ok(!eligible(awards[1], '', '85', '300001'))
  assert.ok(!eligible(awards[0], 'Postgraduate', '', ''))
  assert.ok(!eligible(awards[0], '', '84', ''))
  assert.ok(awards.every((a) => eligible(a, '', '', '')))
})
test('demo facts and unknown questions', () => {
  assert.match(answer('Library hours?'), /11 PM/)
  assert.match(answer('Bus timings?'), /30 minutes/)
  assert.match(answer('unknown?'), /don’t have that information/)
})
async function client(t, key = '', provider) {
  const s = app(key, provider).listen(0, '127.0.0.1')
  await once(s, 'listening')
  t.after(() => s.close())
  return (path, question) =>
    fetch(
      'http://127.0.0.1:' + s.address().port + path,
      question === undefined
        ? {}
        : {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ question }),
          },
    )
}
test('static allowlist, demo endpoint and invalid requests', async (t) => {
  const get = await client(t)
  for (const p of ['/', '/style.css', '/campus.svg', '/app.mjs', '/data.mjs'])
    assert.equal((await get(p)).status, 200)
  for (const p of ['/.env', '/server.mjs'])
    assert.equal((await get(p)).status, 404)
  for (const q of [' ', 'x'.repeat(501), {}])
    assert.equal((await get('/api/ask', q)).status, 400)
  assert.equal((await (await get('/api/ask', 'Library?')).json()).live, false)
})
test('provider key is server-side only', async (t) => {
  const key = 'mock-private-value'
  const get = await client(t, key, async (url, init) => {
    assert.equal(init.headers['x-goog-api-key'], key)
    assert.ok(!init.body.includes(key))
    return Response.json({
      candidates: [{ content: { parts: [{ text: '{"ids":[0]}' }] } }],
    })
  })
  assert.deepEqual(await (await get('/api/mode')).json(), { live: true })
  const data = await (await get('/api/ask', 'Library?')).json()
  assert.ok(data.live && data.id === 0)
  assert.match(data.message, /11 PM/)
})
test('provider failure uses labelled demo without exposing error', async (t) => {
  const get = await client(t, 'secret', async () => {
    throw Error('secret')
  })
  const r = await (await get('/api/ask', 'library')).json()
  assert.ok(r.fallback && !r.live)
  assert.match(r.message, /11 PM/)
  assert.doesNotMatch(JSON.stringify(r), /secret/)
})
