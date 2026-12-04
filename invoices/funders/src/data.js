// Dummy data for the Funders list (the finance page, not a customer's
// Funders tab). Contacts follow the same shape as customer-profile/funders
// (AIOP-25987): one main contact (the To recipient), the rest optionally Cc.
// All names are invented.
export const CUSTOMER_POOL = ['Margaret Holloway', 'Arthur Barrington', 'Dorothy Fenn', 'Walter Prince', 'Edith Marlow', 'George Tilley', 'Joan Ashby']

export const FUNDER_TYPES = ['Private', 'Local authority', 'Clinical Commissioning Group']
export const CHARGE_METHODS = ['Planned time', 'Actual time']
export const INVOICE_CYCLES = ['Weekly', 'Bi-weekly', '4 weekly', 'Monthly']
export const STATUSES = ['Active', 'Inactive']

export const INITIAL_FUNDERS = [
  {
    id: 1, name: 'Brookvale Adult Services', type: 'Local authority', status: 'Active',
    chargeMethod: 'Planned time', paymentMethod: 'Standing Order', invoiceCycle: '4 weekly',
    deliveryEmail: true, deliveryPost: true, invoiceFormat: 'PDF',
    customers: ['Margaret Holloway', 'Arthur Barrington'],
    contacts: [
      { id: 'c1', name: 'Finance team', email: 'finance@brookvaleadu.example', number: '020 7946 0100', verified: true, main: true, emailInvoice: true },
      { id: 'c2', name: 'Sam Carter', email: 's.carter@brookvaleadu.example', number: '', verified: true, main: false, emailInvoice: true },
    ],
  },
  {
    id: 2, name: 'Marian Ashdown', type: 'Private', status: 'Inactive',
    chargeMethod: 'Planned time', paymentMethod: 'Direct Debit', invoiceCycle: null,
    deliveryEmail: false, deliveryPost: true, invoiceFormat: null,
    customers: ['Margaret Holloway'],
    contacts: [
      { id: 'c1', name: 'Tom Ellis', email: 't.ellis@marianashdow.example', number: '07700 900 102', verified: true, main: true, emailInvoice: true },
    ],
  },
  {
    id: 3, name: 'Colin Redfern (T)', type: 'Private', status: 'Inactive',
    chargeMethod: 'Planned time', paymentMethod: 'Direct Debit', invoiceCycle: null,
    deliveryEmail: false, deliveryPost: true, invoiceFormat: null,
    customers: ['Margaret Holloway'],
    contacts: [
      { id: 'c1', name: 'Hannah Price', email: 'h.price@colinredfern.example', number: '07700 900 103', verified: true, main: true, emailInvoice: true },
      { id: 'c2', name: 'Omar Haddad', email: 'o.haddad@colinredfern.example', number: '', verified: true, main: false, emailInvoice: true },
      { id: 'c3', name: 'Sam Carter', email: '', number: '07700 900 203', verified: false, main: false, emailInvoice: false },
    ],
  },
  {
    id: 4, name: 'Yvonne Pelham (T)', type: 'Private', status: 'Inactive',
    chargeMethod: 'Planned time', paymentMethod: 'Direct Debit', invoiceCycle: null,
    deliveryEmail: false, deliveryPost: true, invoiceFormat: null,
    customers: ['Margaret Holloway'],
    contacts: [
      { id: 'c1', name: 'Omar Haddad', email: 'o.haddad@yvonnepelham.example', number: '07700 900 104', verified: true, main: true, emailInvoice: true },
    ],
  },
  {
    id: 5, name: 'Desmond Tarrant (T)', type: 'Private', status: 'Inactive',
    chargeMethod: 'Planned time', paymentMethod: 'Direct Debit', invoiceCycle: null,
    deliveryEmail: false, deliveryPost: true, invoiceFormat: null,
    customers: ['Margaret Holloway'],
    contacts: [
      { id: 'c1', name: 'Sam Carter', email: 's.carter@desmondtarra.example', number: '07700 900 105', verified: true, main: true, emailInvoice: true },
    ],
  },
  {
    id: 6, name: 'Philippa Ward', type: 'Private', status: 'Active',
    chargeMethod: 'Planned time', paymentMethod: 'Direct Debit', invoiceCycle: 'Monthly',
    deliveryEmail: true, deliveryPost: false, invoiceFormat: 'PDF',
    customers: ['Margaret Holloway', 'Arthur Barrington', 'Dorothy Fenn'],
    contacts: [
      { id: 'c1', name: 'Priya Shah', email: 'p.shah@philippaward.example', number: '07700 900 106', verified: true, main: true, emailInvoice: true },
      { id: 'c2', name: 'Tom Ellis', email: 't.ellis@philippaward.example', number: '', verified: true, main: false, emailInvoice: true },
      { id: 'c3', name: 'Hannah Price', email: '', number: '07700 900 206', verified: false, main: false, emailInvoice: false },
    ],
  },
  {
    id: 7, name: 'Cecilia Moorcroft PW2 (Thornbury)', type: 'Private', status: 'Inactive',
    chargeMethod: 'Planned time', paymentMethod: 'Direct Debit', invoiceCycle: null,
    deliveryEmail: false, deliveryPost: true, invoiceFormat: null,
    customers: ['Margaret Holloway'],
    contacts: [
      { id: 'c1', name: 'Tom Ellis', email: 't.ellis@ceciliamoorc.example', number: '07700 900 107', verified: true, main: true, emailInvoice: true },
    ],
  },
  {
    id: 8, name: 'Eastmere County Council', type: 'Local authority', status: 'Active',
    chargeMethod: 'Planned time', paymentMethod: 'BACS', invoiceCycle: 'Bi-weekly',
    deliveryEmail: true, deliveryPost: false, invoiceFormat: 'PDF',
    customers: ['Margaret Holloway'],
    contacts: [
      { id: 'c1', name: 'Hannah Price', email: 'h.price@eastmerecoun.example', number: '07700 900 108', verified: true, main: true, emailInvoice: true },
    ],
  },
  {
    id: 9, name: 'Southfield Borough Council', type: 'Local authority', status: 'Active',
    chargeMethod: 'Planned time', paymentMethod: 'BACS', invoiceCycle: 'Weekly',
    deliveryEmail: true, deliveryPost: false, invoiceFormat: 'PDF',
    customers: ['Margaret Holloway', 'Arthur Barrington'],
    contacts: [
      { id: 'c1', name: 'Omar Haddad', email: 'o.haddad@southfieldbo.example', number: '07700 900 109', verified: true, main: true, emailInvoice: true },
      { id: 'c2', name: 'Sam Carter', email: 's.carter@southfieldbo.example', number: '', verified: true, main: false, emailInvoice: true },
      { id: 'c3', name: 'Priya Shah', email: '', number: '07700 900 209', verified: false, main: false, emailInvoice: false },
    ],
  },
  {
    id: 10, name: 'Brookvale Discharge to Assess', type: 'Clinical Commissioning Group', status: 'Active',
    chargeMethod: 'Planned time', paymentMethod: 'Standing Order', invoiceCycle: '4 weekly',
    deliveryEmail: true, deliveryPost: false, invoiceFormat: 'PDF',
    customers: ['Margaret Holloway', 'Arthur Barrington', 'Dorothy Fenn'],
    contacts: [
      { id: 'c1', name: 'Sam Carter', email: 's.carter@brookvaledis.example', number: '07700 900 110', verified: true, main: true, emailInvoice: true },
    ],
  },
  {
    id: 11, name: 'Reginald Hale (W)', type: 'Private', status: 'Inactive',
    chargeMethod: 'Planned time', paymentMethod: 'Direct Debit', invoiceCycle: null,
    deliveryEmail: false, deliveryPost: true, invoiceFormat: null,
    customers: ['Margaret Holloway'],
    contacts: [
      { id: 'c1', name: 'Priya Shah', email: 'p.shah@reginaldhale.example', number: '07700 900 111', verified: true, main: true, emailInvoice: true },
    ],
  },
  {
    id: 12, name: 'Lorna Whitcombe', type: 'Private', status: 'Active',
    chargeMethod: 'Planned time', paymentMethod: 'Direct Debit', invoiceCycle: 'Monthly',
    deliveryEmail: true, deliveryPost: false, invoiceFormat: 'PDF',
    customers: ['Margaret Holloway'],
    contacts: [
      { id: 'c1', name: 'Tom Ellis', email: 't.ellis@lornawhitcom.example', number: '07700 900 112', verified: true, main: true, emailInvoice: true },
      { id: 'c2', name: 'Hannah Price', email: 'h.price@lornawhitcom.example', number: '', verified: true, main: false, emailInvoice: true },
      { id: 'c3', name: 'Omar Haddad', email: '', number: '07700 900 212', verified: false, main: false, emailInvoice: false },
    ],
  },
  {
    id: 13, name: 'Harold Pennick (T)', type: 'Private', status: 'Inactive',
    chargeMethod: 'Planned time', paymentMethod: 'Direct Debit', invoiceCycle: null,
    deliveryEmail: false, deliveryPost: true, invoiceFormat: null,
    customers: ['Margaret Holloway'],
    contacts: [
      { id: 'c1', name: 'Hannah Price', email: 'h.price@haroldpennic.example', number: '07700 900 113', verified: true, main: true, emailInvoice: true },
    ],
  },
  {
    id: 14, name: 'Beatrice Yarrow (W/S)', type: 'Private', status: 'Inactive',
    chargeMethod: 'Planned time', paymentMethod: 'Direct Debit', invoiceCycle: null,
    deliveryEmail: false, deliveryPost: true, invoiceFormat: null,
    customers: ['Margaret Holloway'],
    contacts: [
      { id: 'c1', name: 'Omar Haddad', email: 'o.haddad@beatriceyarr.example', number: '07700 900 114', verified: true, main: true, emailInvoice: true },
    ],
  },
]

export const deliveryLabel = f => (f.deliveryEmail && f.deliveryPost ? 'Email and post' : f.deliveryEmail ? 'Email' : 'Post')
