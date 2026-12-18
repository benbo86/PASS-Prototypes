// Shared holiday-request records linking mobile/holidays (the employee's app)
// and schedule/leave-requests (the office's Holiday Requests table), so a
// demo can submit a request on one and action it on the other — plus the
// holiday notifications those office decisions send her (shown in
// mobile/notifications and counted on every mobile prototype's bell).
//
// Lives in localStorage, so every page sees the same data when open in the
// same browser. Other tabs pick changes up live via the `storage` event, and
// a same-tab change notifies via a custom event. Not shared across devices or
// people (that would need Firestore), which suits a facilitated demo:
// nothing one session does leaks into anyone else's.
//
// Records use the office's status vocabulary (Awaiting Approval,
// Awaiting Cancellation…). The mobile app maps to its own sentence-case
// wording (Awaiting approval…) when it reads them — see mobile/holidays/src/data.js.
import { useSyncExternalStore } from 'react'

const REQUESTS_KEY = 'pass-demo-leave-requests-v12'
const NOTIFICATIONS_KEY = 'pass-demo-holiday-notifications-v3'
const SCHEME_KEY = 'pass-demo-holiday-scheme'
const CHANGE_EVENT = 'pass-demo-leave-requests-change'

// The employee the mobile app is signed in as (Components/AccountScreen.jsx).
export const DEMO_EMPLOYEE = 'Adrianna Janowski'

// A real employee has one holiday scheme. The mobile app's demo toggle
// switches Adrianna between the two, and the web table shows her requests
// for whichever scheme is selected, so both sides always tell one story.
export const SCHEMES = ['days', 'hours']

