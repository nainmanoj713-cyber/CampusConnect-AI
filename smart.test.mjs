import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { app } from './server.mjs'
import {
  inspect,
  valid,
  iso,
  lookup,
  response,
  clean,
  triage,
  matches,
} from './public/smart.mjs'
import { agenda, reminder } from './public/center.mjs'
import { items } from './public/data.mjs'

test('dates, facts, and urgency', () => {
  const r = inspect(
    'Urgent. Only final year students are eligible. Meet at Room 3 on 26 December 2026. Apply by 28 December 2026 at 5 PM.',
  )
  assert.ok(r.urgent)
  assert.deepEqual(
    r.dates.map((x) => x.deadline),
    [false, true],
  )
  assert.deepEqual(
    r.details.map((x) => x.tag),
    ['Eligibility', 'Location', 'Instructions'],
  )
  assert.equal(iso('31 February 2026'), '')
  assert.equal(iso('28 दिसंबर 2026'), '2026-12-28')
  assert.equal(iso('03/04/2027'), '2027-04-03')
  assert.equal(iso('3 April'), '')
  assert.equal(valid('2027-13-32'), false)
})
test('Hindi, previous source and unknown questions', () => {
  assert.match(response('बस', lookup('बस')).message, /मुफ़्त/)
  assert.equal(lookup('कहाँ?', 0), 0)
  assert.equal(lookup('What is the moon made of?'), -1)
})
test('triage, matching and sensitive data', () => {
  assert.equal(triage('Exposed wire').priority, 'High')
  assert.equal(triage('network down').department, 'IT Help Desk')
  const hit = matches(
    { type: 'Lost', name: 'Earbuds', place: 'Library', detail: 'black' },
    items,
  )
  assert.match(hit[0].why, /earbuds/)
  for (const input of [
    'student@example.org',
    '9876543210',
    'password: example',
  ])
    assert.throws(() => clean(input))
})
test('combine personal tasks and pending requests', () => {
  const r = reminder('Personal', '2099-01-01')
  const list = agenda({
    reminders: [r],
    tickets: [{ id: 1, stage: 1 }],
    items: [],
    done: [r.id],
  })
  assert.equal(list.at(-1).done, true)
  assert.equal(list.filter((x) => x.kind === 'Request').length, 1)
  assert.throws(() => reminder('x', '2020-01-01'))
})
const mock = (ids) =>
  Response.json({
    candidates: [{ content: { parts: [{ text: JSON.stringify({ ids }) }] } }],
  })
async function setup(t, request) {
  const s = app('fake-key', request, 20).listen(0, '127.0.0.1')
  await once(s, 'listening')
  t.after(() => s.close())
  return (payload = { question: 'library' }, path = 'ask') =>
    fetch('http://127.0.0.1:' + s.address().port + '/api/' + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    })
}
test('temporary 429 retries then succeeds', async (t) => {
  let calls = 0
  const post = await setup(t, async () =>
    ++calls === 1
      ? new Response('', { status: 429, headers: { 'retry-after': '0' } })
      : mock([0]),
  )
  assert.ok((await (await post()).json()).live)
  assert.equal(calls, 2)
})
test('request limit, unsupported source indices and validation', async (t) => {
  const post = await setup(t, async () => mock([123456]))
  assert.equal((await post({ question: 'user@example.org' })).status, 400)
  assert.equal(
    (await post({ lines: ['a'.repeat(26000)] }, 'summary')).status,
    413,
  )
  for (let i = 0; i < 12; i++) assert.ok((await (await post()).json()).fallback)
  assert.equal((await post()).status, 429)
})
test('timeout and retry fail closed', async (t) => {
  let n = 0
  const post = await setup(
    t,
    async (_, init) =>
      new Promise((resolve, reject) => {
        n++
        init.signal.addEventListener('abort', () => reject(Error('timeout')))
      }),
  )
  assert.ok((await (await post()).json()).fallback)
  assert.equal(n, 2)
})
test('summary source selection, safe plan payload and cache', async (t) => {
  let n = 0
  const post = await setup(t, async () => {
    n++
    return mock([0])
  })
  assert.deepEqual(
    (await (await post({ lines: ['Read the form.'] }, 'summary')).json()).ids,
    [0],
  )
  for (let i = 0; i < 2; i++)
    assert.ok(
      (await (await post({ actions: [['Personal', 5]] }, 'plan')).json()).live,
    )
  assert.equal(n, 2)
  assert.equal(
    (await post({ actions: [['private title', 5]] }, 'plan')).status,
    400,
  )
})

test('calendar content cannot add new lines and excludes completed entries', async () => {
  const { calendar } = await import('./public/center.mjs')
  const day = '2099-02-10'
  const text = calendar([
    { id: 'one', days: 1, day, title: 'Event\r\nATTENDEE:test' },
    { id: 'two', day, days: 2, title: 'Skip', done: true },
  ])
  assert.match(text, /DTSTART;VALUE=DATE:20990210/)
  assert.doesNotMatch(text, /\nATTENDEE|Skip/)
})
test('HTTP content types, private files and security headers', async (t) => {
  const s = app('').listen(0, '127.0.0.1')
  await once(s, 'listening')
  t.after(() => s.close())
  const base = 'http://127.0.0.1:' + s.address().port
  const page = await fetch(base)
  assert.match(
    page.headers.get('content-security-policy'),
    /frame-ancestors 'none'/,
  )
  assert.equal(page.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(page.headers.get('content-encoding'), 'gzip')
  for (const path of [
    '/.env',
    '/package.json',
    '/README.md',
    '/smart.test.mjs',
    '/server.mjs',
    '/.git/config',
  ])
    assert.equal((await fetch(base + path)).status, 404)
  assert.equal(
    (await fetch(base + '/api/ask', { method: 'POST', body: 'invalid' }))
      .status,
    415,
  )
  assert.equal(
    (
      await fetch(base + '/api/ask', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: 'invalid',
      })
    ).status,
    400,
  )
})
