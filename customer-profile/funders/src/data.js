// ─── Invoice document customisation model ──────────────────────
// Per funder, not global (see CLAUDE.md's own history of this feature
// moving from a roster-settings-level control to here). Two independent
// pieces: a shared, non-reorderable "header fields" checklist, and a
// per-layout, reorderable "field" list — array order IS display/column
// order, toggling never changes position (an unchecked field stays where
// it was if re-checked later).
//
// Deliberately excluded from both lists — genuinely locked, not just
// defaulted-on, so they're never shown as toggles at all: Total charge (both
// layouts), Week start (Weekly totals). Removing any of these breaks what
// the layout structurally *is*.
// Visit charge/Total visit charge are NOT locked — Ben, 2026-09-04, added
// them as real toggleable/orderable fields (Visit charge after Rate, Total
// visit charge after Total duration) — see INVOICE_LAYOUTS below.
//
// Date (Visit list only) is a third category: locked, but shown, AND
// reorderable — Ben, 2026-09-04: "add Date as a field option to Visit
// list, positioned first, this should be locked (cannot uncheck)," then
// corrected the same day: "you can still re-order Date." So `date` is a
// real entry in the same reorderable `fields` array below (positioned
// first by default, not pinned there), carrying a `locked: true` flag that
// `ReorderableFieldList`/`InvoiceDocument.jsx` read to keep its checkbox
// permanently checked+disabled while leaving its drag handle fully
// functional like any other field.
//
// Expenses / Expense name deliberately NOT offered anywhere either —
// Ben, 2026-09-04: "This was my mistake, it was discussed with product
// that we will show expenses if there are expenses on a visit so we
// don't feel these options make sense to have." Expense visibility is
// automatic/data-driven (shown when a visit actually has one), not a
// finance-manager toggle — so unlike the locked fields above, there's no
// "always show this" row for it either; it simply isn't part of this
// model at all.

export const INVOICE_HEADER_FIELDS = [
  { key: 'officeLogo', label: 'Office logo' },
  { key: 'officeName', label: 'Office name' },
  { key: 'companyName', label: 'Company name' },
  { key: 'addressLine1', label: 'Address line 1' },
  { key: 'addressLine2', label: 'Address line 2' },
  { key: 'city', label: 'City' },
  { key: 'county', label: 'County' },
  { key: 'country', label: 'Country' },
  { key: 'postcode', label: 'Postcode' },
]

// Three of the original four templates (basic details / full details /
// by week) shared enough of their own field pool that they're now one
// consolidated "Visit list" layout — a funder no longer picks between
// three near-identical variants, just which fields it shows and in what
// order. Weekly totals stays its own distinct layout (a genuinely
// different grain — per-week aggregate, not per-visit).
// description text matches the live product verbatim (Ben, 2026-09-04) —
// surfaced via an info-icon tooltip on each layout's own radio card.
export const INVOICE_LAYOUTS = [
  {
    key: 'visitList',
    name: 'Visit list',
    description: 'Displays details for each visit as a separate line item',
    fields: [
      { key: 'date', label: 'Date', locked: true },
      { key: 'type', label: 'Type' },
      { key: 'carer', label: 'Carer' },
      { key: 'carerInitials', label: 'Carer initials' },
      { key: 'start', label: 'Start' },
      { key: 'duration', label: 'Duration' },
      { key: 'status', label: 'Status' },
      { key: 'rate', label: 'Rate' },
      { key: 'visitCharge', label: 'Visit charge' },
    ],
  },
  {
    key: 'weeklyTotals',
    name: 'Weekly totals',
    description: 'Displays visit totals for each week of the invoice period',
    fields: [
      { key: 'totalVisits', label: 'Total visits' },
      { key: 'totalDuration', label: 'Total duration' },
      { key: 'totalVisitCharge', label: 'Total visit charge' },
    ],
  },
]

// Fields that can't both be shown: ticking one unticks its partner. Carer
// and Carer initials are alternatives, not separate columns (decided
// 2026-10-09). Unticking both is still allowed.
export const EXCLUSIVE_FIELD_PAIRS = {
  carer: 'carerInitials',
  carerInitials: 'carer',
}

const layoutName = (key) => INVOICE_LAYOUTS.find(l => l.key === key)?.name || null

export const invoiceLayoutName = layoutName

// Every funder gets a real, selected layout from the start (Visit list) —
// there's no "unconfigured" state any more, matching Ben's own "lets have
// one selected by default." Office logo defaults *on* (pre-selected).
// Carer initials defaults off — a genuinely new field, not something the
// current real invoice document already shows.
export function defaultInvoiceConfig() {
  return {
    header: INVOICE_HEADER_FIELDS.map(f => ({ ...f, enabled: true })),
    layout: 'visitList',
    fieldOrders: Object.fromEntries(
      INVOICE_LAYOUTS.map(l => [l.key, l.fields.map(f => ({
        ...f,
        enabled: f.key !== 'carerInitials',
      }))])
    ),
  }
}

// ─── Funders ────────────────────────────────────────────────────