// Seed = one request in each status, per scheme, plus two more Approved
// ones (one already started).
// Dated just before "today" in the prototypes (mid-Oct 2026) so they're the
// most recently submitted rows and sit at the top of the web table, which
// sorts newest first.
// The two Approved ones show the office approving less than she asked for,
// with a note: 3 keeps her dates but only takes the days she works
// (workedDays); 7 shortens the dates (requestedFrom/To is what she asked for).
const at = (iso, time = '10:30') => `${iso}T${time}:00`
const SEED_SHAPES = [
  { n: 1, fromDate: '2026-11-02', toDate: '2026-11-02', status: 'Awaiting Approval', submitted: at('2026-10-12', '08:47') },
  { n: 2, fromDate: '2026-10-23', toDate: '2026-10-23', status: 'Awaiting Cancellation', submitted: at('2026-09-28', '19:22'), actionedBy: 'Priya Shah', actionedAt: at('2026-09-29', '09:15'), cancellationRequestedAt: at('2026-10-14', '18:40'), cancellationReason: "My son's school inset day has moved, so I don't need the morning off now." },
  { n: 3, fromDate: '2026-12-21', toDate: '2026-12-25', status: 'Approved', submitted: at('2026-10-05', '13:05'), actionedBy: 'Grace Okafor', actionedAt: at('2026-10-06', '14:00'), workedDays: 3, dayAmounts: { '2026-12-21': 1, '2026-12-22': 1, '2026-12-23': 0, '2026-12-24': 0, '2026-12-25': 1 }, approvalNote: "You don't work Wednesdays or Thursdays, so those days aren't taken from your entitlement.",
    // The office later moved the start a day earlier, which added a day she works.
    previousFrom: '2026-12-22', previousTo: '2026-12-25', previousWorkedDays: 2, changedAt: at('2026-11-02', '10:30'), changedBy: 'Grace Okafor' },
  { n: 7, fromDate: '2026-11-30', toDate: '2026-12-02', requestedFrom: '2026-11-30', requestedTo: '2026-12-04', status: 'Approved', submitted: at('2026-10-09', '11:20'), actionedBy: 'Priya Shah', actionedAt: at('2026-10-10', '10:05'), workedDays: 3, dayAmounts: { '2026-11-30': 1, '2026-12-01': 1, '2026-12-02': 1 }, approvalNote: 'We can only cover your visits Monday to Wednesday that week.' },
  // Already started, so her app no longer offers to cancel it. Its timesheet
  // record has been verified, so the web's Edit and Cancel are disabled
  // (AIOP-25000).
  { n: 8, fromDate: '2026-10-19', toDate: '2026-10-20', status: 'Approved', timesheetVerified: true, dayAmounts: { '2026-10-19': 1, '2026-10-20': 1 }, submitted: at('2026-09-20', '17:30'), actionedBy: 'Grace Okafor', actionedAt: at('2026-09-21', '09:40') },
  { n: 4, fromDate: '2026-10-30', toDate: '2026-10-30', status: 'Declined', submitted: at('2026-10-01', '07:58'), reason: 'Insufficient staff cover for the requested date', actionedBy: 'Priya Shah', actionedAt: at('2026-10-02', '11:45') },
  { n: 5, fromDate: '2026-11-06', toDate: '2026-11-06', status: 'Cancelled', submitted: at('2026-09-24', '16:41'), reason: null, actionedBy: 'Alex Morgan', actionedAt: at('2026-09-30', '16:30'), cancelledFrom: 'Awaiting Cancellation', approvedBy: 'Grace Okafor', approvedAt: at('2026-09-25', '11:10'), cancellationRequestedAt: at('2026-09-29', '20:05'), cancellationReason: "I'd like to move this to the following Friday instead." },
  { n: 6, fromDate: '2026-11-13', toDate: '2026-11-13', status: 'Withdrawn', submitted: at('2026-10-07', '18:12'), withdrawnAt: at('2026-10-08', '07:40') },
]
// A request is one continuous span, as on the web's add-holiday form: the
// start time goes with the first date and the end time with the last, and
// either can be left out (the start or end of that day). Request 2 is
// 09:00–13:00 on one day; the rest are whole days, except the hours
// scheme's request 1, an overnight shift (20:00 to 08:00 the next day).
const DAYS_AMOUNTS = { 1: 1, 2: 0.5, 3: 5, 4: 1, 5: 1, 6: 1, 8: 2 }
const SEED_REQUESTS = SEED_SHAPES.flatMap(({ n, workedDays, previousWorkedDays, dayAmounts, ...s }) => {
  const halfDay = n === 2
  return [
    {
      ...s, id: `days-${n}`, contract: 'days',
      ...(halfDay ? { startTime: '09:00', endTime: '13:00' } : {}),
      amount: workedDays ?? DAYS_AMOUNTS[n],
      ...(previousWorkedDays != null ? { previousAmount: previousWorkedDays } : {}),
      ...(dayAmounts ? { dayDeductions: dayAmounts } : {}),
    },
    n === 1
      ? { ...s, id: 'hours-1', contract: 'hours', toDate: '2026-11-03', startTime: '20:00', endTime: '08:00', amount: 12 }
      : {
        ...s, id: `hours-${n}`, contract: 'hours',
        ...(halfDay ? { startTime: '09:00', endTime: '13:00' } : {}),
        amount: (workedDays ?? spanDays(s.fromDate, s.toDate)) * (halfDay ? 4 : 8),
        ...(previousWorkedDays != null ? { previousAmount: previousWorkedDays * 8 } : {}),
        ...(dayAmounts ? { dayDeductions: Object.fromEntries(Object.entries(dayAmounts).map(([k, v]) => [k, v * 8])) } : {}),
      },
  ]
}).map(r => ({
  startTime: null, endTime: null, reason: null, actionedBy: null, actionedAt: null,
  // Who approved it, kept separately from actionedBy (the latest decision)
  // so the web's history popover can still show the approval once the
  // holiday has been kept or cancelled.
  ...(r.status === 'Approved' || r.status === 'Awaiting Cancellation' ? { approvedBy: r.actionedBy, approvedAt: r.actionedAt } : {}),
  ...r, employee: DEMO_EMPLOYEE,
}))

export function spanDays(fromIso, toIso) {
  return Math.max(1, Math.round((new Date(toIso) - new Date(fromIso)) / 86400000) + 1)
}

