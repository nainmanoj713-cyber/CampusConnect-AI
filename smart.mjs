import { readNotice, routes, awards, events, notices } from './data.mjs'
export const today = () => {
  const d = new Date()
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
export function valid(s) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().startsWith(s)
  )
}
export const distance = (s, base = today()) =>
  (Date.parse(s) - Date.parse(base)) / 86400000
const months = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')
const hindi =
  'जनवरी फरवरी मार्च अप्रैल मई जून जुलाई अगस्त सितंबर अक्टूबर नवंबर दिसंबर'.split(' ')
const datePattern = new RegExp(
  String.raw`\b\d{4}-\d\d-\d\d|\b\d{1,2}[./-]\d{1,2}[./-]\d{2,4}|\b\d{1,2}(?:st|nd|rd|th)?[ -]+(?:${months.join('|').replaceAll('|', '[a-z]*|')}[a-z]*|${hindi.join('|')})(?:[ ,-]+\d{4})?|\b(?:${months.join('|')})[a-z]*\.? \d{1,2}(?:st|nd|rd|th)?(?:[ ,]+\d{4})?`,
  'gi',
)
export function iso(date) {
  if (valid(date)) return date
  const parts = date
    .toLowerCase()
    .replace(/(\d)(st|nd|rd|th)\b/g, '$1')
    .split(/[ ,./-]+/)
  if (parts.length !== 3 || parts[2].length !== 4) return ''
  let [d, m, y] = parts
  if (isNaN(+d)) [m, d] = parts
  if (
    isNaN(+m) &&
    !hindi.includes(m) &&
    !(
      'january february march april may june july august september october november december'
        .split(' ')
        .includes(m) ||
      months.includes(m) ||
      m === 'sept'
    )
  )
    return ''
  if (isNaN(+m))
    m = 1 + Math.max(hindi.indexOf(m), months.indexOf(m.slice(0, 3)))
  const stamp = [
    y,
    String(m).padStart(2, '0'),
    String(d).padStart(2, '0'),
  ].join('-')
  return valid(stamp) ? stamp : ''
}
export function inspect(raw) {
  const result = readNotice(raw)
  const lines = raw
    .trim()
    .split(/(?<=[.!?।])\s+|\n+/)
    .map((x) => x.trim())
    .filter(Boolean)
  const dates = [],
    details = []
  lines.forEach((line, i) => {
    const hits = [...line.matchAll(datePattern)]
    hits.forEach(({ 0: text, index }, j) => {
      const before = line.slice(
        j ? hits[j - 1].index + hits[j - 1][0].length : 0,
        index,
      )
      const deadline =
        /deadlines?|last date|due\b|closes?|closing|before|\bby\b|until|अंतिम|आखिरी/i.test(
          before,
        ) ||
        /तक/.test(line.slice(index + text.length, index + text.length + 18)) ||
        (/:\s*$/.test(lines[i - 1]) && /deadline|last date/i.test(lines[i - 1]))
      dates.push({ text, day: iso(text), i, deadline })
    })
    for (const [tag, re] of Object.entries({
      Eligibility: /eligib|students? (?:of|with)|only|minimum|पात्र|केवल/i,
      Location: /location|venue|room|hall|office|auditorium|block|स्थान|कक्ष/i,
      Instructions:
        /submit|must|bring|apply|register|required|जमा|आवेदन|अनिवार्य/i,
    })) {
      if (re.test(line)) details.push({ tag, i })
    }
  })
  for (const x of result.deadlines)
    if (!dates.some((d) => lines[d.i] === x.context))
      dates.push({
        text: x.date,
        day: '',
        i: lines.indexOf(x.context),
        deadline: true,
      })
  return {
    ...result,
    lines,
    dates,
    details,
    urgent:
      /urgent|तत्काल/i.test(raw) ||
      dates.some(
        (x) => x.deadline && distance(x.day) >= 0 && distance(x.day) <= 3,
      ),
  }
}
export const privateText = (s) =>
  /(?:\+?\d[\s()-]*){9,}|@|https?:|www\.|AIza[\w-]{16}|sk-[\w-]{12}|(?:password|api.?key|student.?id)\s*[:=]/i.test(
    s,
  )
