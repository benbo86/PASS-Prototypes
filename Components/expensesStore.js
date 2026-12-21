// Shared expenses linking mobile/expenses (the carer's app) and
// timesheets/expenses-review (the coordinator's Expenses page), so a demo can
// submit an expense on the phone, decide on it on the web, and see what the
// carer sees afterwards. Same idea as Components/leaveRequestsStore.js:
// localStorage, live across tabs and split-view panes, not across devices.
//
// The web list holds every carer's expenses; the app only ever shows
// Adrianna Janowski's (DEMO_EMPLOYEE). Statuses are the web's: Awaiting approval,
// Approved, Declined, Removed from timesheet. 'Waiting to send' is app-only
// (saved on the phone while offline) and the web never lists it. The app maps
// the web's words to its own, see mobile/expenses/src/data.js.
//
// A decision on one of Adrianna's expenses sends her a notification, stored
// in the holiday notification list so it shows in the Notifications centre and
// on the bell. Prototype only: expenses don't exist live yet.
import { useSyncExternalStore } from 'react'
import { DEMO_EMPLOYEE, addSharedNotification, removeSharedNotifications } from './leaveRequestsStore'

export { DEMO_EMPLOYEE }

const EXPENSES_KEY = 'pass-demo-expenses-v3' // v3: Rejected renamed Declined
const AUDIT_KEY = 'pass-demo-expenses-audit-v3'
const CHANGE_EVENT = 'pass-demo-expenses-change'

const TYPE_LABELS = { mileage: 'Mileage', parking: 'Parking', fares: 'Public transport', purchase: 'Purchase for customer', other: 'Other' }
// What the seeded approved expenses were paid/charged as. New ones awaiting approval start as pay only.
const SEED_PAY_CHARGE = { mileage: [true, true], parking: [true, false], fares: [true, false], purchase: [true, true], other: [true, false] }

const SUBMITTED = [
  '2026-12-17T08:41', '2026-12-16T19:05', '2026-12-16T14:22', '2026-12-16T09:10', '2026-12-15T18:30', '2026-12-15T12:48',
  '2026-12-14T20:15', '2026-12-14T16:02', '2026-12-12T11:37', '2026-12-11T17:55', '2026-12-10T10:20', '2026-12-09T15:44',
]

