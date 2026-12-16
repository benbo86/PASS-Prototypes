import { useMemo, useRef, useState } from 'react'
import PeopleListLayout, {
  PersonCard, StatusBadge, CheckGroup, RadioGroup, FilterPanel, matchesQuery, chipSearchText,
} from '../../../Components/PeopleList'
import SlidePanel from '../../../Components/SlidePanel'
import FilterDropdown from '../../../Components/FilterDropdown'
import Pagination from '../../../Components/Pagination'
import ActionsMenu from '../../../Components/ActionsMenu'
import RowActionsMenu from '../../../Components/RowActionsMenu'
import Tooltip from '../../../Components/Tooltip'
import AppActivity from '../../../Components/EmployeeAppActivity'
import { EMPLOYEES_LIST, STATUS_LABEL } from '../../list/src/employeesListData'

// Employees list with magic-link password links (AIOP-25862). Same list as employees/list, plus an
// Actions menu with "Send password link" that opens a slide-out list to choose who gets one (and a
// per-card Send/Resend button for one person), "No email" + "No mobile" badges (only when both are missing) and a "No contact details" filter, and a status line.
//
// Who can invite (decided, not yet in the ticket): whoever can already edit employees,
// and only employees whose role is below their own. The "Viewing as" switch is
// prototype-only, to show how the rule changes what you can invite.

const ROLES = ['Super user', 'Care Manager', 'Supervisor', 'Careworker']
const RANK = { Careworker: 1, Supervisor: 2, 'Care Manager': 3, 'Super user': 4 }
const SENIOR = new Set(['Supervisor', 'Care Manager', 'Super user'])
const VIEWERS = ['Care Manager', 'Super user']
const TODAY = '26 Nov 2026'

const WarningIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" className="warning-icon">
    <path d="M10.27,3.99 C11.04,2.66 12.96,2.66 13.73,3.99 L21.26,17 C22.03,18.33 21.07,20 19.53,20 L4.47,20 C2.93,20 1.97,18.33 2.74,17 Z M12,15 C11.4477153,15 11,15.4477153 11,16 C11,16.5522847 11.4477153,17 12,17 C12.5522847,17 13,16.5522847 13,16 C13,15.4477153 12.5522847,15 12,15 Z M12,7 C11.4477153,7 11,7.44771525 11,8 L11,12 C11,12.5522847 11.4477153,13 12,13 C12.5522847,13 13,12.5522847 13,12 L13,8 C13,7.44771525 12.5522847,7 12,7 Z"/>
  </svg>
)

const ChevronDown = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
    <polygon points="16.6 8.6 12 13.2 7.4 8.6 6 10 12 16 18 10" />
  </svg>
)