export function clean(s, min = 2, max = 500) {
  if (
    typeof s !== 'string' ||
    s.trim().length < min ||
    s.length > max ||
    privateText(s)
  )
    throw Error(
      'Check the length and remove contact details, links or private identifiers.',
    )
  return s.trim()
}
const words = (s) =>
  new Set(
    s
      .toLowerCase()
      .match(/[\p{L}\p{M}]{3,}/gu)
      ?.filter(
        (x) =>
          ![
            'the',
            'and',
            'with',
            'found',
            'lost',
            'near',
            'has',
            'was',
            'this',
          ].includes(x),
      ),
  )
export function matches(x, items) {
  const overlap = (a, b) => [...words(a)].filter((w) => words(b).has(w))
  return items
    .filter((y) => x.type !== y.type && !x.claim && !y.claim)
    .map((y) => {
      const common = overlap(x.name + ' ' + x.detail, y.name + ' ' + y.detail)
      const place = overlap(x.place, y.place)
      return {
        item: y,
        score: common.length * 2 + place.length,
        why: common.length
          ? 'Shared details · ' +
            common.join(', ') +
            (place.length ? ' · Same area · ' + place.join(', ') : '')
          : '',
      }
    })
    .filter((x) => x.why)
    .sort((a, b) => b.score - a.score)
}
const categories = Object.keys(routes)
export function triage(text, chosen) {
  const i = [
    /wifi|wi-fi|internet|network|वाईफाई/i,
    /hostel|warden|हॉस्टल/i,
    /water|toilet|sanitation|leak|पानी/i,
    /power|electric|wire|light|repair|बिजली/i,
    /exam|grade|lecture|परीक्षा/i,
    /food|canteen|meal|खाना/i,
  ].findIndex((r) => r.test(text))
  const category = chosen || categories[i] || 'Other',
    department = routes[category]
  const priority =
    /danger|fire\b|spark|exposed|flood|unsafe|injur|urgent|खतरा/i.test(text)
      ? 'High'
      : /broken|outage|no |leak|down|unavailable|बंद/i.test(text)
        ? 'Medium'
        : 'Routine'
  return {
    category,
    priority,
    department,
    draft:
      'Subject — ' +
      category +
      '\n\nDear ' +
      department +
      ',\n\nI would like to report the following issue.\n' +
      text.trim() +
      '\n\nPlease investigate and let me know the next steps.\n\nThank you,\nA student',
  }
}
export const awardDate = (x) => '2027-01-' + x[5].split(' ')[0].padStart(2, '0')
export const facts = [
  [
    'Central Library',
    notices[1][2] + ' The library is beside Central Lawn.',
    'परीक्षा के दौरान सेंट्रल लाइब्रेरी रोज़ सुबह 8 से रात 11 बजे तक खुली है। कैंपस आईडी लाएँ। यह सेंट्रल लॉन के पास है।',
    /library|books?|लाइब्रेरी|पुस्तकालय/,
  ],
  [
    'Exam registration',
    notices[0][2],
    'छात्र पोर्टल पर 28 दिसंबर 2026 शाम 5 बजे तक परीक्षा फॉर्म जमा करें। विषय जाँच लें।',
    /exam|semester|परीक्षा/,
  ],
  [
    'Hostel circular',
    notices[2][2] + ' Residential Services is in Block B.',
    'सर्दियों में हॉस्टल में रहने के लिए 29 दिसंबर 2026 तक वार्डन को सूचित करें। आवास सेवा ब्लॉक बी में है।',
    /hostel|warden|हॉस्टल|छात्रावास/,
  ],
  [
    'IT Help Desk',
    'Connect to Oakbridge Student using your campus account. Report Wi-Fi issues under Complaints.',
    'कैंपस खाते से Oakbridge Student से जुड़ें। समस्या होने पर Complaints में Wi-Fi चुनें।',
    /wi.?fi|internet|वाईफाई/,
  ],
  [
    'Dining Services',
    'The Student Centre canteen serves meals daily from 8 AM to 8 PM.',
    'स्टूडेंट सेंटर में रोज़ सुबह 8 से रात 8 बजे तक भोजन मिलता है।',
    /canteen|food|meal|कैंटीन|खाना/,
  ],
  [
    'Shuttle guide',
    'The free shuttle runs every 30 minutes from Main Gate to the hostels via Central Lawn, 7 AM to 7 PM on weekdays.',
    'मुफ़्त बस सोमवार से शुक्रवार सुबह 7 से शाम 7 बजे तक हर 30 मिनट पर मुख्य द्वार से सेंट्रल लॉन होकर हॉस्टल जाती है।',
    /bus|shuttle|transport|बस/,
  ],
  [
    'Student Affairs',
    'Choose Complaints to draft and track a simulated report. No college receives it.',
    'Complaints में शिकायत का मसौदा और स्थिति देखें। किसी कॉलेज को शिकायत नहीं भेजी जाती।',
    /complaint|repair|शिकायत/,
  ],
  [
    'Lost & Found',
    'Search by name or location in Lost & Found. Describe a unique detail to claim a found item.',
    'Lost & Found में नाम या स्थान से खोजें और दावे के लिए पहचान की खास बात लिखें।',
    /lost|found|खोया/,
  ],
  [
    'Scholarship Finder',
    awards
      .map(
        ([n, d, m, i, a, t]) =>
          n +
          ' · ' +
          d +
          ' · ' +
          m +
          '% minimum · ' +
          (i ? 'income ≤ ₹' + i : 'any income') +
          ' · ₹' +
          a +
          ' · ' +
          t +
          ' 2027',
      )
      .join('\n'),
    awards
      .map(
        ([n, d, m, i, a, t]) =>
          n +
          ' · ' +
          { Any: 'सभी', Undergraduate: 'स्नातक', Postgraduate: 'स्नातकोत्तर' }[d] +
          ' · न्यूनतम ' +
          m +
          '% · ' +
          (i ? 'आय ≤ ₹' + i : 'कोई आय सीमा नहीं') +
          ' · ₹' +
          a +
          ' · ' +
          parseInt(t) +
          ' जनवरी 2027',
      )
      .join('\n'),
    /scholar|grant|horizon|merit|aspire|छात्रवृत्ति/,
  ],
  [
    'Event calendar',
    events.map(([n, m, d, t, p]) => [n, d, m, t, p].join(' · ')).join('\n'),
    'कार्यक्रम और स्थान\n' +
      events
        .map(([n, m, d, t, p]) =>
          [n, d, m === 'Dec' ? 'दिसंबर' : 'जनवरी', t, p].join(' · '),
        )
        .join('\n'),
    /event|fest|football|photograph|open mic|कार्यक्रम/,
  ],
  [
    'Notice board',
    notices.map((x) => x[2]).join('\n'),
    'परीक्षा फॉर्म 28 दिसंबर 2026 तक, हॉस्टल आवेदन 29 दिसंबर 2026 तक और मेरिट छात्रवृत्ति आवेदन 5 जनवरी 2027 तक जमा करें।',
    /notice|deadline|सूचना|अंतिम तिथि/,
  ],
]
export function lookup(q, previous = -1) {
  let index = facts.findIndex((x) => x[3].test(q.toLowerCase()))
  if (
    index < 0 &&
    /^(and )?(what time|where|when|how late|what about|कब|कहाँ|और |समय)( is it| does it (open|close|run)| on weekends| timings| है| खुलती है)?[ ?!.।]*$/i.test(
      q.trim(),
    )
  )
    index = previous
  return facts[index] ? index : -1
}
export function response(q, id) {
  const hi = /[\u0900-\u097f]/.test(q)
  const f = facts[id]
  return {
    id: f ? id : -1,
    message: f
      ? f[hi ? 2 : 1] +
        '\n\n' +
        (hi ? 'नमूना स्रोत' : 'Sample source') +
        ' · ' +
        f[0] +
        (hi
          ? '\nइसके अलावा जानकारी उपलब्ध नहीं है।'
          : '\nFurther details are unavailable.')
      : hi
        ? 'इस बारे में नमूना जानकारी उपलब्ध नहीं है।'
        : 'I don’t have that information. Try library hours, buses or scholarships.',
  }
}