// verified: the visit's timesheet is already verified, so it can't be approved until unverified (AC 5)
// timesheet: employee in timesheets/filters/ (only Stephen Nicholls has a detail page there)
const SEED_RAW = [
  { id: 1,  employee: 'Adrianna Janowski', customer: 'Arthur Barrington', visit: 'Afternoon visit', date: '2026-12-17', start: '16:00', end: '17:00', type: 'purchase', amount: 2.24, miles: null, note: 'Coffee for Arthur', submitted: SUBMITTED[0], status: 'Awaiting approval', visitId: 'arthur-1217-pm' },
  { id: 2,  employee: 'Adrianna Janowski', customer: 'Hilary Buxton', visit: 'Tea visit', date: '2026-12-16', start: '17:15', end: '17:45', type: 'mileage', amount: 0.75, miles: 2.5, noReceipt: true, note: 'Trip to the shop', submitted: SUBMITTED[1], status: 'Awaiting approval', visitId: 'hilary-1216-pm' },
  { id: 3,  employee: 'Stephen Nicholls', customer: 'Margaret Wilson', visit: 'Morning care', date: '2026-12-16', start: '08:00', end: '08:45', type: 'parking', amount: 4.5, miles: null, note: 'Pay and display outside the house', submitted: SUBMITTED[2], status: 'Awaiting approval' },
  { id: 4,  employee: 'Rachel Clarke', customer: 'Dorothy Hughes', visit: 'Medication round', date: '2026-12-16', start: '12:00', end: '12:30', type: 'purchase', amount: 11.8, miles: null, note: 'Prescription collection charge', submitted: SUBMITTED[3], status: 'Awaiting approval', verified: true, attachment: { name: 'prescription-charge.pdf', kind: 'file' } },
  { id: 5,  employee: 'Stephen Nicholls', customer: 'Robert Taylor', visit: 'Evening care', date: '2026-12-15', start: '18:00', end: '18:45', type: 'fares', amount: 3.4, miles: null, note: 'Bus to the visit, car in garage', submitted: SUBMITTED[4], status: 'Awaiting approval', verified: true },
  { id: 6,  employee: 'Louise Patel', customer: 'Patricia Moore', visit: 'Social visit', date: '2026-12-15', start: '14:00', end: '15:00', type: 'purchase', amount: 6.2, miles: null, note: 'Birthday card and stamp', submitted: SUBMITTED[5], status: 'Awaiting approval' },
  { id: 7,  employee: 'Tom Briggs', customer: 'Frank Harrison', visit: 'Afternoon visit', date: '2026-12-14', start: '16:30', end: '17:30', type: 'mileage', amount: 4.2, miles: 14, noReceipt: true, note: 'Took Frank to the pharmacy', submitted: SUBMITTED[6], status: 'Awaiting approval' },
  { id: 8,  employee: 'Anita Bradley', customer: 'Jean Campbell', visit: 'Morning care', date: '2026-12-14', start: '08:30', end: '09:15', type: 'other', amount: 9.99, miles: null, note: 'Replacement pill organiser', submitted: SUBMITTED[7], status: 'Awaiting approval' },
  { id: 9,  employee: 'Pauline Steed', customer: 'Helen Davies', visit: 'Night check', date: '2026-12-12', start: '22:00', end: '22:30', type: 'parking', amount: 2.0, miles: null, note: '', submitted: SUBMITTED[8], status: 'Approved', actionedBy: 'Grace Okafor', actionedAt: '2026-12-13T09:12' },
  { id: 10, employee: 'Mike Fenwick', customer: 'Thomas Clarke', visit: 'Lunch visit', date: '2026-12-11', start: '12:30', end: '13:00', type: 'purchase', amount: 2.0, miles: null, note: 'Milk', submitted: SUBMITTED[9], status: 'Approved', verified: true, actionedBy: 'Priya Shah', actionedAt: '2026-12-12T08:40' },
  { id: 11, employee: 'Alex Jones', customer: 'Susan Roberts', visit: 'Morning care', date: '2026-12-10', start: '07:30', end: '08:15', type: 'parking', amount: 4.5, miles: null, note: 'Parking outside the house', submitted: SUBMITTED[10], status: 'Declined', reason: "Parking isn't claimable for this customer", actionedBy: 'Priya Shah', actionedAt: '2026-12-11T10:05' },
  { id: 12, employee: 'Kira Oswell', customer: 'James Anderson', visit: 'Personal hygiene', date: '2026-12-09', start: '09:00', end: '09:45', type: 'purchase', amount: 14.0, miles: null, note: 'Shopping', submitted: SUBMITTED[11], status: 'Declined', reason: 'No receipt attached. Please add a new expense with the receipt photo.', actionedBy: 'Grace Okafor', actionedAt: '2026-12-10T11:30' },
  // Adrianna's other two, so the app has one of each outcome. 14 was approved for less than she asked, with the coordinator's reason.
  { id: 14, employee: 'Adrianna Janowski', customer: 'Hilary Buxton', visit: 'Tea visit', date: '2026-12-16', start: '17:15', end: '17:45', type: 'purchase', amount: 2.0, submittedAmount: 2.5, amountNote: 'The receipt shows £2.00.', miles: null, note: 'Milk', submitted: '2026-12-16T18:10', status: 'Approved', actionedBy: 'Priya Shah', actionedAt: '2026-12-17T08:20', visitId: 'hilary-1216-pm' },
  { id: 15, employee: 'Adrianna Janowski', customer: 'Arthur Barrington', visit: 'Morning visit', date: '2026-12-14', start: '08:00', end: '08:45', type: 'parking', amount: 4.5, miles: null, note: 'Parking outside the house', submitted: '2026-12-14T09:30', status: 'Declined', reason: "Parking isn't claimable for this customer", actionedBy: 'Priya Shah', actionedAt: '2026-12-15T10:15', visitId: 'arthur-1214-am' },
  { id: 13, employee: 'Justin Keller', customer: 'Patricia Moore', visit: 'Evening care', date: '2026-12-08', start: '18:00', end: '18:45', type: 'purchase', amount: 5.5, miles: null, note: 'Bread and milk', submitted: '2026-12-08T19:10', status: 'Removed from timesheet', actionedBy: 'Grace Okafor', actionedAt: '2026-12-10T14:20' },
]

// A carer deleted this in the app while it was awaiting approval, so it left the list. History keeps the record.
const SEED_AUDIT = [
  { id: 'w1', when: '16 Dec 2026, 18:02', who: 'Carer (in the app)', employee: 'Louise Patel', expense: 'Parking £3.00', decision: 'Withdrawn', reason: '' },
]


const SEED_EXPENSES = SEED_RAW.map(e => {
  const [pay, charge] = SEED_PAY_CHARGE[e.type]
  return e.status === 'Awaiting approval' ? { payEmployee: true, chargeFunder: false, ...e } : { payEmployee: pay, chargeFunder: charge, ...e }
})

// ── Storage (same pattern as leaveRequestsStore) ───────────────────
const cache = {}
function read(key, fallback) {
  let raw = null
  try { raw = localStorage.getItem(key) } catch { /* storage blocked: seed */ }
  const c = cache[key]
  if (c && c.raw === raw) return c.value
  let value = fallback
  try { if (raw) value = JSON.parse(raw) } catch { /* corrupt: seed */ }
  cache[key] = { raw, value }
  return value
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage blocked */ }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}
const readExpenses = () => read(EXPENSES_KEY, SEED_EXPENSES)
const readAudit = () => read(AUDIT_KEY, SEED_AUDIT)
function subscribe(callback) {
  const onStorage = e => { if (e.key === null || e.key === EXPENSES_KEY || e.key === AUDIT_KEY) callback() }
  window.addEventListener('storage', onStorage)
  window.addEventListener(CHANGE_EVENT, callback)
  return () => { window.removeEventListener('storage', onStorage); window.removeEventListener(CHANGE_EVENT, callback) }
}

