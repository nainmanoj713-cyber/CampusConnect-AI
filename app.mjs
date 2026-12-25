import {
  notices,
  events,
  routes,
  awards,
  eligible,
  items,
  matchItem,
  claim,
  stages,
  ticket,
  readNotice,
} from './data.mjs'
import {
  inspect,
  clean,
  triage,
  matches,
  today,
  valid,
  awardDate,
  response,
  lookup,
} from './smart.mjs'
import { agenda, reminder, pdfText, calendar } from './center.mjs'
const $ = (s) => document.querySelector(s)
const main = $('main'),
  modal = $('dialog')
const paths = {
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  file: 'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6M9 16h5',
  spark: 'M10 3q1 9 9 10-8 1-9 9-1-8-9-9 8-1 9-10ZM19 2v6m-3-3h6',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  chat: 'M21 11a9 9 0 0 1-12 9l-6 1 1-6a9 9 0 1 1 17-4ZM12 7v5m0 4v.1',
  cap: 'M1 9l11-6 11 6-11 6zM5 12v5q7 6 14 0v-5M22 10v7',
  moon: 'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  bell: 'M3 18q3-3 3-9a6 6 0 0 1 12 0q0 6 3 9ZM10 21q2 2 4 0M12 2v1',
  date: 'M3 5h18v16H3zM3 10h18M7 3v4m10-4v4M7 14h1m4 0h1m4 0h.1M7 17h1m4 0h1',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  up: 'M6 18 18 6M7 6h11v11',
  book: 'M2 4q6-2 10 1 4-3 10-1v16q-6-2-10 1-4-3-10-1zM12 5v16',
  library: 'M4 4v16M8 4v16M12 4v16M16 4l4 16',
  home: 'M3 10l9-8 9 8v11h-7v-7h-4v7H3z',
  menu: 'M3 6h18M3 12h18M3 18h18',
  close: 'M5 5l14 14M5 19 19 5',
  meg: 'M3 9h5l12-5v15L8 14H3zM8 9v5m-3 0 2 6h4l-2-5',
  pin: 'M19 10q0 5-7 12-7-7-7-12a7 7 0 1 1 14 0ZM14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.2',
  right: 'M9 6l6 6-6 6',
  plus: 'M5 12h14M12 5v14',
}
const icon = (id, size = 21) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`
const esc = (x) =>
  String(x)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const pages = {
  dashboard: ['Dashboard', 'grid'],
  center: ['Action Center', 'date'],
  reader: ['Notice Reader', 'file'],
  assistant: ['AI Campus Assistant', 'spark'],
  lost: ['Lost & Found', 'search'],
  complaints: ['Complaints', 'chat'],
  scholarships: ['Scholarship Finder', 'cap'],
  notices: ['Campus notices', 'meg'],
  events: ['Upcoming events', 'date'],
}
const action = (id, label, kind = 'primary') =>
  `<button class="${kind}" data-do="${id}">${label}</button>`
const control = (id, label, g) =>
  `<button aria-label="${label}" title="${label}" data-do="${id}" class="square ${id}">${icon(g)}</button>`
let timer
function toast(msg) {
  $('#toast').textContent = msg
  clearTimeout(timer)
  timer = setTimeout(() => ($('#toast').textContent = ''), 4200)
}
let state = {
  reminders: [],
  done: [],
  items,
  tickets: [],
  dark: false,
  seen: false,
}
try {
  const s = JSON.parse(localStorage.getItem('campus-v1'))
  if (s && Array.isArray(s.items) && Array.isArray(s.tickets)) {
    state.items = s.items
      .filter(
        (x) =>
          ['Lost', 'Found'].includes(x?.type) &&
          [x.name, x.detail, x.place].every((v) => typeof v === 'string'),
      )
      .map((x) => ({ ...x, claim: !!x.claim }))
    state.tickets = s.tickets.filter(
      (x) =>
        Number.isInteger(x?.id) && Number.isInteger(x.stage) && stages[x.stage],
    )
    state.dark = !!s.dark
    state.seen = !!s.seen
    if (Array.isArray(s.reminders))
      state.reminders = s.reminders
        .filter(
          (x) =>
            typeof x?.title === 'string' &&
            valid(x.day) &&
            ['Saved', 'Personal'].includes(x.kind) &&
            /^[a-f0-9-]{36}$/.test(x.id),
        )
        .map(({ id, title, kind, day }) => ({ id, title, kind, day }))
    if (Array.isArray(s.done))
      state.done = s.done.filter((x) => typeof x === 'string')
  }
} catch {
  toast('Browser storage unavailable. Changes may be temporary.')
}
function save() {
  try {
    localStorage.setItem('campus-v1', JSON.stringify(state))
  } catch {
    $('#storage').hidden = false
  }
}
let page,
  live = false,
  chat = [],
  waiting = false,
  draft = '',
  filters = { q: '', type: '', status: '' }
const date = new Date()
const stamp = date.toLocaleDateString('en-US', {
  weekday: 'long',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})
const mode = () => (live ? 'Gemini · Sample data' : 'Demo mode')
function shell() {
  document.documentElement.classList.toggle('dark', state.dark)
  $('aside').innerHTML =
    `<a href="#dashboard" class="brand"><b>${icon('cap', 26)}</b>CampusConnect <small>AI</small></a>
 ${control('drawerClose', 'Close navigation', 'close')}<nav aria-label="Main">${Object.entries(
   pages,
 )
   .slice(0, 7)
   .map(
     ([k, [n, g]], i) =>
       (i === 0
         ? '<h3>Overview</h3>'
         : i === 2
           ? '<h3>Campus tools</h3>'
           : '') +
       `<a href="#${k}" ${page === k ? 'aria-current="page"' : ''}>${icon(g)}${n}</a>`,
   )
   .join('')}</nav>
 <div class="demo"><strong><i></i>${mode()}</strong>Fictional campus data</div>
 <div class="person"><b class="avatar">AS</b><div><strong>Aarav Sharma</strong>Student</div></div>`
  $('header').innerHTML =
    `${control('menu', 'Open navigation', 'menu')}<strong>${pages[page][0]}</strong><span class="grow"></span>${action('find', icon('search', 18) + '<span>Search campus…</span><kbd>Ctrl K</kbd>', 'finder')}${control('theme', state.dark ? 'Use light mode' : 'Use dark mode', state.dark ? 'sun' : 'moon')}${control('bell', 'Notifications', 'bell')}<span class="divider"></span><button class="avatar" aria-label="AS · Student profile" data-do="profile">AS</button>`
  $('.finder').setAttribute('aria-label', 'Search campus… Ctrl K')
  $('.bell').classList.toggle('unread', !state.seen)
}
const tile = (g, c) => `<b class="tile c${c}">${icon(g, 23)}</b>`
const ask = () =>
  `<form id="ask"><input aria-label="Ask AI Campus Assistant" placeholder="${innerWidth < 600 ? 'Ask about campus…' : 'Ask about exams, campus facilities, events...'}" maxlength="500" required autocomplete="off"><button aria-label="Send question" class="primary" ${waiting ? 'disabled' : ''}>${icon('arrow')}</button></form>`
function rows(k, limit = 99) {
  return (k === 'notices' ? notices : events)
    .slice(0, limit)
    .map(
      ([name, a, b, c, d], i) =>
        `<button data-do="${k}:${i}" class="row">${
          k === 'notices'
            ? tile(c, [0, 1, 2, 3][i]) +
              `<span class="grow">${name}<small><em class="c${i}">${a}</em> · ${['2 hours ago', '5 hours ago', 'Yesterday', '2 days ago'][i]}</small></span>`
            : `<b class="day">${a}<strong>${b}</strong></b><span class="grow">${name}<small>${icon('clock', 14)}${c} <span>·</span> ${icon('pin', 14)}${d}</small></span>`
        }${icon('right', 17)}</button>`,
    )
    .join('')
}
function dashboard() {
  return `<div class="line intro"><h1>Welcome back, Aarav! <span>👋</span></h1><div>${icon('date', 18)}${stamp}</div></div>
 <section class="hero"><h2>${icon('spark', 28)} AI Campus Assistant <small class="mode">${live ? 'Gemini' : 'Demo mode'}</small></h2><p>${live ? 'Questions go to Gemini. Use fictional details only.' : 'Get quick answers about your campus, anytime.'}</p>${ask()}</section>
 ${nextUp()}<h2>Quick actions</h2><div class="quick">${['reader', 'lost', 'complaints', 'scholarships'].map((k, i) => `<a class="panel" href="#${k}">${tile(pages[k][1], i)}${['Read notice', 'Lost & Found', 'File complaint', 'Scholarships'][i]}${icon('up', 17)}</a>`).join('')}</div>
 <div class="columns">${['notices', 'events'].map((k, i) => `<section class="panel list"><div class="line"><h2>${icon(pages[k][1])}${i ? 'Upcoming events' : 'Latest notices'}</h2><a href="#${k}">View all ${icon('arrow', 16)}</a></div>${rows(k, 3)}</section>`).join('')}</div>`
}
const field = (label, name, attrs = '') =>
  `<label>${label}<input name="${name}" ${attrs}></label>`
const options = (label, name, values, placeholder, required = '') =>
  `<label>${label}<select name="${name}" ${required}><option value="">${placeholder}</option>${values.map((x) => `<option>${x}</option>`).join('')}</select></label>`
const area = (label, name, min = 10, max = 500) =>
  `<label>${label}<textarea required name="${name}" minlength="${min}" maxlength="${max}"></textarea></label>`
const submit = (s) =>
  `<button class="primary">${s}</button><div role="alert"></div>`
const empty = (t) => `<p class="empty">${t}</p>`
function messages() {
  return (
    chat
      .map(
        ([q, a]) =>
          `<article><strong>${esc(q)}</strong><p>${esc(a || 'Finding an answer…')}</p></article>`,
      )
      .join('') || empty('Ask me about Oakbridge campus.')
  )
}
function render() {
  version++
  page = Object.hasOwn(pages, location.hash.slice(1))
    ? location.hash.slice(1)
    : 'dashboard'
  document.body.classList.remove('open')
  modal.close()
  shell()
  document.title = pages[page][0] + ' | CampusConnect AI'
  let body = ''
  switch (page) {
    case 'center':
      body = center()
      break
    case 'dashboard':
      body = dashboard()
      break
    case 'reader':
      body = `<form id="reader" class="panel pad"><p>Upload a text PDF or paste a notice. Check the source before saving dates. Numeric dates use day/month/year.</p><label class="upload">Choose PDF · 5 MB / 12 pages<input type="file" accept=".pdf,application/pdf" id="pdf"></label><span role="status" id="pdfStatus"></span><label id="opt" ${live ? '' : 'hidden'}><input id="consent" type="checkbox"> Send extracted text to Gemini for a summary. Use fictional notices only.</label>${area('Paste a notice', 'notice', 10, 10000)}<div class="buttons">${submit('Analyze notice')}${action('sample', 'Try sample', 'secondary')}</div></form><div id="result" aria-live="polite"></div>`
      break
    case 'assistant':
      body = `<section class="panel pad"><strong>${mode()}</strong><p>${live ? 'Questions go to Gemini. Use fictional details only.' : 'Answers use sample campus information. No AI key required.'}</p><div id="messages" aria-live="polite">${messages()}</div><div class="buttons">${['Library hours?', 'Exam deadlines?', 'बस कब चलती है?'].map((x, i) => action('prompt:' + i, x, 'secondary')).join('')}</div>${ask()}</section>`
      break
    case 'lost':
      body = `<div class="line"><p>Keep contact details private. Reports stay on this device. Claim descriptions are discarded.</p>${action('add', icon('plus', 17) + ' Add item')}</div><div class="filters">${field('Search items', 'q', 'type="search" placeholder="Name or location"')}${options('Report type', 'type', ['Lost', 'Found'], 'All items')}${options('Status', 'status', ['Open', 'Pending', 'Closed'], 'All statuses')}</div><div id="results" aria-live="polite"></div>`
      break
    case 'complaints':
      body = `<p class="warn">Demo only. Nothing is sent to a real college. Use fictional details.</p><div class="columns"><form id="complaint" class="panel pad"><h2>File a complaint</h2>${area('Describe the issue', 'details')}${options('Category override', 'category', Object.keys(routes), 'Detect automatically')}<p id="dept" aria-live="polite">Describe the issue for automatic routing.</p><p id="draft"></p>${submit('Submit demo complaint')}</form><section><h2>Status tracking</h2><div id="tickets"></div></section></div>`
      break
    case 'scholarships':
      body = `<p>Explore fictional awards. Leave a filter blank to include all options.</p><form class="filters" id="aid">${options('Study level', 'level', ['Undergraduate', 'Postgraduate'], 'Any level')}${field('Marks (%)', 'marks', 'type="number" min="0" max="100" step="any"')}${field('Annual family income (₹)', 'income', 'type="number" min="0"')}${field('Apply by', 'until', 'type="date"')}<button type="reset" class="secondary">Reset</button></form><div id="results" aria-live="polite"></div>`
      break
    default:
      body = `<section class="panel list">${rows(page)}</section>`
  }
  main.innerHTML =
    (page === 'dashboard'
      ? ''
      : `<a href="#dashboard" class="back">← Dashboard</a><h1>${pages[page][0]}</h1>`) +
    body
  main.focus({ preventScroll: true })
  window.scrollTo(0, 0)
  if (page === 'reader') $('#reader textarea').value = draft
  if (page === 'lost') {
    for (let k in filters) $('[name=' + k + ']').value = filters[k]
    showItems()
  }
  if (page === 'complaints') showTickets()
  if (page === 'scholarships') showAid()
  if (page === 'assistant')
    $('#messages').scrollTop = $('#messages').scrollHeight
}

function showItems() {
  $('#results').innerHTML =
    state.items
      .map((x, i) =>
        matchItem(x, filters.q, filters.type) &&
        (!filters.status ||
          filters.status ===
            (x.closed ? 'Closed' : x.claim ? 'Pending' : 'Open'))
          ? `<article class="panel pad"><em class="c${x.type === 'Lost' ? 2 : 1}">${x.type}</em><h2>${esc(x.name)}</h2><strong>${esc(x.place)}</strong><p>${esc(x.detail)}</p>${matches(
              x,
              state.items,
            )
              .slice(0, 2)
              .map(
                (m) =>
                  '<p class="warn">Possible match · ' +
                  esc(m.item.name) +
                  '<br>' +
                  esc(m.why) +
                  '</p>',
              )
              .join(
                '',
              )}${x.claim ? (x.closed ? 'Closed · Demo' : 'Pending verification · Demo ' + action('resolve:' + i, 'Simulate return', 'secondary')) : action('claim:' + i, x.type === 'Found' ? 'Claim item' : 'I found this', 'secondary')}</article>`
          : '',
      )
      .join('') ||
    empty('No matching items. Try another keyword or clear the filter.')
}
function showTickets() {
  $('#tickets').innerHTML =
    state.tickets
      .map(
        (x, i) =>
          `<article class="panel pad"><em class="c0">#CC-${x.id} · ${stages[x.stage]}</em><h2>${esc(x.category)}</h2>${esc(x.department)} · ${esc(x.priority || 'Routine')} priority<p>${esc(x.details)}</p>${x.stage < 2 ? action('advance:' + i, 'Simulate next status', 'secondary') : ''}</article>`,
      )
      .join('') || empty('No demo complaints yet.')
}
function showAid() {
  const f = $('#aid')
  $('#results').innerHTML = !f.checkValidity()
    ? empty('Enter marks from 0 to 100 and a non-negative whole income.')
    : awards
        .filter(
          (x) =>
            (!f.until.value || awardDate(x) <= f.until.value) &&
            eligible(x, f.level.value, f.marks.value, f.income.value),
        )
        .map(
          ([n, d, m, i, a, date]) =>
            `<article class="panel pad"><em class="c1">₹${a.toLocaleString('en-IN')}</em><h2>${n}</h2>${d === 'Any' ? 'All levels' : d} · Minimum ${m}%<p>${i ? 'Family income up to ₹' + i.toLocaleString('en-IN') : 'No income limit'}</p><strong>Apply by ${date} 2027</strong><p>${[f.level.value && 'Level accepted', f.marks.value && 'Marks meet minimum', f.income.value && 'Income eligible', f.until.value && 'Within selected dates'].filter(Boolean).join(' · ') || 'Add your details to check eligibility.'}</p></article>`,
        )
        .join('') ||
      empty('No matching scholarships. Try resetting the filters.')
}
function dialog(title, content) {
  modal.innerHTML = `<div class="line"><h2 id="modalTitle">${title}</h2>${control('close', 'Close', 'close')}</div>${content}`
  if (!modal.open) modal.showModal()
  modal.querySelector('input,textarea')?.focus()
}
function find(q = '') {
  const results = [
    ...Object.entries(pages).map(([k, [name]]) => [name, k]),
    ...notices.map(([name], i) => [name, 'notices:' + i]),
    ...events.map(([name], i) => [name, 'events:' + i]),
  ]
  $('#matches').innerHTML =
    results
      .filter(([name]) => name.toLowerCase().includes(q.trim().toLowerCase()))
      .map(([name, k]) => action(k, name, 'row'))
      .join('') || empty('No matching tools, notices or events.')
}
async function askQuestion(q) {
  if (waiting) return
  if (!ready) return toast('Checking AI availability. Try again shortly.')
  try {
    clean(q, 1)
  } catch (e) {
    return toast(e.message)
  }
  if (!q.trim()) return toast('Enter a question first.')
  waiting = true
  const pair = [q, '']
  chat.push(pair)
  if (page !== 'assistant') location.hash = 'assistant'
  else render()
  try {
    const data = live
      ? await api('ask', { question: q, previous })
      : response(q, lookup(q, previous))
    previous = data.id
    pair[1] =
      (data.fallback
        ? 'AI unavailable. Demo answer · '
        : data.live
          ? 'AI · '
          : 'Demo · ') + data.message
  } catch (e) {
    previous = lookup(q, previous)
    pair[1] = e.message + ' Local demo · ' + response(q, previous).message
  }
  waiting = false
  if (page === 'assistant') {
    const box = $('#messages')
    box.innerHTML = messages()
    box.scrollTop = box.scrollHeight
    $('#ask button').disabled = false
  }
}
document.addEventListener('click', (e) => {
  if (e.target.closest('nav a,.brand,#shade'))
    document.body.classList.remove('open')
  const btn = e.target.closest('[data-do]')
  if (!btn) return
  e.preventDefault()
  const [id, i] = btn.dataset.do.split(':')
  if (Object.hasOwn(pages, id) && i === undefined) {
    modal.close()
    location.hash = id
    return
  }
  switch (id) {
    case 'calendar': {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(
        new Blob([calendar(agenda(state))], { type: 'text/calendar' }),
      )
      link.download = 'campus-demo.ics'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 3000)
      break
    }
    case 'plan':
      prioritize(btn)
      break
    case 'saveDate':
      try {
        const d = analysis.dates[i]
        addReminder(
          reminder(clean(analysis.lines[d.i].slice(0, 140)), d.day, 'Saved'),
        )
        btn.disabled = true
        btn.textContent = 'Saved'
      } catch (e) {
        toast(e.message)
      }
      break
    case 'remove':
      state.reminders = state.reminders.filter((x) => x.id !== i)
      state.done = state.done.filter((x) => x !== i)
      save()
      render()
      break
    case 'done':
      state.done = state.done.includes(i)
        ? state.done.filter((x) => x !== i)
        : [...state.done, i]
      save()
      render()
      break
    case 'resolve':
      state.items[i].closed = true
      save()
      showItems()
      toast('Demo return recorded')
      break
    case 'close':
      modal.close()
      break
    case 'drawerClose':
      document.body.classList.remove('open')
      $('.menu').focus()
      break
    case 'menu':
      document.body.classList.add('open')
      $('nav a').focus()
      break
    case 'theme':
      state.dark = !state.dark
      save()
      shell()
      $('.theme').focus()
      break
    case 'profile':
      dialog(
        'Aarav Sharma',
        '<p>Student · Oakbridge Campus</p>Fictional demo profile',
      )
      break
    case 'bell':
      state.seen = true
      save()
      $('.bell').classList.remove('unread')
      dialog('Notifications', rows('notices', 3))
      break
    case 'find':
      dialog(
        'Search campus',
        field('Tools, notices and events', 'find', 'type="search"') +
          '<div id="matches"></div>',
      )
      find()
      break
    case 'notices':
      dialog(
        notices[i][0],
        '<p>' +
          notices[i][2] +
          '</p>' +
          action('read:' + i, 'Open in Notice Reader'),
      )
      break
    case 'events': {
      const [n, m, d, t, p, desc] = events[i]
      dialog(n, `<p>${d} ${m} · ${t} · ${p}</p>${desc}`)
      break
    }
    case 'read':
      version++
      draft = notices[i][2]
      modal.close()
      if (page === 'reader') render()
      else location.hash = 'reader'
      break
    case 'sample':
      $('#reader textarea').value = draft = notices[0][2]
      $('#reader').requestSubmit()
      break
    case 'prompt':
      askQuestion(btn.textContent)
      break
    case 'add':
      dialog(
        'Add item',
        `<form id="item">${options('Report type', 'type', ['Lost', 'Found'], 'Select type', 'required')}${field('Item name', 'nameText', 'required maxlength="70"')}${field('Location', 'place', 'required maxlength="90"')}${area('Description', 'detail', 5)}${submit('Post demo item')}</form>`,
      )
      break
    case 'claim':
      dialog(
        esc(state.items[i].name),
        `<form id="proof" data-index="${i}"><p>Demo only. No owner will be contacted.</p>${area('Describe a distinguishing detail', 'proof', 5)}${submit(state.items[i].type === 'Found' ? 'Submit demo claim' : 'Report match')}</form>`,
      )
      break
    case 'advance':
      state.tickets[i].stage++
      save()
      showTickets()
      toast('Demo status updated')
      break
  }
})
document.addEventListener('input', (e) => {
  const t = e.target
  if (t.name === 'find') find(t.value)
  if (t.name === 'notice') {
    version++
    draft = t.value
    $('#result').innerHTML = ''
  }
  if (t.closest('#complaint')) previewDraft(t.form)
  if (t.closest('#aid')) showAid()
  if (t.closest('div.filters')) {
    filters[t.name] = t.value
    showItems()
  }
})
document.addEventListener('reset', () => setTimeout(showAid))
document.addEventListener('submit', (e) => {
  e.preventDefault()
  const f = e.target,
    v = Object.fromEntries(new FormData(f))
  try {
    if (f.id === 'aid') return showAid()
    if (f.id === 'ask') return askQuestion(f.querySelector('input').value)
    switch (f.id) {
      case 'remind':
        addReminder(reminder(clean(v.title), v.day))
        render()
        break
      case 'reader':
        if (v.notice.trim().length < 10)
          throw Error('Paste at least 10 characters.')
        analyze(v.notice)
        break
      case 'item':
        clean(v.detail, 5)
        clean(v.nameText)
        clean(v.place)
        state.items.unshift({ ...v, name: v.nameText })
        filters = { q: '', type: '', status: '' }
        save()
        render()
        break
      case 'proof': {
        let i = f.dataset.index
        state.items[i] = {
          ...claim(state.items[i], clean(v.proof, 5)),
          claim: true,
        }
        save()
        modal.close()
        showItems()
        break
      }
      case 'complaint':
        const r = triage(clean(v.details, 10), v.category)
        state.tickets.unshift({
          ...ticket(r.category, v.details, 1001 + state.tickets.length),
          priority: r.priority,
        })
        save()
        render()
        toast('Demo complaint saved locally')
        break
    }
    const error = f.querySelector('[role=alert]')
    if (error) error.textContent = ''
  } catch (err) {
    f.querySelector('[role=alert]').textContent = err.message
  }
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modal.open) {
    e.preventDefault()
    modal.close()
    return
  }
  if (e.key === 'Tab' && document.body.classList.contains('open')) {
    const links = [...document.querySelectorAll('aside a,aside button')]
    if (e.shiftKey && document.activeElement === links[0]) {
      e.preventDefault()
      links.at(-1).focus()
    }
    if (!e.shiftKey && document.activeElement === links.at(-1)) {
      e.preventDefault()
      links[0].focus()
    }
  }
  if (e.key === 'Escape' && document.body.classList.contains('open')) {
    document.body.classList.remove('open')
    $('.menu').focus()
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !modal.open) {
    e.preventDefault()
    $('.finder').click()
  }
})