// Same as the UI kit's Actions button icon
const SettingsIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M13.5759 2.85953C14.1433 1.88245 15.341 1.47271 16.3181 1.88245C17.1375 2.22915 17.894 2.67041 18.6189 3.20623C19.4699 3.8366 19.7221 5.06583 19.1547 6.04291C18.8395 6.61024 18.8395 7.30365 19.1547 7.87099C19.4699 8.43832 20.0688 8.78503 20.7307 8.78503C21.8653 8.78503 22.8109 9.63603 22.937 10.7392C23 11.1489 23 11.5902 23 11.9999C23 12.4097 23 12.8509 22.937 13.2607C22.8109 14.3638 21.8653 15.2148 20.7307 15.2148C20.1003 15.2148 19.4699 15.5615 19.1547 16.1289C18.8395 16.6962 18.8395 17.3896 19.1547 17.9569C19.7221 18.934 19.4699 20.1317 18.6189 20.7936C17.894 21.3294 17.1375 21.7707 16.3181 22.1174C16.0344 22.212 15.7822 22.275 15.4986 22.275C14.7421 22.275 13.9857 21.8653 13.5759 21.1403C13.2607 20.573 12.6304 20.2263 12 20.2263C11.3696 20.2263 10.7393 20.573 10.4241 21.1403C9.85673 22.1174 8.65903 22.5271 7.68195 22.1174C6.86246 21.7707 6.10602 21.3294 5.38109 20.7936C4.53009 20.1633 4.27794 18.934 4.84527 17.9569C5.16046 17.3896 5.16046 16.6962 4.84527 16.1289C4.53009 15.5615 3.93123 15.2148 3.26934 15.2148C2.13467 15.2148 1.18911 14.3638 1.06304 13.2607C1.03152 12.8509 1 12.4097 1 11.9999C1 11.5902 1 11.1489 1.06304 10.7392C1.18911 9.63603 2.13467 8.78503 3.26934 8.78503C3.89971 8.78503 4.53009 8.43832 4.84527 7.87099C5.16046 7.30365 5.16046 6.61024 4.84527 6.04291C4.27794 5.06583 4.53009 3.86812 5.38109 3.20623C6.10602 2.67041 6.86246 2.22915 7.68195 1.88245C8.69054 1.47271 9.85673 1.88245 10.4241 2.85953C10.7393 3.42686 11.3696 3.77357 12 3.77357C12.6304 3.77357 13.2607 3.42686 13.5759 2.85953ZM15.6246 3.58445C15.4355 3.4899 15.2779 3.61597 15.1834 3.77357C14.5215 4.90824 13.3238 5.60165 12 5.60165C10.6762 5.60165 9.47851 4.90824 8.81662 3.77357C8.72206 3.64749 8.53295 3.52142 8.37536 3.58445C7.68195 3.86812 7.05158 4.24635 6.45272 4.68761C6.32665 4.78216 6.32665 5.00279 6.4212 5.16039C7.08309 6.29506 7.08309 7.68188 6.4212 8.81655C5.79083 9.9197 4.5616 10.6446 3.26934 10.6446C3.08023 10.6446 2.92264 10.7707 2.89112 10.9598C2.8596 11.3065 2.82808 11.6532 2.82808 11.9999C2.82808 12.3466 2.8596 12.6933 2.89112 13.04C2.89112 13.2292 3.04871 13.3552 3.26934 13.3552C4.5616 13.3552 5.75931 14.0486 6.4212 15.1833C7.05158 16.318 7.08309 17.7048 6.4212 18.8395C6.32665 18.9971 6.29513 19.2177 6.45272 19.3122C7.05158 19.7535 7.68195 20.1317 8.37536 20.4154C8.56447 20.51 8.72206 20.3839 8.81662 20.2263C9.47851 19.0916 10.6762 18.3982 12 18.3982C13.3238 18.3982 14.5215 19.0916 15.1834 20.2263C15.2779 20.3524 15.467 20.4784 15.6246 20.4154C16.3181 20.1317 16.9484 19.7535 17.5473 19.3122C17.6734 19.2177 17.6734 18.9971 17.5788 18.8395C16.9169 17.7048 16.9169 16.318 17.5788 15.1833C18.2092 14.0802 19.4384 13.3552 20.7307 13.3552C20.9198 13.3552 21.0774 13.2292 21.1089 13.04C21.1719 12.6933 21.1719 12.3466 21.1719 11.9999C21.1719 11.6532 21.1404 11.3065 21.1089 10.9598C21.1089 10.7707 20.9513 10.6446 20.7307 10.6446C19.4384 10.6446 18.2407 9.95122 17.5788 8.81655C16.9484 7.68188 16.9169 6.29506 17.5788 5.16039C17.6734 5.00279 17.7049 4.78216 17.5473 4.68761C16.9484 4.24635 16.2865 3.86812 15.6246 3.58445ZM12 8.34377C14.0172 8.34377 15.6562 9.98274 15.6562 11.9999C15.6562 14.0171 14.0172 15.6561 12 15.6561C9.98281 15.6561 8.34384 14.0171 8.34384 11.9999C8.34384 9.98274 9.98281 8.34377 12 8.34377ZM12 10.1718C10.9914 10.1718 10.1719 10.9913 10.1719 11.9999C10.1719 13.0085 10.9914 13.828 12 13.828C13.0086 13.828 13.8281 13.0085 13.8281 11.9999C13.8281 10.9913 13.0086 10.1718 12 10.1718Z" />
  </svg>
)

