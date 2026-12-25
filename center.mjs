import { awards, notices } from './data.mjs'
import { today, valid, distance, awardDate } from './smart.mjs'
export function agenda(s) {
  const tasks = [
    ...[0, 2].map((i, j) => ({
      id: 'n' + i,
      kind: notices[i][1],
      title: j
        ? 'Notify your hostel warden'
        : 'Register for semester exams by 5 PM',
      day: ['2026-12-28', '2026-12-29'][j],
      link: 'notices:' + i,
    })),
    ...awards.map((x, i) => ({
      id: 'a' + i,
      kind: 'Scholarship',
      title: x[0],
      day: awardDate(x),
      link: 'scholarships',
    })),
    ...s.reminders,
    ...s.tickets
      .filter((x) => x.stage < 2)
      .map((x) => ({
        id: 't' + x.id,
        kind: 'Request',
        title: 'Check complaint #CC-' + x.id,
        link: 'complaints',
      })),
    ...s.items.flatMap((x, i) =>
      x.claim && !x.closed
        ? [
            {
              id: 'c' + i,
              kind: 'Request',
              title: 'Review match · ' + x.name,
              link: 'lost',
            },
          ]
        : [],
    ),
  ]
  return tasks
    .filter((x) => !x.day || valid(x.day))
    .map((x) => ({
      ...x,
      done: s.done.includes(x.id),
      days: x.day ? distance(x.day) : 0,
    }))
    .sort((a, b) => Number(a.done) - Number(b.done) || a.days - b.days)
}
// All-day entries avoid guessing a campus time zone. Escape untrusted text per RFC 5545.
export function calendar(tasks) {
  const stamp =
    new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  const entries = tasks
    .filter((x) => x.day && valid(x.day) && !x.done && x.days >= 0)
    .map((x) => {
      const title = x.title
        .replaceAll('\\', '\\\\')
        .replaceAll(';', '\\;')
        .replaceAll(',', '\\,')
        .replace(/[\r\n]+/g, ' ')
      return [
        'BEGIN:VEVENT',
        'UID:' + x.id + '@campusconnect.invalid',
        'DTSTAMP:' + stamp,
        'DTSTART;VALUE=DATE:' + x.day.replaceAll('-', ''),
        'SUMMARY:' + title,
        'END:VEVENT',
      ].join('\r\n')
    })
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CampusConnect//Sample planner//EN',
    ...entries,
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}
export function reminder(title, day, kind = 'Personal') {
  if (!valid(day) || day < today())
    throw Error('Choose a valid date today or later.')
  return { title, day, kind, id: crypto.randomUUID() }
}
export async function pdfText(file) {
  if (
    !file.size ||
    file.size > 5 * 1024 ** 2 ||
    !file.name.toLowerCase().endsWith('.pdf') ||
    (await file.slice(0, 5).text()) !== '%PDF-'
  )
    throw Error('Choose a valid PDF up to 5 MB.')
  const pdf = await import('./vendor/build/pdf.min.mjs?compat=1')
  pdf.GlobalWorkerOptions.workerSrc = new URL(
    './vendor/build/pdf.worker.min.mjs?compat=1',
    import.meta.url,
  ).href
  const job = pdf.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    isEvalSupported: false,
    stopAtErrors: true,
  })
  let timer
  try {
    const doc = await Promise.race([
      job.promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error('PDF timeout')), 15000)
      }),
    ])
    if (doc.numPages > 12) throw Error('Use up to 12 pages.')
    let text = ''
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i)
      const data = await page.getTextContent()
      text +=
        data.items
          .map((x) => (x.str || '') + (x.hasEOL ? '\n' : ' '))
          .join('') + '\n'
      if (text.trim().length > 10000)
        throw Error('Use up to 10,000 characters.')
    }
    if (text.trim().length < 10)
      throw Error('No readable text. Paste the notice instead.')
    return text.trim()
  } catch (e) {
    throw Error(
      /^(Use up to|No readable)/.test(e.message)
        ? e.message
        : 'Could not read this PDF. Use an unlocked text PDF.',
    )
  } finally {
    clearTimeout(timer)
    job.destroy().catch(() => {})
  }
}
