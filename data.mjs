export const notices = [
  [
    'Semester exam registration open',
    'Academic',
    'Register for the end-semester exams through the student portal. Submit the form by 28 December 2026 at 5 PM. Check your subjects before submitting.',
    'book',
  ],
  [
    'Library hours extended for finals',
    'Library',
    'During finals, the Central Library is open from 8 AM to 11 PM every day. Bring your campus ID for entry.',
    'library',
  ],
  [
    'Winter break hostel guidelines',
    'Hostel',
    'Residents staying over winter break should notify their warden. Last date to apply: 29 December 2026.',
    'home',
  ],
  [
    'Merit scholarship applications',
    'Finance',
    'Submit your transcript to the Aid Office by 5 January 2027 to apply for the Horizon Merit Award.',
    'cap',
  ],
]
export const events = [
  [
    'TechFest 2026',
    'Dec',
    '26',
    '10:00 AM',
    'Main Auditorium',
    'Explore student robotics projects and join a hands-on coding workshop.',
  ],
  [
    'Photography walk',
    'Dec',
    '28',
    '4:00 PM',
    'Central Lawn',
    'Meet the camera club for a guided golden-hour walk. Phones welcome.',
  ],
  [
    'Inter-department football cup',
    'Dec',
    '30',
    '9:00 AM',
    'Sports Ground',
    'Cheer for your department in the winter finals.',
  ],
  [
    'Open mic night',
    'Jan',
    '08',
    '6:00 PM',
    'Student Centre',
    'Share a poem, a story or a short comedy set.',
  ],
]
export const routes = {
  'Wi-Fi & internet': 'IT Help Desk',
  'Hostel & accommodation': 'Residential Services',
  'Water & sanitation': 'Facilities Department',
  'Electricity & repairs': 'Campus Maintenance',
  'Academic issues': 'Academic Office',
  'Canteen & food': 'Dining Services',
  Other: 'Student Affairs',
}
export const awards = [
  ['Horizon Merit Award', 'Undergraduate', 85, null, 30000, '5 Jan'],
  ['Aspire Access Grant', 'Any', 60, 300000, 20000, '12 Jan'],
  ['Discovery Research Fund', 'Postgraduate', 75, null, 45000, '18 Jan'],
  ['Oakbridge Scholars', 'Undergraduate', 70, 550000, 25000, '31 Jan'],
]
export function eligible([, degree, score, income], d, s, i) {
  return (
    (!d || degree === 'Any' || degree === d) &&
    (s === '' || +s >= score) &&
    (i === '' || !income || +i <= income)
  )
}
export const items = [
  {
    name: 'Black wireless earbuds',
    type: 'Found',
    place: 'Central Library',
    detail: 'In a black charging case.',
  },
  {
    name: 'Blue backpack',
    type: 'Lost',
    place: 'Sports Ground',
    detail: 'Small canvas bag with a front pocket.',
  },
  {
    name: 'Steel water bottle',
    type: 'Found',
    place: 'Canteen',
    detail: 'Silver, with a green lid.',
  },
]
export const matchItem = (x, q, t) =>
  (!t || x.type === t) &&
  [x.name, x.place, x.detail]
    .join(' ')
    .toLowerCase()
    .includes(q.trim().toLowerCase())
export function claim(item, proof) {
  if (item.claim || !proof || proof.trim().length < 5)
    throw Error('Provide a distinguishing detail of at least 5 characters.')
  return { ...item, claim: proof.trim() }
}
export const stages = ['Submitted', 'In review', 'Resolved']
export function ticket(category, details, id) {
  if (!Object.hasOwn(routes, category) || details.trim().length < 10)
    throw Error(
      'Select a category and describe the issue in at least 10 characters.',
    )
  return {
    id,
    category,
    details: details.trim(),
    department: routes[category],
    stage: 0,
  }
}
export function readNotice(raw) {
  const value = raw.trim()
  if (value.length < 10 || value.length > 10000)
    throw Error('Paste a notice of 10 to 10,000 characters.')
  const lines = value
    .split(/(?<=[.!?।])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean)
  const dates =
    /(?:\b\d{4}-\d{1,2}-\d{1,2}|\b\d{1,2}[./-]\d{1,2}(?:[./-]\d{2,4})?|\b\d{1,2}(?:st|nd|rd|th)?[ -]+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?(?:[ ,-]+\d{4})?|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? \d{1,2}(?:st|nd|rd|th)?(?:[ ,]+\d{4})?|\d{1,2} (?:जनवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर)(?: \d{4})?|\b(?:tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b)(?:[ ,]*(?:at |by )?\d{1,2}(?::\d{2})?\s*(?:am|pm|बजे))?/gi
  const cue =
    /deadline|last date|due\b|closes?|closing|before|\bby\b|no later|until|अंतिम|आखिरी|तक/i
  const deadlines = []
  lines.forEach((line, i) => {
    for (const clause of line.split(/;|\s+and\s+(?=\w+ (?:by|before))/i)) {
      const found = clause.match(dates)
      if (
        found &&
        (cue.test(clause) ||
          (cue.test(lines[i - 1] || '') && /[:：]$/.test(lines[i - 1])))
      )
        deadlines.push({ date: found.at(-1), context: line })
    }
  })
  const main = [
    lines[0],
    ...lines
      .slice(1)
      .filter((l) => /submit|apply|register|must|required|जमा|आवेदन/i.test(l)),
    ...lines.slice(1),
  ]
  const summary = [...new Set(main)].slice(0, 2).join(' ')
  return {
    summary: summary.length > 350 ? summary.slice(0, 347) + '…' : summary,
    deadlines,
  }
}