// The shared fixture still has roles PASS doesn't have (Manager, Care Coordinator, Test). Map them here.
const ROLE_MAP = { Manager: 'Care Manager', 'Care Coordinator': 'Care Manager', Test: 'Careworker' }
// A few people without contact details, so the "can't invite" cases show
const CONTACT = {
  'e-mr-contract-backdate': { mobile: null, email: null },
  'e-mr-tom-evans': { email: null },
  'e-mr-sean-o-brien': { mobile: null },
}
const EMPLOYEES = EMPLOYEES_LIST.map(e => ({ ...e, role: ROLE_MAP[e.role] ?? e.role, ...CONTACT[e.id] }))

const SEED_INVITES = {
  'e-mrs-priya-chambers': { status: 'invited', date: '24 Nov 2026' },
  'e-mr-paul-hall': { status: 'invited', date: '25 Nov 2026' },
  'e-mr-dean-cooper': { status: 'expired', date: '10 Nov 2026' },
  'e-mr-raj-dhillon': { status: 'accepted', date: '3 Nov 2026' },
}
// What the Link status column and its filter call each state
const LINK_LABEL = { none: 'Not sent', invited: 'Sent', expired: 'Expired', accepted: 'Accepted' }

function blockReason(e, viewer, invite) {
  if (!(RANK[e.role] < RANK[viewer])) return `A ${viewer} can only invite employees in a lower role`
  if (!e.email && !e.mobile) return 'No email and no mobile number, so there is nowhere to send the invite'
  if (invite?.status === 'invited') return 'A password link has already been sent. You can resend it once it has expired'
  return null
}
const hasPassword = (e, invite) => Boolean(e.app) || invite?.status === 'accepted'
const noContact = e => !e.email && !e.mobile

const searchable = e => [e.fullName, e.role, STATUS_LABEL[e.status], e.mobile ?? '', e.email ?? '', ...chipSearchText(e.chips)].join(' ').toLowerCase()

const STATUS_OPTIONS = ['active', 'inactive', 'leaver'].map(key => ({ key, label: STATUS_LABEL[key] }))
const ROLE_OPTIONS = ROLES.map(r => ({ key: r, label: r }))
const NO_FILTERS = { statuses: [], roles: [] }
const DEFAULT_FILTERS = { ...NO_FILTERS, statuses: ['active'] }
const filterCount = f => f.statuses.length + f.roles.length

