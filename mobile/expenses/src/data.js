// ─── Carer expenses (AIOP-26002 iOS, AIOP-5830 Android) ──────────
// Dummy data. "Today" is fixed to match the web Expenses page (Thu 17 Dec 2026)
// so the two prototypes tell one story and the dates never drift.

export const TODAY = '2026-12-17'
// Expenses can be added to a visit up to this many days after it (the
// ticket's AC 1). Which visits the app actually holds is a separate sync
// window — an open question on the ticket.
export const CLAIM_WINDOW_DAYS = 14

// Mileage is paid at a fixed office rate, so the carer enters miles, not £.
export const MILEAGE_RATE = 0.3

// The office sets these in Roster Settings; the app just lists them.
export const TYPES = [
  { key: 'mileage', label: 'Mileage' },
  { key: 'parking', label: 'Parking' },
  { key: 'fares', label: 'Public transport' },
  { key: 'purchase', label: 'Purchase for customer' },
  { key: 'other', label: 'Other' },
]

// customerId matches Components/customersData.js.
export const VISITS = [
  { id: 'arthur-1217-pm', customerId: 'arthur-barrington', visitType: 'Afternoon visit', date: '2026-12-17', start: '16:00', end: '17:00', status: 'inProgress' },
  { id: 'hilary-1217-am', customerId: 'hilary-buxton', visitType: 'Morning tea visit', date: '2026-12-17', start: '09:00', end: '09:30', status: 'complete' },
  { id: 'arthur-1216-pm', customerId: 'arthur-barrington', visitType: 'Afternoon visit', date: '2026-12-16', start: '17:15', end: '17:45', status: 'complete' },
  { id: 'hilary-1216-pm', customerId: 'hilary-buxton', visitType: 'Tea visit', date: '2026-12-16', start: '17:15', end: '17:45', status: 'complete' },
  { id: 'arthur-1214-am', customerId: 'arthur-barrington', visitType: 'Morning visit', date: '2026-12-14', start: '08:00', end: '08:45', status: 'complete' },
  { id: 'arthur-1130-pm', customerId: 'arthur-barrington', visitType: 'Afternoon visit', date: '2026-11-30', start: '16:00', end: '17:00', status: 'complete' },
]

// ─── helpers ─────────────────────────────────────────────────────
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function parts(iso) { const [y, m, d] = iso.split('-').map(Number); return { y, m, d } }
function ordinal(n) {
  if (n > 3 && n < 21) return `${n}th`
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`
}

// 20th Jul
export function fmtShort(iso) { const { m, d } = parts(iso); return `${ordinal(d)} ${MONTHS[m - 1]}` }
// 20/07/2025
export function fmtNumeric(iso) { const { y, m, d } = parts(iso); return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}` }
// Mon 21 July 2025 (Today)
export function fmtDayHeading(iso) {
  const { y, m, d } = parts(iso)
  const dow = DAYS[new Date(y, m - 1, d).getDay()]
  return `${dow} ${d} ${MONTHS_LONG[m - 1]} ${y}${iso === TODAY ? ' (Today)' : ''}`
}
export function daysBefore(iso) {
  const a = new Date(...Object.values(parts(TODAY)).map((v, i) => (i === 1 ? v - 1 : v)))
  const b = new Date(...Object.values(parts(iso)).map((v, i) => (i === 1 ? v - 1 : v)))
  return Math.round((a - b) / 86400000)
}
export function canClaim(visit) { return daysBefore(visit.date) <= CLAIM_WINDOW_DAYS }
// The app's words for what the web (Components/expensesStore.js) calls things.
// An expense taken off the timesheet after approval still reads Approved here:
// the carer isn't told (an open question on AIOP-26003).
const APP_STATUS = { 'Awaiting approval': 'Awaiting approval', 'Waiting to send': 'Waiting to send', Approved: 'Approved', 'Removed from timesheet': 'Approved', Declined: 'Declined' }
// One shared expense as the app shows it. `amount` is what the carer submitted
// until it's approved; once approved it's the approved amount, with
// `submittedAmount` alongside it if the office changed it.
export function toAppExpense(e) {
  const approved = APP_STATUS[e.status] === 'Approved'
  const changed = e.submittedAmount != null && e.submittedAmount !== e.amount
  return {
    id: e.id, type: e.type, miles: e.miles || undefined, description: e.note, visitId: e.visitId,
    requested: e.submitted.slice(0, 10), status: APP_STATUS[e.status], reason: e.reason, receipt: !e.noReceipt,
    amount: approved || !changed ? e.amount : e.submittedAmount,
    submittedAmount: approved && changed ? e.submittedAmount : undefined,
    amountNote: approved && changed ? e.amountNote : undefined,
  }
}
export function money(n) { return `£${n.toFixed(2)}` }
export function visitTimes(v) { return `${v.start} - ${v.end}` }

// The earliest date an expense can be claimed for (14 days before today).
export const EARLIEST_CLAIM_DATE = (() => {
  const { y, m, d } = parts(TODAY)
  const dt = new Date(y, m - 1, d - CLAIM_WINDOW_DAYS)
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
})()

export function duration(v) {
  const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
  const mins = toMin(v.end) - toMin(v.start)
  const h = Math.floor(mins / 60), m = mins % 60
  return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`
}
