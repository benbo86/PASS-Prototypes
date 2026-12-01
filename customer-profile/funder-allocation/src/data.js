// Funder allocation (AIOP-25879): a customer has at most one contributor, who
// pays part of the chosen visits. "By visit" (the default) means no
// contributor: each visit is funded by the funder chosen on the visit.

export const METHODS = [
  { key: 'visit', label: 'By visit', summary: 'By visit (Each visit funded by the funder chosen on the visit)' },
  { key: 'weekly', label: 'Weekly contribution', summary: 'Weekly contribution' },
  { key: 'percentage', label: 'Percentage', summary: 'Percentage' },
  { key: 'hourly', label: 'Hourly contribution', summary: 'Hourly contribution' },
]

export const CONTRIBUTORS = ['Redbridge Council', 'Havering Council', 'Barking and Dagenham Council']

// The customer's own funder, shown against each visit ("Funded by ...").
export const VISIT_FUNDER = 'Patricia Allin'
export const VISITS = [
  { id: 'morning', title: 'Morning call' },
  { id: 'lunch', title: 'Lunch' },
  { id: 'tea', title: 'Tea call' },
  { id: 'evening', title: 'Evening' },
]

export const INITIAL_ALLOCATION = {
  method: 'visit',
  contributor: '',
  amount: '',
  fullContribution: false,
  visitIds: [],
  startDate: null,
  endDate: null,
  ongoing: false,
}

export const fmtGBP = n => `£${Number(n).toFixed(2)}`
export const fmtDate = d => d
  ? d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
  : ''