// Column filter icons, as in Timesheets
const FilterIcon = ({ active }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" className={`col-icon ${active ? 'col-icon--active' : ''}`}>
    {active
      ? <path d="M10.5,15.7658125 L10.5,12 L10.5,12 L6.75103413,7.83448237 C6.56630462,7.62922736 6.58294383,7.31308244 6.78819884,7.12835293 C6.88001119,7.04572181 6.99916031,7 7.1226812,7 L16.8773188,7 C17.1534612,7 17.3773188,7.22385763 17.3773188,7.5 C17.3773188,7.62352089 17.331597,7.74267001 17.2489659,7.83448237 L13.5,12 L13.5,12 L13.5,17.4324792 C13.5,17.7086216 13.2761424,17.9324792 13,17.9324792 C12.8830317,17.9324792 12.7697653,17.8914711 12.6799078,17.8165898 L10.6799078,16.1499232 C10.5659115,16.0549263 10.5,15.9142024 10.5,15.7658125 Z" fill="currentColor" />
      : <path d="M15 17c0-.552-.448-1-1-1h-4c-.552 0-1 .448-1 1s.448 1 1 1h4c.552 0 1-.448 1-1zm3-5c0-.552-.448-1-1-1H7c-.552 0-1 .448-1 1s.448 1 1 1h10c.552 0 1-.448 1-1zM4 8h16c.552 0 1-.448 1-1s-.448-1-1-1H4c-.552 0-1 .448-1 1s.448 1 1 1z" fill="currentColor" />}
  </svg>
)
const ChevronLeft = () => (<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M15.7 16.9L11.1 12.3L15.7 7.70005L14.3 6.30005L8.30001 12.3L14.3 18.3L15.7 16.9Z" /></svg>)
const ChevronRight = () => (<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M8.29999 7.70005L12.9 12.3L8.29999 16.9L9.69999 18.3L15.7 12.3L9.69999 6.30005L8.29999 7.70005Z" /></svg>)
const CloseIcon = () => (<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><polygon fill="currentColor" stroke="currentColor" strokeLinejoin="round" points="18 7.2 16.8 6 12 10.8 7.2 6 6 7.2 10.8 12 6 16.8 7.2 18 12 13.2 16.8 18 18 16.8 13.2 12" /></svg>)

// The panel's table filters, one per column that can be filtered (text columns search, the rest tick from a list)
const NO_COL_FILTERS = { names: new Set(), roles: new Set(), email: '', mobile: '', statuses: new Set() }
const PW_STATUSES = [LINK_LABEL.none, LINK_LABEL.invited, LINK_LABEL.expired, LINK_LABEL.accepted, 'No contact details']
const stripTitle = n => n.replace(/^(Mr|Mrs|Ms|Miss|Dr)\s+/, '')
const ALL_NAMES = EMPLOYEES.map(e => e.fullName)
// There is no employee profile page in this repo yet, so this opens this prototype in a new tab. Change it here when there is one.
const profileUrl = e => `${window.location.pathname}?employee=${encodeURIComponent(e.id)}`

export default function App() {
  const [viewer, setViewer] = useState('Care Manager')
  const [query, setQuery] = useState('')
  const [direction, setDirection] = useState('asc')
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [invites, setInvites] = useState(SEED_INVITES)
  const [selected, setSelected] = useState(() => new Set())
  const [showWho, setShowWho] = useState(false)
  const [panel, setPanel] = useState(null) // null | { only: employee id | null }
  const [colFilters, setColFilters] = useState(NO_COL_FILTERS)
  const [sort, setSort] = useState({ col: null, dir: 'asc' })
  const [openDD, setOpenDD] = useState(null)
  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(15)
  const anchorRefs = useRef({})
  const [toast, setToast] = useState(null)

  const statusOf = e => invites[e.id]?.status ?? 'none'
  const items = useMemo(() => EMPLOYEES
    .filter(e => (!filters.statuses.length || filters.statuses.includes(e.status))
      && (!filters.roles.length || filters.roles.includes(e.role))
      && matchesQuery(searchable(e), query))
    .sort((a, b) => (direction === 'asc' ? 1 : -1) * a.surname.localeCompare(b.surname)),
  [filters, query, direction, invites])

  const blockedFor = e => blockReason(e, viewer, invites[e.id])
  const flash = text => { setToast(text); setTimeout(() => setToast(null), 3500) }
  const toggleIn = (field, value) => setFilters(f => ({ ...f, [field]: f[field].includes(value) ? f[field].filter(x => x !== value) : [...f[field], value] }))
  const changeViewer = v => { setViewer(v); setSelected(new Set()) }

  // The panel lists every active employee (leavers and inactive employees can't be sent a link), whatever the page's filters are
  const pwStatusOf = e => (noContact(e) ? 'No contact details' : LINK_LABEL[statusOf(e)])
  const scopePeople = useMemo(() => EMPLOYEES.filter(e => e.status === 'active').sort((a, b) => a.surname.localeCompare(b.surname)), [])
  const panelPeople = useMemo(() => {
    const f = colFilters
    const rows = scopePeople.filter(e => (!f.names.size || f.names.has(e.fullName))
      && (!f.roles.size || f.roles.has(e.role))
      && matchesQuery((e.email ?? '').toLowerCase(), f.email) && matchesQuery((e.mobile ?? '').toLowerCase(), f.mobile)
      && (!f.statuses.size || f.statuses.has(pwStatusOf(e))))
    if (!sort.col) return rows
    const val = e => sort.col === 'name' ? (sort.nameField === 'first' ? stripTitle(e.fullName) : e.surname + e.fullName) : sort.col === 'role' ? e.role : sort.col === 'email' ? (e.email ?? '') : sort.col === 'mobile' ? (e.mobile ?? '') : pwStatusOf(e)
    return [...rows].sort((a, b) => (sort.dir === 'asc' ? 1 : -1) * val(a).localeCompare(val(b)))
  }, [scopePeople, colFilters, sort, invites])
  const totalRows = panelPeople.length
  const totalPages = Math.max(1, Math.ceil(totalRows / rowsPerPage))
  const safePage = Math.min(page, totalPages)
  const showStart = totalRows === 0 ? 0 : (safePage - 1) * rowsPerPage + 1
  const showEnd = Math.min(safePage * rowsPerPage, totalRows)
  const pageRows = panelPeople.slice(showStart ? showStart - 1 : 0, showEnd)
  const anyColFilter = colFilters.names.size + colFilters.roles.size + colFilters.statuses.size > 0 || Boolean(colFilters.email || colFilters.mobile)
  const openDropdown = id => setOpenDD(prev => (prev === id ? null : id))
  const closeDropdown = () => setOpenDD(null)
  const setCol = (patch, col, sortDir, nameField) => { setColFilters(f => ({ ...f, ...patch })); setPage(1); if (col && sortDir) setSort({ col, dir: sortDir, nameField }) }
  const clearCol = (patch, col) => { setColFilters(f => ({ ...f, ...patch })); setPage(1); if (col) setSort(s => (s.col === col ? { col: null, dir: 'asc' } : s)) }
  const clearAllColFilters = () => { setColFilters(NO_COL_FILTERS); setSort({ col: null, dir: 'asc' }); setPage(1) }
  const panelEligible = panelPeople.filter(e => !blockedFor(e))
  const selectedPeople = [...selected].map(id => EMPLOYEES.find(e => e.id === id)).filter(e => e && !blockedFor(e))
  const withPassword = selectedPeople.filter(e => hasPassword(e, invites[e.id])).map(e => e.fullName)
  const countWhere = pred => EMPLOYEES.filter(e => !blockedFor(e) && pred(e)).length

  const openPanel = only => {
    setPanel({}); clearAllColFilters(); setOpenDD(null)
    setSelected(new Set(only ? [only] : []))
  }
  const closePanel = () => { setPanel(null); setSelected(new Set()) }
  const toggleSelect = id => setSelected(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  const selectWhere = pred => setSelected(new Set(panelEligible.filter(pred).map(e => e.id)))
  const allTicked = panelEligible.length > 0 && panelEligible.every(e => selected.has(e.id))
  const toggleAll = () => setSelected(allTicked ? new Set() : new Set(panelEligible.map(e => e.id)))
  const send = () => {
    const ids = selectedPeople.map(e => e.id)
    setInvites(prev => ({ ...prev, ...Object.fromEntries(ids.map(id => [id, { status: 'invited', date: TODAY }])) }))
    closePanel()
    flash(ids.length === 1 ? 'Password link sent' : `Password links sent to ${ids.length} employees`)
  }

  const bar = (
    <div className="inv-bar">
      <div className="inv-bar-left"><span className="count-label">{items.length} {items.length === 1 ? 'employee' : 'employees'}</span></div>
      <div className="inv-bar-right">
        <ActionsMenu
          trigger={({ toggle }) => (
            <button type="button" className="round-btn tertiary-btn btn-icon-left btn-icon-right" onClick={toggle}>
              <SettingsIcon /> Actions <ChevronDown />
            </button>
          )}
          items={[{ label: 'Send password links', onClick: () => openPanel(null) }]}
        />
      </div>
    </div>
  )

  function Card({ e }) {
    const reason = blockedFor(e)
    return (
      <PersonCard
        name={e.fullName} photo={e.photo} initials={e.initials} avatarColor={e.avatarColor}
        cardClassName={noContact(e) ? 'inv-nocontact' : ''}
        status={(
          <div className="inv-card-end">
            <StatusBadge label={STATUS_LABEL[e.status]} tone={e.status === 'active' ? 'active' : 'muted'} />
            <RowActionsMenu items={[{ label: 'Send password link', onClick: () => openPanel(e.id), disabled: Boolean(reason), disabledReason: reason }]} />
          </div>
        )}
        subtitle={<span className={`pl-role${SENIOR.has(e.role) ? ' pl-role--senior' : ''}`} title={e.role}>{e.role}</span>}
        flags={noContact(e) ? (
          <>
            <a className="inv-badge" href={profileUrl(e)} target="_blank" rel="noopener noreferrer" title="No email and no mobile number, so a password link can't be sent. Open their profile (new tab) to add one.">
              <WarningIcon /> No email
            </a>
            <a className="inv-badge" href={profileUrl(e)} target="_blank" rel="noopener noreferrer" title="No email and no mobile number, so a password link can't be sent. Open their profile (new tab) to add one.">
              <WarningIcon /> No mobile
            </a>
          </>
        ) : undefined}
        details={[
          { label: 'Mobile', value: e.mobile ?? 'Not provided' },
          { label: 'Telephone', value: e.telephone ?? 'Not provided' },
          { label: 'Email', value: e.email ?? 'Not provided' },
        ]}
        extra={<AppActivity app={e.app} />}
        chips={e.chips}
      />
    )
  }

  function statusCell(e) {
    const invite = invites[e.id]
    const status = statusOf(e)
    const roleBlocked = !(RANK[e.role] < RANK[viewer])
    return (
      <>
        {noContact(e)
          ? <Tooltip text="No email and no mobile number, so a password link can't be sent. Add one on their profile first."><span className="inv-pill inv-pill--missing"><WarningIcon /> No contact details</span></Tooltip>
          : <span className={`inv-pill inv-pill--${status}`}>{LINK_LABEL[status]}</span>}
        {!noContact(e) && status !== 'none' && (
          <span className="inv-cell-note inv-cell-sub">{invite.date}{status === 'invited' && !roleBlocked ? ' · You can resend it once it has expired' : ''}</span>
        )}
        {roleBlocked && <span className="inv-cell-note inv-cell-sub">Role is not lower than yours</span>}
      </>
    )
  }

  const panelFooter = (
    <div className="inv-footer">
      {withPassword.length > 0 && (
        <div className="warning-banner orange inv-review-banner">
          <WarningIcon />
          <div>
            <h4>{withPassword.length === 1 ? '1 employee already has a password' : `${withPassword.length} employees already have a password`}</h4>
            <p>
              Their old password stops working once they set a new one, and they will need to set up MFA again.{' '}
              <button type="button" className="inv-link" aria-expanded={showWho} onClick={() => setShowWho(v => !v)}>{showWho ? 'Hide who' : 'Show who'}</button>
            </p>
            {showWho && <ul className="inv-who">{withPassword.map(n => <li key={n}>{n}</li>)}</ul>}
          </div>
        </div>
      )}
      <div className="inv-footer-buttons">
        <button type="button" className="round-btn tertiary-btn" onClick={closePanel}>Cancel</button>
        <button type="button" className="round-btn primary-btn" disabled={selectedPeople.length === 0} onClick={send}>
          Send {selectedPeople.length === 1 ? 'password link' : 'password links'}
        </button>
      </div>
    </div>
  )

  return (
    <>
      <PeopleListLayout
        activeNav="employees"
        title="Employees" addLabel="Add employee" noun="employee" nounPlural="employees" idPrefix="invites"
        searchPlaceholder="Search employees..."
        emptyHint="a name, role, phone number, email or area"
        query={query} onQueryChange={setQuery}
        filtersCount={filterCount(filters)}
        onClearFilters={() => setFilters(NO_FILTERS)}
        filterPanel={
          <FilterPanel noun="employee" nounPlural="employees" resultCount={items.length} canClear={filterCount(filters) > 0} onClear={() => setFilters(NO_FILTERS)}>
            <div className="pl-filter-cols">
              <CheckGroup legend="Status" options={STATUS_OPTIONS} selected={filters.statuses} onToggle={k => toggleIn('statuses', k)} />
              <CheckGroup legend="Role" options={ROLE_OPTIONS} selected={filters.roles} onToggle={k => toggleIn('roles', k)} />
            </div>
          </FilterPanel>
        }
        sortPanel={
          <RadioGroup legend="Sort direction" name="invites-sort-direction" value={direction} onChange={setDirection}
            options={[{ value: 'asc', label: 'Ascending' }, { value: 'desc', label: 'Descending' }]} />
        }
        sortDirection={direction}
        sortIsDefault={direction === 'asc'}
        groupedByLetter
        items={items}
        renderCard={e => <Card e={e} />}
        toolbarExtra={bar}
      >
      <SlidePanel open={Boolean(panel)} onClose={closePanel} title="Send password links" className="inv-panel" footer={panelFooter}
        headerExtra={<p className="inv-panel-intro">Choose who should get a link to set their own password. It&rsquo;s sent by email, plus SMS for Careworkers and Supervisors, and expires after 7 days.</p>}>
        <div className="ts-header-sub-row">
          <div className="ts-header-sub-left inv-sub-left">
            <div className="ts-sub-item"><span className="ts-sub-label">Selected:</span><span className="ts-sub-value">{selectedPeople.length} – {scopePeople.length}</span></div>
            <div className="ts-sub-item"><span className="ts-sub-label">Showing:</span><span className="ts-sub-value">{showStart} – {showEnd} of {totalRows}</span></div>
            <button type="button" className="inv-nav-arrow" aria-label="Previous page" disabled={safePage <= 1} onClick={() => setPage(Math.max(1, safePage - 1))}><ChevronLeft /></button>
            <button type="button" className="inv-nav-arrow" aria-label="Next page" disabled={safePage >= totalPages} onClick={() => setPage(Math.min(totalPages, safePage + 1))}><ChevronRight /></button>
            {anyColFilter && <button type="button" className="clear-btn" onClick={clearAllColFilters}><CloseIcon /> Clear</button>}
          </div>
          <div className="ts-header-sub-right">
          <ActionsMenu
            trigger={({ toggle }) => (
              <button type="button" className="round-btn secondary-btn btn-icon-right" onClick={toggle}>Select <ChevronDown /></button>
            )}
            items={[
              { label: `Not yet sent (${panelEligible.filter(e => statusOf(e) === 'none').length})`, onClick: () => selectWhere(e => statusOf(e) === 'none'), disabled: !panelEligible.some(e => statusOf(e) === 'none'), disabledReason: 'Nobody here is waiting for a first link' },
              { label: `Expired (${panelEligible.filter(e => statusOf(e) === 'expired').length})`, onClick: () => selectWhere(e => statusOf(e) === 'expired'), disabled: !panelEligible.some(e => statusOf(e) === 'expired'), disabledReason: 'No expired links here' },
              { label: `All (${panelEligible.length})`, onClick: () => selectWhere(() => true), disabled: panelEligible.length === 0, disabledReason: 'There is nobody here you can send a password link to' },
              { label: 'None', onClick: () => setSelected(new Set()) },
            ]}
          />
          </div>
        </div>
        <div className="table-wrap inv-table">
          <table className="data-table inv-data-table">
            <colgroup><col className="inv-col-check" /><col className="inv-col-name" /><col className="inv-col-role" /><col className="inv-col-email" /><col className="inv-col-mobile" /><col /></colgroup>
            <thead>
              <tr>
                <th className="check-col"><label className="checkbox-wrap"><input type="checkbox" checked={allTicked} disabled={panelEligible.length === 0} onChange={toggleAll} aria-label="Select all who can be sent a link" /><span className="checkbox-box" /></label></th>
                {[
                  { id: 'name', label: 'Name', active: colFilters.names.size > 0,
                    dd: <FilterDropdown items={ALL_NAMES} selected={colFilters.names} onApply={(sel, dir, nameField) => setCol({ names: sel }, 'name', dir, nameField)} hasNameSort onClear={() => clearCol({ names: new Set() }, 'name')} isOpen={openDD === 'name'} onClose={closeDropdown} anchorEl={anchorRefs.current.name} zIndex={10850} /> },
                  { id: 'role', label: 'Role', active: colFilters.roles.size > 0,
                    dd: <FilterDropdown items={ROLES} selected={colFilters.roles} onApply={(sel, dir) => setCol({ roles: sel }, 'role', dir)} onClear={() => clearCol({ roles: new Set() }, 'role')} isOpen={openDD === 'role'} onClose={closeDropdown} anchorEl={anchorRefs.current.role} zIndex={10850} /> },
                  { id: 'email', label: 'Email', active: Boolean(colFilters.email),
                    dd: <FilterDropdown items={[]} selected={new Set()} onApply={(_, __, ___, search) => setCol({ email: search || '' })} onClear={() => clearCol({ email: '' })} searchOnly hasSort={false} isOpen={openDD === 'email'} onClose={closeDropdown} anchorEl={anchorRefs.current.email} zIndex={10850} /> },
                  { id: 'mobile', label: 'Mobile', active: Boolean(colFilters.mobile),
                    dd: <FilterDropdown items={[]} selected={new Set()} onApply={(_, __, ___, search) => setCol({ mobile: search || '' })} onClear={() => clearCol({ mobile: '' })} searchOnly hasSort={false} isOpen={openDD === 'mobile'} onClose={closeDropdown} anchorEl={anchorRefs.current.mobile} zIndex={10850} /> },
                  { id: 'status', label: 'Link status', active: colFilters.statuses.size > 0,
                    dd: <FilterDropdown items={PW_STATUSES} selected={colFilters.statuses} onApply={(sel, dir) => setCol({ statuses: sel }, 'status', dir)} onClear={() => clearCol({ statuses: new Set() }, 'status')} isOpen={openDD === 'status'} onClose={closeDropdown} anchorEl={anchorRefs.current.status} zIndex={10850} /> },
                ].map(c => (
                  <th key={c.id}>
                    <span>{c.label}</span>
                    <button type="button" ref={el => { anchorRefs.current[c.id] = el }} data-devmode-passthrough="true" aria-label={`Filter ${c.label}`}
                      className={`col-icon-btn ${c.active ? 'col-icon-btn--active' : ''}`} onClick={() => openDropdown(c.id)}>
                      <FilterIcon active={c.active} />
                    </button>
                    {c.dd}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 && <tr><td colSpan={6} className="table-empty">No employees match the current filters</td></tr>}
              {pageRows.map(e => {
                const blocked = blockedFor(e)
                const ticked = selected.has(e.id) && !blocked
                return (
                  <tr key={e.id} className={`${blocked ? 'inv-row-blocked' : 'data-row'}${ticked ? ' inv-row-selected' : ''}`} onClick={() => !blocked && toggleSelect(e.id)}>
                    <td className="check-col"><label className="checkbox-wrap" onClick={ev => ev.stopPropagation()}><input type="checkbox" checked={ticked} disabled={Boolean(blocked)} onChange={() => toggleSelect(e.id)} aria-label={`Select ${e.fullName}`} /><span className="checkbox-box" style={blocked ? { opacity: 0.4 } : undefined} /></label></td>
                    <td className="td-name"><a className="inv-name-link" href={profileUrl(e)} target="_blank" rel="noopener noreferrer" onClick={ev => ev.stopPropagation()} title={`Open ${e.fullName}'s profile in a new tab`}>{e.fullName}</a></td>
                    <td>{e.role}</td>
                    <td className="inv-ellipsis" title={e.email ?? undefined}>{e.email ?? <span className="inv-cell-empty">—</span>}</td>
                    <td className="nowrap">{e.mobile ?? <span className="inv-cell-empty">—</span>}</td>
                    <td>{statusCell(e)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <Pagination page={safePage} totalPages={totalPages} rowsPerPage={rowsPerPage} showStart={showStart} showEnd={showEnd} totalRows={totalRows}
          onPageChange={setPage} onRowsPerPageChange={n => { setRowsPerPage(n); setPage(1) }} />
      </SlidePanel>
      <div className="inv-proto" data-devmode-passthrough="true">
        <span className="inv-proto-tag">Prototype</span>
        <label className="inv-proto-label" htmlFor="inv-viewing-as">Viewing as</label>
        <select id="inv-viewing-as" className="inv-proto-select" value={viewer} onChange={e => changeViewer(e.target.value)}>
          {VIEWERS.map(v => <option key={v}>{v}</option>)}
        </select>
      </div>
      {toast && <div className="inv-toast" role="status">{toast}</div>}
      </PeopleListLayout>
    </>
  )
}
