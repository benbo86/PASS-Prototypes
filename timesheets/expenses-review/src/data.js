// Dummy data for Timesheets > Expenses (AIOP-26003): expenses carers submit
// from the app (AIOP-26002) that a coordinator reviews. Names are invented.
// Prototype only: expenses don't exist live yet, so this is a proposal.

export const TODAY = '2026-12-17'

// pay/charge here are only what the seeded approved expenses used. New ones awaiting approval start as pay only: the coordinator ticks Charge funder.
export const TYPES = {
  mileage:  { label: 'Mileage',               pay: true, charge: true },
  parking:  { label: 'Parking',               pay: true, charge: false },
  fares:    { label: 'Public transport',      pay: true, charge: false },
  purchase: { label: 'Purchase for customer', pay: true, charge: true },
  other:    { label: 'Other',                 pay: true, charge: false },
}
export const TYPE_LABELS = Object.values(TYPES).map(t => t.label)
// Removed from timesheet: deleted on the visit's timesheet after approval. Final: it can't be approved again.
// (A carer withdrawing an expense in the app takes it out of the list; that only shows in History.)
export const STATUSES = ['Awaiting approval', 'Approved', 'Rejected', 'Removed from timesheet']

// The expenses themselves live in Components/expensesStore.js, shared with the carer's app (mobile/expenses).