export function useExpenses() { return useSyncExternalStore(subscribe, readExpenses, () => SEED_EXPENSES) }
export function useExpenseAudit() { return useSyncExternalStore(subscribe, readAudit, () => SEED_AUDIT) }

// updater: the same shape as a React setState function.
export function updateExpenses(updater) { write(EXPENSES_KEY, updater(readExpenses())) }
export function addAudit(entries) { write(AUDIT_KEY, [...entries, ...readAudit()]) }

export function addExpense(record) {
  const id = `app-${Date.now()}`
  write(EXPENSES_KEY, [{ id, status: 'Awaiting approval', payEmployee: true, chargeFunder: false, ...record }, ...readExpenses()])
  return id
}

const money = n => `£${Number(n).toFixed(2)}`
// The prototypes' fixed "today" (Thu 17 Dec 2026), with the real time of day.
const stampNow = () => `17 Dec 2026, ${new Date().toTimeString().slice(0, 5)}`

// The carer deleted it in the app while it was awaiting approval: it leaves the
// web list, and History keeps a record.
export function withdrawExpense(id) {
  const e = readExpenses().find(x => x.id === id)
  if (!e) return
  write(EXPENSES_KEY, readExpenses().filter(x => x.id !== id))
  if (e.status === 'Awaiting approval') {
    addAudit([{ id: `${id}-w-${Date.now()}`, when: stampNow(), who: 'Carer (in the app)', employee: e.employee, expense: `${TYPE_LABELS[e.type]} ${money(e.submittedAmount ?? e.amount)}`, decision: 'Withdrawn', reason: '' }])
  }
}

// The carer clears a declined expense from her list. The office still has it.
export function hideFromCarer(id) {
  updateExpenses(list => list.map(x => (x.id === id ? { ...x, hiddenFromCarer: true } : x)))
}

// Sent when the office approves or declines one of Adrianna's expenses.
// outcome: 'Approved' | 'Declined'. Other carers' expenses send nothing here:
// the prototype only has one signed-in carer.
// Push notification wording (pushTitle/pushBody) follows the live holiday request
// push notifications. No customer name or note: it can show on a locked phone.
const PUSH_TYPE = { mileage: 'mileage expense', parking: 'parking expense', fares: 'public transport expense', purchase: 'purchase expense', other: 'expense' }
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const dayMonth = iso => { const [, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS_LONG[m - 1]}` }
const shortDate = iso => { const [y, m, d] = iso.split('-').map(Number); return `${String(d).padStart(2, '0')} ${MONTHS_SHORT[m - 1]} ${y}` }

export function notifyCarer(expense, outcome) {
  if (expense.employee !== DEMO_EMPLOYEE) return
  const at = new Date().toISOString()
  const approved = outcome === 'Approved'
  const submitted = expense.submittedAmount ?? expense.amount
  const changed = approved && expense.submittedAmount != null && expense.submittedAmount !== expense.amount
  const reason = approved ? (changed ? expense.amountNote || null : null) : expense.reason || null
  const visit = `the visit on ${dayMonth(expense.date)}, ${expense.start} - ${expense.end}`
  const lead = `Your ${PUSH_TYPE[expense.type] || 'expense'} of ${money(submitted)} for ${visit} has been`
  addSharedNotification({
    id: `n-exp-${expense.id}-${outcome}-${Date.parse(at)}`,
    requestId: expense.id,
    type: approved ? 'expense_approved' : 'expense_declined',
    at,
    // Notification centre row, laid out like the holiday ones: visit date in bold, then type and amount.
    dateRange: shortDate(expense.date),
    expenseType: TYPE_LABELS[expense.type],
    amount: money(approved ? expense.amount : submitted),
    amountWas: changed ? money(submitted) : null,
    reason,
    pushTitle: approved ? 'Expense approved' : 'Expense declined',
    pushBody: approved
      ? (changed ? `${lead} approved as ${money(expense.amount)}${reason ? ` - ${reason}` : ''}` : `${lead} approved.`)
      : `${lead} declined${reason ? ` - ${reason}` : '.'}`,
  })
}

export function resetExpenses() {
  try { localStorage.removeItem(EXPENSES_KEY); localStorage.removeItem(AUDIT_KEY) } catch { /* storage blocked */ }
  removeSharedNotifications('expense_')
  window.dispatchEvent(new Event(CHANGE_EVENT))
}