// A request's times in words, for the line under its dates (web table, app
// card). No times is "All day". Approving fills in 00:00 / 23:59 for a
// missing time, which reads the same as no time, so it's never shown.
// A request spanning several days names the day each time goes with.
export function requestTimesText(r, sep = ' – ') {
  const start = r.startTime && r.startTime !== '00:00' ? r.startTime : null
  const end = r.endTime && r.endTime !== '23:59' ? r.endTime : null
  if (!start && !end) return 'All day'
  if (r.fromDate === r.toDate) {
    if (start && end) return `${start}${sep}${end}`
    return start ? `From ${start}` : `Until ${end}`
  }
  const day = iso => { const [, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]}` }
  if (start && end) return `${start} on ${day(r.fromDate)}${sep}${end} on ${day(r.toDate)}`
  return start ? `From ${start} on ${day(r.fromDate)}` : `Until ${end} on ${day(r.toDate)}`
}

// ── Notifications ──────────────────────────────────────────────────
// One per office decision, snapshotting the request as it was then (a
// request can be approved and later cancelled — two notifications).
//   read: the centre's unread dot, and what the footer bell counts (as for
//     the live app's other notifications). Cleared by tapping the
//     notification or Mark all as read; opening the Notification Centre
//     doesn't clear it.
//   seen: no longer counted on the bell; kept alongside `read`.
// Opening her Holidays list reads that request's notifications.
const NOTIFICATION_TYPES = {
  Approved: 'holiday_approved',
  Declined: 'holiday_declined',
  Cancelled: 'holiday_cancelled',
  Kept: 'holiday_cancellation_declined',
  // An approved holiday edited afterwards (dates, times or the amount taken).
  Changed: 'holiday_changed',
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
function fmtIso(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return `${String(d).padStart(2, '0')} ${MONTHS[m - 1]} ${y}`
}
export function fmtIsoRange(fromIso, toIso) {
  return fromIso === toIso ? fmtIso(fromIso) : `${fmtIso(fromIso)} – ${fmtIso(toIso)}`
}
export function fmtAmount(amount, contract) {
  return contract === 'hours' ? `${amount} hr${amount === 1 ? '' : 's'}` : `${amount} ${amount === 1 ? 'day' : 'days'}`
}

// outcome: Approved / Declined / Cancelled, or Kept (a cancellation request
// the office turned down — the holiday stays).
function notificationFor(request, outcome, atIso, flags) {
  return {
    id: `n-${request.id}-${outcome}-${Date.parse(atIso)}`,
    requestId: request.id,
    contract: request.contract,
    type: NOTIFICATION_TYPES[outcome],
    at: atIso,
    // Dates, with the times when it has set times ("All day" is left off).
    dateRange: whenText(request),
    amount: fmtAmount(request.amount, request.contract),
    // Approved with different dates or times from those she asked for.
    requestedRange: outcome === 'Approved' && request.requestedFrom
      ? whenText({ fromDate: request.requestedFrom, toDate: request.requestedTo, startTime: request.requestedStartTime, endTime: request.requestedEndTime })
      : null,
    reason: outcome === 'Approved' ? request.approvalNote || null : outcome === 'Kept' ? request.keptReason : request.reason,
    ...flags,
  }
}

// "21 Dec 2026 – 25 Dec 2026" or, with set times, "...,  09:00 – 13:00".
// All day is left off, as it says nothing the dates don't.
function whenText(r) {
  const times = requestTimesText(r)
  const range = fmtIsoRange(r.fromDate, r.toDate)
  return times === 'All day' ? range : `${range}, ${times}`
}

// An approved holiday edited after approval. One notification per edit,
// showing the old value struck through for whichever of the dates/times
// and amount changed. When the dates or times change, the whole old
// "dates, times" is struck through, not just the part that moved.
function changeNotification(updated, previous, atIso, flags) {
  const whenChanged = whenText(previous) !== whenText(updated)
  const amountChanged = previous.amount !== updated.amount
  return {
    id: `n-${updated.id}-Changed-${Date.parse(atIso)}`,
    requestId: updated.id,
    contract: updated.contract,
    type: NOTIFICATION_TYPES.Changed,
    at: atIso,
    dateRange: whenText(updated),
    whenWas: whenChanged ? whenText(previous) : null,
    amount: fmtAmount(updated.amount, updated.contract),
    amountWas: amountChanged ? fmtAmount(previous.amount, previous.contract) : null,
    reason: updated.changeNote || null,
    ...flags,
  }
}

// The seed requests' own past decisions, already read.
const SEED_NOTIFICATIONS = [
  ...SEED_REQUESTS
    .filter(r => NOTIFICATION_TYPES[r.status])
    .map(r => notificationFor(r, r.status, r.actionedAt, { seen: true, read: true })),
  // Seed requests that were edited after approval.
  ...SEED_REQUESTS
    .filter(r => r.previousFrom)
    .map(r => changeNotification(r, { ...r, fromDate: r.previousFrom, toDate: r.previousTo, amount: r.previousAmount ?? r.amount }, r.changedAt, { seen: true, read: true })),
].sort((a, b) => b.at.localeCompare(a.at))

// ── Storage ────────────────────────────────────────────────────────
// useSyncExternalStore needs the same value back until the data actually
// changes, so each key's parsed value is cached against its raw string.
const cache = {}

function read(key, fallback) {
  let raw = null
  try { raw = localStorage.getItem(key) } catch { /* storage blocked: fall back to seed */ }
  const c = cache[key]
  if (c && c.raw === raw) return c.value
  let value = fallback
  try { if (raw) value = JSON.parse(raw) } catch { /* corrupt: fall back to seed */ }
  cache[key] = { raw, value }
  return value
}

function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage blocked */ }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

const readRequests = () => read(REQUESTS_KEY, SEED_REQUESTS)
const readNotifications = () => read(NOTIFICATIONS_KEY, SEED_NOTIFICATIONS)
const readScheme = () => read(SCHEME_KEY, 'days')

function subscribe(callback) {
  const keys = [REQUESTS_KEY, NOTIFICATIONS_KEY, SCHEME_KEY]
  const onStorage = e => { if (e.key === null || keys.includes(e.key)) callback() }
  window.addEventListener('storage', onStorage)
  window.addEventListener(CHANGE_EVENT, callback)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(CHANGE_EVENT, callback)
  }
}

// ── Scheme ─────────────────────────────────────────────────────────
export function useDemoScheme() {
  return useSyncExternalStore(subscribe, readScheme, () => 'days')
}

export function setDemoScheme(scheme) {
  write(SCHEME_KEY, scheme)
}

// ── Requests ───────────────────────────────────────────────────────
// All of Adrianna's requests, both schemes. Callers filter by
// useDemoScheme() for what to show.
export function useLeaveRequests() {
  return useSyncExternalStore(subscribe, readRequests, () => SEED_REQUESTS)
}

export function addLeaveRequest(record) {
  const id = `demo-${Date.now()}`
  write(REQUESTS_KEY, [{ reason: null, actionedBy: null, actionedAt: null, ...record, id }, ...readRequests()])
  return id
}

export function updateLeaveRequest(id, patch) {
  write(REQUESTS_KEY, readRequests().map(r => (r.id === id ? { ...r, ...patch } : r)))
}

// She withdraws a request the office hasn't decided on yet. It leaves her
// list, but the office keeps it as "Withdrawn" rather than it vanishing
// from under them.
export function withdrawLeaveRequest(id) {
  updateLeaveRequest(id, { status: 'Withdrawn', withdrawnAt: new Date().toISOString() })
}

// She asks the office to cancel an approved holiday, optionally saying why
// (AIOP-25140). The holiday stands until the office decides.
export function requestCancellation(id, reason) {
  updateLeaveRequest(id, {
    status: 'Awaiting Cancellation',
    cancellationRequestedAt: new Date().toISOString(),
    cancellationReason: reason?.trim() || null,
  })
}

// The office approving, declining, cancelling, or keeping a holiday whose
// cancellation she asked for. Updates the request, flags it as an unseen
// response (cleared when she opens her Holidays list), and sends her a
// notification.
//
// Approve may come with different dates/times/amount from the request
// (`approved`); the request then takes the approved values and remembers
// what she asked for, so her app can show the change.
export function recordOfficeDecision(id, { status, reason = null, note = null, actionedBy, actionedAt, approved = null, kept = false }) {
  const request = readRequests().find(r => r.id === id)
  if (!request) return
  let updated = { ...request, status, actionedBy, actionedAt, responseSeen: false }
  // Optional message to her when approving (e.g. why fewer days).
  if (status === 'Approved' && !kept) {
    updated.approvalNote = note
    updated.approvedBy = actionedBy
    updated.approvedAt = actionedAt
  }
  if (kept) {
    updated.keptReason = reason
    updated.cancellationKept = true
  } else {
    updated.reason = reason
  }
  // What it was when cancelled: Awaiting Cancellation (she asked), Approved
  // (the office cancelled her holiday), or Awaiting Approval (the office
  // cancelled it before deciding). Her app words the card from this.
  if (status === 'Cancelled') updated.cancelledFrom = request.status
  if (approved) {
    // Different dates or times from those she asked for: remember what she
    // asked for, so her app can show it struck through.
    const whenChanged = whenText(request) !== whenText({ ...request, ...approved })
    updated = {
      ...updated,
      ...approved,
      requestedFrom: whenChanged ? request.fromDate : null,
      requestedTo: whenChanged ? request.toDate : null,
      requestedStartTime: whenChanged ? request.startTime : null,
      requestedEndTime: whenChanged ? request.endTime : null,
    }
  }
  // The notification is saved before the request: another tab (the app)
  // reacts to the request changing by marking its notifications seen, so
  // the notification has to be there already or that tab could save its
  // older list over it.
  const outcome = kept ? 'Kept' : status
  if (NOTIFICATION_TYPES[outcome]) {
    write(NOTIFICATIONS_KEY, [notificationFor(updated, outcome, actionedAt, { seen: false, read: false }), ...readNotifications()])
  }
  write(REQUESTS_KEY, readRequests().map(r => (r.id === id ? updated : r)))
}

// The office editing an approved holiday (the Edit action on the web's
// Leave Requests, standing in for the Absences page / timesheet edits of
// AIOP-25143). The request takes the new values and remembers the old ones
// for her app to show struck through. She's only told if the dates, times
// or amount taken actually changed; returns whether she was.
export function recordApprovedChange(id, { approved, note = null, actionedBy, actionedAt }) {
  const request = readRequests().find(r => r.id === id)
  if (!request) return false
  // `note` is the holiday's note as the office left it (the dialog starts
  // from the current one), so it replaces the old one. The notification only
  // repeats it if it was actually edited.
  const newNote = note || null
  const noteChanged = newNote !== (request.approvalNote || null)
  const withNote = {
    approvalNote: newNote,
    // The note from when it was approved, kept for the web's history.
    originalApprovalNote: request.originalApprovalNote !== undefined ? request.originalApprovalNote : request.approvalNote ?? null,
    changeNote: noteChanged ? newNote : null,
    changedBy: actionedBy,
    changedAt: actionedAt,
  }
  const updated = { ...request, ...approved, ...withNote }
  const whenChanged = whenText(request) !== whenText(updated)
  const amountChanged = request.amount !== updated.amount
  if (!whenChanged && !amountChanged) {
    // Only the note changed: her card shows the new note, but there's
    // nothing for a notification to say. (Nothing changed at all: no-op.)
    if (!noteChanged) return false
    write(REQUESTS_KEY, readRequests().map(r => (r.id === id ? { ...r, ...withNote } : r)))
    return false
  }
  // What it was before this edit, for the strikethrough in her app.
  Object.assign(updated, { previousFrom: null, previousTo: null, previousStartTime: null, previousEndTime: null, previousAmount: null })
  if (whenChanged) {
    updated.previousFrom = request.fromDate
    updated.previousTo = request.toDate
    updated.previousStartTime = request.startTime
    updated.previousEndTime = request.endTime
  }
  if (amountChanged) updated.previousAmount = request.amount
  updated.responseSeen = false
  // Notification first, then the request, for the same reason as in
  // recordOfficeDecision.
  write(NOTIFICATIONS_KEY, [changeNotification(updated, request, actionedAt, { seen: false, read: false }), ...readNotifications()])
  write(REQUESTS_KEY, readRequests().map(r => (r.id === id ? updated : r)))
  return true
}

// Records without the field (the seed) count as seen.
export function isUnseenResponse(r) {
  return r.responseSeen === false
}

// She's opened her Holidays list: these requests' responses are seen, and
// so are (and read) the notifications about them.
// Only rewrites the notifications when one actually changes, so a tab
// working from a slightly stale list never saves it over a newer one.
export function markResponsesSeen(ids) {
  const set = new Set(ids)
  write(REQUESTS_KEY, readRequests().map(r => (set.has(r.id) ? { ...r, responseSeen: true } : r)))
  const notifications = readNotifications()
  if (notifications.some(n => set.has(n.requestId) && (!n.seen || !n.read))) {
    write(NOTIFICATIONS_KEY, notifications.map(n => (set.has(n.requestId) ? { ...n, seen: true, read: true } : n)))
  }
}

// Entitlement figures for one scheme, from her requests: an approved
// holiday (including one awaiting cancellation, which still stands) counts
// as taken once it's over, booked until then.
export function useEntitlement(contract, total) {
  const requests = useLeaveRequests()
  const today = new Date().toISOString().slice(0, 10)
  let booked = 0, taken = 0, pending = 0
  for (const r of requests) {
    if (r.contract !== contract) continue
    if (r.status === 'Awaiting Approval') { pending += r.amount ?? 0; continue }
    if (r.status !== 'Approved' && r.status !== 'Awaiting Cancellation') continue
    if (r.toDate < today) taken += r.amount
    else booked += r.amount
  }
  // pending: requests awaiting approval. Not in available (the summary
  // cards), but a new request is checked against available minus pending.
  return { total, booked, taken, pending, available: total - booked - taken }
}

// ── Notifications ──────────────────────────────────────────────────
// Every scheme's notifications.
export function useAllHolidayNotifications() {
  return useSyncExternalStore(subscribe, readNotifications, () => SEED_NOTIFICATIONS)
}

// For the scheme currently selected in the app's demo toggle.
// Notifications from other features (contract 'all', e.g. expense decisions
// from Components/expensesStore.js) show under every scheme.
export function useHolidayNotifications() {
  const all = useAllHolidayNotifications()
  const scheme = useDemoScheme()
  return all.filter(n => n.contract === scheme || n.contract === 'all')
}

// Used by Components/expensesStore.js to send the carer a notification that
// lives in the same list (and counts on the same bell).
export function addSharedNotification(n) {
  write(NOTIFICATIONS_KEY, [{ contract: 'all', seen: false, read: false, ...n }, ...readNotifications()])
}
export function removeSharedNotifications(typePrefix) {
  write(NOTIFICATIONS_KEY, readNotifications().filter(n => !n.type.startsWith(typePrefix)))
}

// The bell count on every mobile prototype's footer (Components/AppNav.jsx):
// unread holiday notifications, like the live app's other notifications.
export function useUnreadNotificationCount() {
  return useHolidayNotifications().filter(n => !n.read).length
}

export function markNotificationRead(id) {
  write(NOTIFICATIONS_KEY, readNotifications().map(n => (n.id === id ? { ...n, read: true, seen: true } : n)))
}

export function markAllNotificationsRead() {
  write(NOTIFICATIONS_KEY, readNotifications().map(n => ({ ...n, read: true, seen: true })))
}

export function removeNotification(id) {
  write(NOTIFICATIONS_KEY, readNotifications().filter(n => n.id !== id))
}

export function resetLeaveRequests() {
  try {
    localStorage.removeItem(REQUESTS_KEY)
    localStorage.removeItem(NOTIFICATIONS_KEY)
  } catch { /* storage blocked */ }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}