let analysis = null,
  previous = -1,
  version = 0,
  ready = false
const labelDay = (x) =>
  x.kind === 'Request'
    ? 'Pending'
    : x.days < 0
      ? 'Past due'
      : x.days === 0
        ? 'Today'
        : x.days === 1
          ? 'Tomorrow'
          : x.days + ' days left'
const pretty = (s) =>
  new Date(s + 'T12:00:00').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
function nextUp() {
  const list = agenda(state).filter((x) => !x.done && x.days >= 0)
  return `<a class="next panel" href="#center">${tile('date', 3)}<span class="grow"><strong>Campus Action Center</strong><small>${list.length ? esc(list[0].title) + ' · ' + labelDay(list[0]) : 'Your schedule is clear'}</small></span><b>${list.length} open</b>${icon('arrow', 18)}</a>`
}
function center() {
  const all = agenda(state)
  const open = all.filter((x) => !x.done && x.days >= 0)
  return `<section class="panel pad focus"><div class="line"><h2>${icon('spark')} Your next steps</h2>${live ? action('plan', 'Prioritize with Gemini', 'secondary') : ''}</div><div id="advice" aria-live="polite">${recommend(open.slice(0, 3), 'Local suggestions')}</div></section>
 <form id="remind" class="filters">${field('Personal reminder', 'title', 'required maxlength="90" placeholder="Collect library card"')}${field('Due date', 'day', 'type="date" required min="' + today() + '"')}${submit('Add reminder')}</form>
 <div class="line"><h2>Action list · ${open.length} open</h2><div class="buttons"><a href="#notices">All notices</a>${open.some((x) => x.day) ? action('calendar', icon('date', 16) + ' Export calendar', 'secondary') : ''}</div></div>
 <section class="panel pad agenda">${all.map((x) => `<article class="line ${x.done ? 'done' : ''}"><span class="grow"><small>${x.kind} · ${x.day ? pretty(x.day) : 'Simulated'}</small><strong>${esc(x.title)}</strong></span><em class="c${x.days <= 3 ? 2 : 0}">${x.done ? 'Done' : labelDay(x)}</em>${x.link ? action(x.link, 'View', 'secondary') : action('remove:' + x.id, 'Remove', 'secondary')}${x.kind === 'Request' ? '' : action('done:' + x.id, x.done ? 'Undo' : 'Done', 'secondary')}</article>`).join('')}</section><p>Campus dates and scholarships are fictional. Calendar exports include open dates and personal reminders as all-day events. Keep the downloaded file private.</p>`
}
function recommend(list, label) {
  return (
    '<small>' +
    esc(label) +
    '</small><div class="tips">' +
    (list
      .map(
        (x, i) =>
          `<article><em class="c${i}">${labelDay(x)}</em><strong>${esc(x.title)}</strong><small>${esc({ Scholarship: 'Check the eligibility rules', Academic: 'Confirm subjects in the portal', Hostel: 'Read the winter break notice', Request: 'Check your demo status', Personal: 'Your personal reminder', Saved: 'Saved from a notice' }[x.kind])}</small></article>`,
      )
      .join('') || 'No upcoming tasks. Add a reminder below.') +
    '</div>'
  )
}
async function api(path, payload) {
  const r = await fetch('/api/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(16000),
  })
  if (!r.ok)
    throw Error(
      r.status === 429 ? 'AI busy. Retry in a minute.' : 'Service unavailable.',
    )
  return r.json()
}
async function prioritize(btn) {
  const box = $('#advice'),
    list = agenda(state)
      .filter((x) => !x.done && x.days >= 0)
      .slice(0, 40)
  if (!list.length) return toast('No upcoming tasks.')
  btn.disabled = true
  box.textContent = 'Prioritizing…'
  try {
    const r = await api('plan', { actions: list.map((x) => [x.kind, x.days]) })
    if (!r.live) throw Error('AI unavailable.')
    box.innerHTML = recommend(
      r.ids.map((i) => list[i]),
      'Gemini suggestions',
    )
  } catch (e) {
    box.innerHTML = recommend(
      list.slice(0, 3),
      e.message + ' Local suggestions',
    )
  } finally {
    btn.disabled = false
  }
}
async function analyze(raw) {
  const r = inspect(raw),
    box = $('#result'),
    token = ++version
  analysis = r
  let label = 'Local extraction'
  if (live && $('#consent')?.checked) {
    box.textContent = 'Selecting key sentences…'
    try {
      const result = await api('summary', { lines: r.lines })
      if (!result.live) throw Error('AI unavailable.')
      label = 'Gemini · source sentences'
      r.summary = result.ids
        .map((i) => '[' + (i + 1) + '] ' + r.lines[i])
        .join(' ')
    } catch (e) {
      label = e.message + ' Local extraction'
    }
  }
  if (token !== version) return
  box.innerHTML = `<article class="panel pad"><em class="c${r.urgent ? 2 : 1}">${r.urgent ? 'Urgent · ' : ''}${esc(label)}</em><h2>Summary</h2><p>${esc(r.summary)}</p><h2>Dates & deadlines</h2>
 ${r.dates.map(({ i, text, day, deadline }, j) => `<section class="extract"><strong>${deadline ? 'Deadline' : 'Date'} · ${esc(text)}</strong><p>[${i + 1}] ${esc(r.lines[i])}</p>${!day ? 'Verify date or missing year' : day < today() ? 'Past date' : action('saveDate:' + j, 'Save to Action Center', 'secondary')}</section>`).join('') || empty('No dates recognized. Check the original.')}
 <h2>Key details</h2>${r.details.map(({ i, tag }) => `<p><strong>${tag} [${i + 1}]</strong> · ${esc(r.lines[i])}</p>`).join('') || empty('No other requirements detected.')}
 <details><summary>Source sentences</summary>${r.lines.map((l, i) => '<p>[' + (i + 1) + '] ' + esc(l) + '</p>').join('')}</details></article>`
}
function addReminder(x) {
  if (state.reminders.some((y) => y.day === x.day && y.title === x.title))
    throw Error('Already saved.')
  state.reminders.push(x)
  save()
  toast('Saved to Action Center')
}
function previewDraft(f) {
  const r = triage(f.details.value, f.category.value)
  $('#dept').textContent =
    r.category + ' → ' + r.department + ' · ' + r.priority + ' priority'
  $('#draft').textContent = f.details.value.trim()
    ? r.draft
    : 'Enter an issue to generate your draft.'
}

