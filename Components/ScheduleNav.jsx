import { goToPage } from './splitPane'
// Tab bar under TopNav for the Schedule area — modeled directly on
// Components/OfficeNav.jsx (same shape: flat {key,label,href} list,
// href:null renders disabled). A real, reusable "schedule menu" shared
// across every prototype that needs it — currently schedule/leave-requests/
// and timesheets/filters/ (both Employee and Funders views). Timesheets
// always links to the Employee view specifically (no ?view=funders query),
// since that's this menu's own definition of "the Timesheets page" — the
// Funders toggle is a page-internal concern, not a separate destination.
// Shifts/Holidays & Absences stay inert placeholders until built. Schedule
// itself now links to schedule/daily-schedule/ (AIOP-23738's Daily Schedule
// grid, built for the Unassigned Visits list toggle) — the last of the two
// that had none.
const TABS = [
  { key: 'schedule',              label: 'Schedule',              href: '../../schedule/daily-schedule/' },
  { key: 'shifts',                label: 'Shifts',                href: null },
  { key: 'holidays-absences',     label: 'Holidays & Absences',   href: null },
  { key: 'leave-requests',        label: 'Holiday Requests',        href: '../../schedule/leave-requests/' },
  { key: 'timesheets',            label: 'Timesheets',            href: '../../timesheets/filters/' },
  { key: 'expenses',              label: 'Expenses',              href: '../../timesheets/expenses-review/' },
]

// tabBadges: optional { [tabKey]: count } map — same opt-in-per-consumer
// pattern as Components/CustomerProfileNav.jsx's own tabBadges prop (see
// its comment for the reasoning: only the page that actually owns the
// underlying data can compute a real count, so every other prototype
// sharing this nav — currently 3 Timesheets pages alongside Leave
// Requests — is unaffected unless it passes its own). Keyed by `key`
// here, not `label` like CustomerProfileNav — ScheduleNav's own TABS
// array already has a stable `key` field CustomerProfileNav's doesn't.
export default function ScheduleNav({ active, tabBadges = {} }) {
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
              {!!tabBadges[key] && <span className="schedule-tab-badge">{tabBadges[key]}</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
