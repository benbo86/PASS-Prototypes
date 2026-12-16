import { goToPage } from './splitPane'
// Tab bar under TopNav for the Finance area (same shape as ScheduleNav):
// a flat {key,label,href} list, href:null renders disabled. Only pages that
// exist as prototypes link anywhere.
const TABS = [
  { key: 'invoices',      label: 'Invoices',            href: '../../invoices/list/' },
  { key: 'gpa',           label: 'Gross Pay Advice',    href: '../../gross-pay-advice/holiday-deduction/' },
  { key: 'charge-rates',  label: 'Charge Rates',        href: null },
  { key: 'pay-rates',     label: 'Pay Rates',           href: null },
  { key: 'cancellation',  label: 'Cancellation Policies', href: null },
  { key: 'funders',       label: 'Funders',             href: '../../invoices/funders/' },
  { key: 'visits-summary', label: 'Visits Summary',     href: '../../invoices/visits-summary/' },
]

export default function FinanceNav({ active }) {
  return (
    <div className="schedule-tab-bar">
      <ul className="schedule-tabs">
        {TABS.map(({ key, label, href }) => (
          <li key={key} className={active === key ? 'active' : ''}>
            <button
              onClick={() => href && goToPage(href)}
              style={!href ? { opacity: 0.4, cursor: 'default' } : undefined}
            >
              {label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