document.addEventListener('change', async (e) => {
  if (e.target.id !== 'pdf' || !e.target.files.length) return
  const status = $('#pdfStatus'),
    field = $('#reader textarea'),
    token = ++version
  status.textContent = 'Reading PDF locally…'
  $('#result').innerHTML = ''
  try {
    const value = await pdfText(e.target.files[0])
    if (token === version && field.isConnected) {
      field.value = draft = value
      status.textContent = 'Text imported. Review it before analysis.'
    }
  } catch {
    if (token === version)
      status.textContent =
        'Cannot read PDF. Choose an unlocked text PDF under 5 MB, 12 pages and 10,000 characters.'
  } finally {
    e.target.value = ''
    if (token !== version) status.textContent = 'Import cancelled.'
  }
})
window.addEventListener('hashchange', () => {
  if (location.hash !== '#main') render()
})
render()
const staticDemo = location.hostname.endsWith('.github.io')
const modeRequest = staticDemo
  ? Promise.resolve({ live: false })
  : fetch('/api/mode', { signal: AbortSignal.timeout(5000) }).then((r) =>
      r.json(),
    )
modeRequest
  .then((data) => {
    if (data.live) {
      live = true
      shell()
      if ($('#opt')) $('#opt').hidden = false
      if (page === 'center')
        $('.focus .line').insertAdjacentHTML(
          'beforeend',
          action('plan', 'Prioritize with Gemini', 'secondary'),
        )
      if (page === 'dashboard') {
        $('.mode').textContent = 'Gemini'
        $('.hero p').textContent =
          'Questions go to Gemini. Use fictional details only.'
      }
      if (page === 'assistant') {
        $('main section strong').textContent = mode()
        $('main section p').textContent =
          'Questions go to Gemini. Use fictional details only.'
      }
    }
  })
  .catch(() => toast('Server unavailable. Local tools still work.'))
  .finally(() => {
    ready = true
  })
