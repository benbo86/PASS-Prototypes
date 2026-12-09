// Sample data for the Daily Schedule grid. Times are 'HH:MM' 24hr strings —
// helpers below convert to minutes-since-midnight for timeline positioning
// and sorting, matching the live product's own daily (00:00–23:00) view.

export const AREAS = ['Coleraine Central', 'Portstewart', 'Portrush', 'Ballymoney', 'Castlerock'];

// Visit type is a property of the visit itself (what kind of call it is),
// distinct from an employee's own contract type — see Tags.jsx for the
// colour/icon each one renders with (user-configurable in Roster Settings
// in the real product; a fixed lookup here since that settings screen
// isn't built).
export const VISIT_TYPES = ['Personal care', 'Sleeping night', 'Waking night', 'Domiciliary', 'Companionship', 'Wellbeing check', 'Medication support'];

export const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export const fmtDuration = (start, end) => {
  const total = toMinutes(end) - toMinutes(start);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}hr`;
  return `${h}hr ${m}m`;
};

// A representative slice of the real product's 117-strong backlog — enough
// to demonstrate every sortable field and realistic lane-stacking/overlap
// in the timeline view, without literally rendering all 117.
//
// `employeesRequired` — most visits need one carer, a handful (double-up
// calls, e.g. manual handling or overnight cover) need two. Every entry
// here is unassigned by definition (0 assigned) per the ticket's own scope
// ("unassigned" = zero carers, not just under-staffed), so there's no
// separate `employeesAssigned` field to track.
//
// `timeAdjusted` — flags a visit whose time has been manually moved from
// its originally scheduled slot, shown as a small icon to the right of the
// time in the list view. `planStart`/`planEnd` (only present alongside
// `timeAdjusted: true`) are that original scheduled slot, shown struck
// through beneath the current time in the visit hover card — nothing else
// in this prototype reads them (the list view's own icon is happy with
// just the boolean), they exist purely for that one card.
export const UNASSIGNED_VISITS = [
  { id: 1,  customer: 'James McKeegan',    start: '00:00', end: '12:00', area: 'Coleraine Central', visitType: 'Sleeping night',     employeesRequired: 1 },
  { id: 2,  customer: 'May Halsey',        start: '00:00', end: '12:00', area: 'Portstewart',       visitType: 'Sleeping night',     employeesRequired: 1 },
  { id: 3,  customer: 'May Halsey',        start: '00:00', end: '17:00', area: 'Portstewart',       visitType: 'Sleeping night',     employeesRequired: 2 },
  { id: 4,  customer: 'Rachel Doak',       start: '12:00', end: '13:00', area: 'Ballymoney',        visitType: 'Personal care',      employeesRequired: 1 },
  { id: 5,  customer: 'Sandra Wray',       start: '12:00', end: '14:00', area: 'Coleraine Central', visitType: 'Medication support', employeesRequired: 1, timeAdjusted: true, planStart: '11:00', planEnd: '13:00' },
  { id: 6,  customer: 'Jean Brown',        start: '13:00', end: '17:00', area: 'Castlerock',        visitType: 'Companionship',      employeesRequired: 1 },
  { id: 7,  customer: 'Frances O\'Connor', start: '14:00', end: '17:00', area: 'Portrush',           visitType: 'Wellbeing check',    employeesRequired: 1 },
  { id: 8,  customer: 'James McKeegan',    start: '17:00', end: '23:00', area: 'Coleraine Central', visitType: 'Waking night',       employeesRequired: 1 },
  { id: 9,  customer: 'Alan Beattie',      start: '07:00', end: '07:30', area: 'Portstewart',       visitType: 'Personal care',      employeesRequired: 1, timeAdjusted: true, planStart: '06:30', planEnd: '07:00' },
  { id: 10, customer: 'Betty Carson',      start: '07:15', end: '08:00', area: 'Ballymoney',        visitType: 'Personal care',      employeesRequired: 2, timeAdjusted: true, planStart: '08:30', planEnd: '09:15' },
  { id: 11, customer: 'Colin Dunlop',      start: '08:00', end: '08:30', area: 'Coleraine Central', visitType: 'Personal care',      employeesRequired: 1 },
  { id: 12, customer: 'Diane Elliott',     start: '08:30', end: '09:15', area: 'Portrush',           visitType: 'Medication support', employeesRequired: 1, timeAdjusted: true, planStart: '08:00', planEnd: '08:45' },
  { id: 13, customer: 'Eamon Feeney',      start: '09:00', end: '10:00', area: 'Castlerock',        visitType: 'Domiciliary',        employeesRequired: 1 },
  { id: 14, customer: 'Fiona Gault',       start: '10:00', end: '10:45', area: 'Coleraine Central', visitType: 'Medication support', employeesRequired: 1 },
  { id: 15, customer: 'Gerry Hutton',      start: '11:00', end: '12:00', area: 'Portstewart',       visitType: 'Companionship',      employeesRequired: 1 },
  { id: 16, customer: 'Heather Irwin',     start: '11:30', end: '12:15', area: 'Ballymoney',        visitType: 'Wellbeing check',    employeesRequired: 2 },
  { id: 17, customer: 'Ian Jamison',       start: '13:00', end: '13:30', area: 'Portrush',           visitType: 'Personal care',      employeesRequired: 1, timeAdjusted: true, planStart: '12:30', planEnd: '13:00' },
  { id: 18, customer: 'Julie Kane',        start: '14:15', end: '15:00', area: 'Coleraine Central', visitType: 'Personal care',      employeesRequired: 2 },
  { id: 19, customer: 'Keith Lowry',       start: '15:00', end: '16:30', area: 'Castlerock',        visitType: 'Domiciliary',        employeesRequired: 1 },
  { id: 20, customer: 'Linda Mullan',      start: '16:00', end: '16:30', area: 'Portstewart',       visitType: 'Medication support', employeesRequired: 1 },
  { id: 21, customer: 'Martin Neill',      start: '18:00', end: '18:30', area: 'Ballymoney',        visitType: 'Personal care',      employeesRequired: 1 },
  { id: 22, customer: 'Nuala O\'Hara',     start: '19:00', end: '19:45', area: 'Coleraine Central', visitType: 'Medication support', employeesRequired: 1 },
  { id: 23, customer: 'Owen Prentice',     start: '20:00', end: '20:30', area: 'Portrush',           visitType: 'Personal care',      employeesRequired: 1 },
  { id: 24, customer: 'Paula Quinn',       start: '21:00', end: '22:00', area: 'Castlerock',        visitType: 'Wellbeing check',    employeesRequired: 1 },
];

// Shifts/runs — a single carer working several visits back-to-back as one
// piece of work, rather than each visit being separately unassigned. Reuses
// the same field names a plain visit uses (`customer`/`start`/`end`/`area`/
// `visitType`/`employeesRequired`) so a shift can flow through the exact
// same sort/filter code as a visit in the list view — `customer` holds the
// shift's own name (it's what renders in the Customer/Shift column). A
// shift has no `visitType` of its own: the list derives one from its
// visits (that type, or 'Mixed'), since a shift is a group of visits, not
// a kind of care. "Shift" is office-customisable terminology in PASS
// (e.g. "Run"); this prototype uses "Shift". Each
// shift's own `visits` array is its constituent unassigned visits — deliberately
// using customer names that don't otherwise appear in UNASSIGNED_VISITS
// above, so a name never appears to be both a standalone unassigned visit
// and part of a shift at once.
//
// `template`/`defaultEmployee` back the shift hover card (the live product's
// own hover-preview, reproduced here with this prototype's own shift
// examples) — `template` is the shift's own recurring-schedule metadata
// (whether it posts pay/an invoice line, and its cadence), `defaultEmployee`
// is whoever this shift's template normally assigns, shown as a plain name
// here since there's no separate "employee lookup by name" data structure
// in this prototype worth building for one hover card.
export const UNASSIGNED_SHIFTS = [
  {
    id: 'shift-1', kind: 'shift',
    customer: 'Coleraine Morning Shift', start: '07:00', end: '09:15',
    area: 'Coleraine Central', employeesRequired: 1,
    template: { payable: true, chargeable: true, cadence: 'Daily' },
    defaultEmployee: 'Katheryn Perry',
    visits: [
      { id: 101, customer: 'Robert Adair',    start: '07:00', end: '07:30', visitType: 'Personal care',      employeesRequired: 1 },
      { id: 102, customer: 'Susan Boyd',      start: '07:45', end: '08:15', visitType: 'Medication support', employeesRequired: 1, timeAdjusted: true, planStart: '07:30', planEnd: '08:00' },
      { id: 103, customer: 'Thomas Crawford', start: '08:30', end: '09:15', visitType: 'Personal care',      employeesRequired: 1 },
    ],
  },
  {
    id: 'shift-2', kind: 'shift',
    customer: 'Portstewart Evening Shift', start: '18:00', end: '20:30',
    area: 'Portstewart', employeesRequired: 1,
    template: { payable: true, chargeable: false, cadence: 'Weekly' },
    defaultEmployee: 'Sarah Mitchell',
    visits: [
      { id: 104, customer: 'Valerie Dunbar',  start: '18:00', end: '18:30', visitType: 'Personal care',   employeesRequired: 1 },
      { id: 105, customer: 'William Erskine', start: '18:45', end: '19:15', visitType: 'Personal care',   employeesRequired: 1 },
      { id: 106, customer: 'Yvonne Fulton',   start: '19:30', end: '20:30', visitType: 'Personal care',   employeesRequired: 1 },
    ],
  },
];

// Static "who's available" list for the assign panel — same shape/fields
// as schedule/assign-visit-absent-employee-event-panel's own EMPLOYEES,
// reused rather than reinvented (avatarBg tints, fill %, travel distance).
export const RECOMMENDED_EMPLOYEES = [
  {
    id: 1, name: 'Katheryn Perry', title: 'Mrs', type: 'Fulltime',
    visited: '66 in last 30d', travel: '1.2 miles', fill: 68,
    avatarBg: 'var(--availability-3-green-tint)',
  },
  {
    id: 2, name: 'Sarah Mitchell', title: 'Ms', type: 'Part time',
    visited: '42 in last 30d', travel: '0.8 miles', fill: 45,
    avatarBg: 'var(--availability-4-blue-tint)',
  },
  {
    id: 3, name: 'James Thornton', title: 'Mr', type: 'Variable',
    visited: '31 in last 30d', travel: '2.1 miles', fill: 30,
    avatarBg: 'var(--availability-6-mauve-tint)',
  },
];

// Sample employee rows below the Unassigned section — the exact names/
// hours visible in the live product screenshot, kept for continuity. No
// shift/visit/absence bars on the timeline itself — those aren't styled
// correctly and aren't important for this prototype's own focus (the
// Unassigned Visits list toggle above).
export const SAMPLE_EMPLOYEES = [
  { id: 'e1', name: 'Abigail Harbison', hoursDone: '14 hrs', hoursTotal: '20 hrs scheduled', type: 'Fulltime' },
  { id: 'e2', name: 'Amanda McCullough', hoursDone: '9 hrs', hoursTotal: '24 hrs scheduled', type: 'Part time' },
  { id: 'e3', name: 'Amy - Leigh McKinney', hoursDone: '0 hrs', hoursTotal: '37 hrs 30 m scheduled', type: 'Variable' },
  { id: 'e4', name: 'Amy McFetridge', hoursDone: '0 hrs', hoursTotal: '30 hrs scheduled', type: 'Bank' },
  { id: 'e5', name: 'Andrea Lappin', hoursDone: '3 hrs 50 m', hoursTotal: '16 hrs scheduled', type: 'Fulltime' },
];


// ── What each sample employee is doing today (AIOP-26410) ───────────
// Shown on the employee rows of the schedule, like the live schedule: a card
// per assigned visit, and a bar under them for the hours the employee is
// available. `works` is that availability window. Sample data only, with
// customers who aren't in the unassigned list.
export const EMPLOYEE_SCHEDULE = {
  e1: { works: ['07:00', '19:00'], visits: [
    { id: 'a1', customer: 'Doreen Gilmore', start: '07:30', end: '08:15' },
    { id: 'a2', customer: 'Harold Pyper', start: '09:30', end: '10:30' },
    { id: 'a3', customer: 'Irene Stewart', start: '12:00', end: '13:00' },
    { id: 'a4', customer: 'Leslie Torrens', start: '16:30', end: '17:30' },
  ] },
  e2: { works: ['08:00', '16:00'], visits: [
    { id: 'b1', customer: 'Moira Kerr', start: '08:30', end: '09:30' },
    { id: 'b2', customer: 'Noel Ogle', start: '10:00', end: '11:15' },
    { id: 'b3', customer: 'Patricia Rea', start: '13:30', end: '14:30' },
  ] },
  e3: { works: ['06:00', '14:00'], visits: [
    { id: 'c1', customer: 'Quentin Shaw', start: '06:30', end: '07:30' },
    { id: 'c2', customer: 'Roisin Tully', start: '08:00', end: '09:00' },
    { id: 'c3', customer: 'Stanley Urey', start: '11:00', end: '12:30' },
  ] },
  e4: { works: ['12:00', '23:00'], visits: [
    { id: 'd1', customer: 'Tess Vance', start: '12:30', end: '13:30' },
    { id: 'd2', customer: 'Una Walsh', start: '15:00', end: '16:00' },
    { id: 'd3', customer: 'Victor Yates', start: '18:00', end: '19:30' },
  ] },
  e5: { works: ['07:00', '15:00'], visits: [
    { id: 'e1', customer: 'Walter Zeller', start: '07:15', end: '08:15' },
    { id: 'e2', customer: 'Agnes Boyle', start: '09:00', end: '10:30' },
    { id: 'e3', customer: 'Brian Cole', start: '13:00', end: '14:00' },
  ] },
};

// ─── Live-schedule detail (hover cards, travel, free time) ─────────────────
export const EMPLOYEE_PROFILE = {
  e1: { role: 'Care Assistant', phone: '07700 900101', contract: 'Fulltime', contractHours: '37.5 hrs / week' },
  e2: { role: 'Care Assistant', phone: '07700 900102', contract: 'Part time', contractHours: '24 hrs / week' },
  e3: { role: 'Senior Carer', phone: '07700 900103', contract: 'Variable', contractHours: 'No set hours' },
  e4: { role: 'Care Assistant', phone: '07700 900104', contract: 'Bank', contractHours: 'As required' },
  e5: { role: 'Care Assistant', phone: '07700 900105', contract: 'Fulltime', contractHours: '37.5 hrs / week' },
};
export const CONTRACT_COLOURS = { Fulltime: '#6ebb56', 'Part time': '#f0a205', Variable: '#5b9bd5', Bank: '#968caf' };

// Minutes of travel from the previous visit (or from home for the first).
const TRAVEL = { a1: 10, a2: 15, a3: 20, a4: 30, b1: 10, b2: 45, b3: 20, c1: 10, c2: 15, c3: 20, d1: 15, d2: 20, d3: 25, e1: 10, e2: 15, e3: 20 };
const CARE = ['Personal care', 'Medication', 'Meal preparation', 'Companionship'];
const STATUSES = ['Completed', 'Overdue', 'Booked', 'Pending'];
const DETAIL_VISIT_TYPES = ['Morning Assessment and Support Visit', 'Medication Visit', 'Lunch Call', 'Evening Support Visit'];
const PHONES = ['028 7032 1001', '028 7032 1002', '028 7032 1003', '07700 900210'];
const STREETS = ['Strand Road', 'Mountsandel Road', 'Bridge Street', 'Killowen Avenue', 'Castleroe Road'];
export const VISIT_DETAIL = {};
Object.values(EMPLOYEE_SCHEDULE).forEach(emp => emp.visits.forEach((v, i) => {
  const n = Object.keys(VISIT_DETAIL).length;
  VISIT_DETAIL[v.id] = {
    travel: TRAVEL[v.id] ?? 15,
    care: CARE[n % CARE.length],
    status: STATUSES[n % STATUSES.length],
    visitType: DETAIL_VISIT_TYPES[n % DETAIL_VISIT_TYPES.length],
    area: AREAS[n % AREAS.length],
    phone: PHONES[n % PHONES.length],
    adjusted: n % 3 === 0,
    address: `${(n * 7) % 40 + 3} ${STREETS[n % STREETS.length]}, Coleraine`,
  };
}));
