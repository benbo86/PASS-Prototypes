// Dummy data for the Finance > Visits Summary page (AIOP-25980). The live page
// lists each customer's recurring visits (not dated bookings). Customer names
// are all invented. `null` in careType / funder / chargeSheet means "not set",
// which the live page shows as "-" and is common while onboarding.

export const CARE_TYPES = ['Domiciliary', 'Domiciliary Band B', 'Discharge to assess', 'End of life', 'Live-in', 'Respite']
export const FUNDER_TYPES = ['Private', 'Local authority', 'Clinical Commissioning Group']
// The first five are on visits; the last three exist but aren't linked to any visit yet ("inactive")
export const FUNDER_LIST = [
  { name: 'Brookvale Adult Services', type: 'Local authority' },
  { name: 'Marian Ashdown', type: 'Private' },
  { name: 'Colin Redfern (T)', type: 'Private' },
  { name: 'Southgate NHS Trust', type: 'Clinical Commissioning Group' },
  { name: 'Harlow Care Commissioning', type: 'Clinical Commissioning Group' },
  { name: 'Eastfield Council', type: 'Local authority' },
  { name: 'Ridgeway Health Partnership', type: 'Clinical Commissioning Group' },
  { name: 'Anya Petrov', type: 'Private' },
]
export const FUNDERS = FUNDER_LIST.map(f => f.name)
export const CHARGE_SHEETS = ['Brookvale Funded 2026', 'Private Dom Care Band B', 'Discharge to assess', 'End of life', 'Live-in Band B', 'Nail trim', 'Harlow Band A', 'Harlow Band B']
// Pay rate sheets are optional on a visit
export const PAY_SHEETS = ['Standard pay 2026', 'Weekend uplift', 'Live-in pay']
// "Complete" = care type, funder and charge rate sheet all set (pay rate sheet is optional)
export const isComplete = v => v.careType != null && v.funder != null && v.chargeSheet != null
export const CADENCES = ['Daily', 'Weekly', 'Custom (Weekly)']
export const STATUSES = ['Active', 'Inactive']
export const NOT_SET = 'Not set'

const CUSTOMERS = [
  'Margaret Holloway', 'Arthur Barrington', 'Dorothy Fenn', 'Walter Prince', 'Edith Marlow', 'George Tilley',
  'Joan Ashby', 'Harold Quinn (LI)*', 'Beryl Seaton', 'Cyril Dunmore', 'Nancy Whitlow D2A', 'Frank Aldous (M/D)',
  'Irene Castle', 'Leonard Pike', 'Maud Ferrers', 'Stanley Orme (T)', 'Violet Drayton', 'Reginald Cobb',
]

// [visit name, from, duration]
const VISITS = [
  ['Morning Assessment and Support Visit', '07:00', '45m'],
  ['Lunchtime Assessment and Support Visit', '12:00', '45m'],
  ['Teatime Assessment and Support Visit', '17:00', '45m'],
  ['Bedtime Assessment and Support Visit', '20:00', '45m'],
  ['Morning Visit', '08:30', '1h'],
  ['Evening Visit', '18:00', '30m'],
  ['Fingernail Cutting', '10:00', '30m'],
  ['Live-in Day', '09:00', '6h'],
]
const STARTS = ['11/07/2022', '08/11/2024', '06/05/2026', '01/06/2026', '07/10/2026', '04/11/2026']

// A small deterministic pseudo-random so the data is the same on every load
let seed = 7
const rnd = n => { seed = (seed * 9301 + 49297) % 233280; return Math.floor((seed / 233280) * n) }

export const INITIAL_VISITS = (() => {
  const rows = []
  let id = 1
  CUSTOMERS.forEach((customer, ci) => {
    const count = 3 + rnd(4)
    // Some customers were set up in full, others are mid-onboarding with gaps
    const onboarded = ci % 3 !== 0
    const careType = CARE_TYPES[rnd(CARE_TYPES.length)]
    const funder = FUNDERS[rnd(5)]
    const sheet = CHARGE_SHEETS[rnd(CHARGE_SHEETS.length)]
    const pay = rnd(3) === 0 ? PAY_SHEETS[rnd(PAY_SHEETS.length)] : null
    for (let i = 0; i < count; i++) {
      const [name, from, dur] = VISITS[(ci + i) % VISITS.length]
      const gap = !onboarded && rnd(3) > 0
      const start = STARTS[rnd(STARTS.length)]
      rows.push({
        id: id++,
        customer,
        visitName: name,
        careType: gap && rnd(2) ? null : careType,
        from, dur,
        cadence: CADENCES[rnd(10) > 7 ? rnd(3) : 1],
        start,
        end: 'Ongoing',
        status: ci % 5 === 0 ? 'Inactive' : 'Active',
        funder: gap && rnd(2) ? null : funder,
        chargeSheet: gap ? null : sheet,
        payRateSheet: pay,
        // Visits from before 2026 have timesheets that finance has verified, so they can't be changed
        verified: ['11/07/2022', '08/11/2024'].includes(start) && rnd(3) > 0,
      })
      const last = rows[rows.length - 1]
      // Verified timesheets whose invoice and/or pay advice has already gone out
      last.sent = last.verified && rnd(2) === 0
    }
  })
  return rows.sort((a, b) => a.customer.localeCompare(b.customer) || a.from.localeCompare(b.from))
})()