export const INITIAL_FUNDERS = [
  {
    id: 1,
    name: "Patricia Allin",
    type: 'Private',
    flatNoHouseName: '',
    addressLine1: '3 Morgan Way',
    addressLine2: 'Woodford Bridge',
    townCity: 'Woodford Green',
    county: 'Greater London',
    postcode: 'IG8 8DL',
    status: 'Active',
    accountsReference: 'RPALL001X',
    costCentre: '1',
    contactName: 'David Allin',
    email: 'davidallin@gmail.com',
    contactNumber: '07362 287 804',
    customerIdNumber: 'Private',
    chargeMethod: 'Planned time',
    chargeRounding: 'Round visit charges',
    paymentMethod: 'Direct Debit',
    weeklyFundingLimit: 0,
    invoiceDeliveryMethod: 'Email to main contact',
    deliveryEmail: true,
    deliveryPost: false,
    contacts: [
      { id: 'c1', name: 'David Allin', email: 'davidallin@gmail.com', number: '07362 287 804', verified: true, main: true, emailInvoice: true },
      { id: 'c2', name: 'Karen Allin', email: 'karenallin@gmail.com', number: '', verified: true, main: false, emailInvoice: true },
      { id: 'c3', name: 'Mark Allin', email: '', number: '07700 900 412', verified: false, main: false, emailInvoice: false },
    ],
    invoiceFormat: 'PDF',
    invoiceConfig: defaultInvoiceConfig(),
  },
  {
    id: 2,
    name: 'Redbridge Council',
    type: 'Local Authority',
    flatNoHouseName: '',
    addressLine1: '128 High Road',
    addressLine2: '',
    townCity: 'Ilford',
    county: 'Greater London',
    postcode: 'IG1 1DD',
    status: 'Active',
    accountsReference: 'LARED002',
    costCentre: '4',
    contactName: 'Finance Team',
    email: 'everylifetest+fc+redbridge@gmail.com',
    contactNumber: '020 8554 5000',
    customerIdNumber: 'LA-00218',
    chargeMethod: 'Planned time',
    chargeRounding: 'Round visit charges',
    paymentMethod: 'BACS',
    weeklyFundingLimit: 350,
    invoiceDeliveryMethod: 'Email to main contact',
    deliveryEmail: true,
    deliveryPost: true,
    contacts: [
      { id: 'c1', name: 'Finance Team', email: 'everylifetest+fc+redbridge@gmail.com', number: '020 8554 5000', verified: true, main: true, emailInvoice: true },
    ],
    invoiceFormat: 'PDF',
    invoiceConfig: defaultInvoiceConfig(),
  },
]

export const MAX_INVOICE_CONTACTS = 5

export const fmtGBP = (n) => `£${Number(n).toFixed(2)}`

// ─── Sample invoice for the "Customise document" preview ──────────
// Static, hand-authored (not the deterministic-RNG generator
// invoices/recurring-expense-document/src/data.js uses — this only ever
// backs a live preview inside a modal, not a full invoice-list page, so a
// small fixed dataset is enough). Feeds Components/InvoiceDocument.jsx
// directly — same shape that component already expects.
export const SAMPLE_PREVIEW_INVOICE = {
  invoiceNo: 'INV-100301',
  invoiceDate: '09/04/2026',
  paymentDue: '09/11/2026',
  paymentMethod: 'Direct Debit',
  customer: 'Patricia Allin',
  customerId: 'RPALL001X',
  start: '01/04/2026',
  end: '07/04/2026',
  lineItems: [
    {
      date: '01/04/2026', type: 'Home Care', carer: 'Sarah Whitfield',
      start: '09:00', duration: '1hr 0m', status: 'Complete',
      rate: 28, charge: 28,
      expenses: [{ type: 'Mileage', amount: 4.50 }, { type: 'Parking Fee', amount: 2.00 }],
      expenseTotal: 6.50, totalCharge: 34.50,
    },
    {
      date: '02/04/2026', type: 'Domestic Support', carer: 'Michael Osei',
      start: '10:00', duration: '1hr 30m', status: 'Complete',
      rate: 28, charge: 42,
      expenses: [], expenseTotal: 0, totalCharge: 42,
    },
    {
      date: '04/04/2026', type: 'Home Care', carer: 'Sarah Whitfield',
      start: '14:30', duration: '2hr 0m', status: 'Complete',
      rate: 28, charge: 56,
      expenses: [{ type: 'Customer Shopping', amount: 12.30 }],
      expenseTotal: 12.30, totalCharge: 68.30,
    },
    {
      date: '06/04/2026', type: 'Home Care', carer: 'Michael Osei',
      start: '09:00', duration: '1hr 0m', status: 'Complete',
      rate: 28, charge: 28,
      expenses: [], expenseTotal: 0, totalCharge: 28,
    },
    // A visit spanning two rates (e.g. crossing from a standard into a
    // bank holiday rate mid-visit) — Ben, 2026-09-04, discussed with
    // product: still one line item (not two rows, which they felt would
    // read as confusing), with the per-rate breakdown shown as a stacked
    // note under the Visit charge value instead — same value+note visual
    // language Expenses already uses. `rate` is null (there's no single
    // rate for this visit) — Components/InvoiceDocument.jsx's Rate column
    // renders "—" for that case; `charge` is still the real total
    // (3h × £28 + 2h × £56 = £196), so Total Charge/the totals-row sum
    // are completely unaffected — only the Visit charge cell's own
    // rendering branches on `rateSegments` being present.
    {
      date: '05/04/2026', type: 'Home Care', carer: 'Michael Osei',
      start: '22:00', duration: '5hrs 0m', status: 'Complete',
      rate: null, charge: 196,
      rateSegments: [{ hours: 3, rate: 28 }, { hours: 2, rate: 56 }],
      expenses: [], expenseTotal: 0, totalCharge: 196,
    },
  ],
}
