import { useState, useMemo, useRef, useCallback } from 'react'
import SideNav from '../../../Components/SideNav'
import TopNav from '../../../Components/TopNav'
import FinanceNav from '../../../Components/FinanceNav'
import FilterDropdown from '../../../Components/FilterDropdown'
import ActionsMenu from '../../../Components/ActionsMenu'
import Pagination from '../../../Components/Pagination'
import ModalPanel from '../../../Components/ModalPanel'
import SearchSelect from '../../../Components/SearchSelect'
import DevToolbar from '../../../Components/DevToolbar'
import DevMode from '../../../Components/DevMode'
import DevComments from '../../../Components/DevComments'
import DevEdit from '../../../Components/DevEdit'
import WireframeToggle from '../../../Components/WireframeToggle'
import AuditCapture from '../../../Components/AuditCapture'
import { INITIAL_VISITS, CARE_TYPES, FUNDERS, FUNDER_LIST, FUNDER_TYPES, CHARGE_SHEETS, PAY_SHEETS, CADENCES, STATUSES, NOT_SET, isComplete } from './data'

// Finance > Visits Summary (AIOP-25980). Like the live page it only lists visits still
// missing a care type, funder or charge rate sheet, and they drop off once complete.
// Select > All/None (or the row checkboxes, last column), then Bulk edit:
// set funder, charge rate sheet, pay rate sheet and/or care type in one go. Fields on
// "Leave unchanged" stay as they are; visits with a verified timesheet are never
// changed; every change is audited; without finance permission only care type is
// offered. (The ticket's criterion that a funder limits the charge rate sheets isn't
// built: in the product funders aren't linked to charge rate sheets.)

const ChevronDown = () => (
  <svg width="24" height="24" viewBox="0 0 24 24"><polygon points="16.6,8.6 12,13.2 7.4,8.6 6,10 12,16 18,10" fill="currentColor" /></svg>
)
const ChevronLeft = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M15.7 16.9L11.1 12.3L15.7 7.70005L14.3 6.30005L8.30001 12.3L14.3 18.3L15.7 16.9Z" /></svg>
)
const ChevronRight = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M8.29999 7.70005L12.9 12.3L8.29999 16.9L9.69999 18.3L15.7 12.3L9.69999 6.30005L8.29999 7.70005Z" /></svg>
)
const BackIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15,18 9,12 15,6" /></svg>
)
const FilterIcon = ({ active }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" className={`col-icon ${active ? 'col-icon--active' : ''}`}>
    <path d="M15 17c0-.552-.448-1-1-1h-4c-.552 0-1 .448-1 1s.448 1 1 1h4c.552 0 1-.448 1-1zm3-5c0-.552-.448-1-1-1H7c-.552 0-1 .448-1 1s.448 1 1 1h10c.552 0 1-.448 1-1zM4 8h16c.552 0 1-.448 1-1s-.448-1-1-1H4c-.552 0-1 .448-1 1s.448 1 1 1z" fill="currentColor" />
  </svg>
)
const ClockIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12,0.375 C5.578125,0.375 0.375,5.578125 0.375,12 C0.375,18.421875 5.578125,23.625 12,23.625 C18.421875,23.625 23.625,18.421875 23.625,12 C23.625,5.578125 18.421875,0.375 12,0.375 Z M12,21.375 C6.8203125,21.375 2.625,17.1796875 2.625,12 C2.625,6.8203125 6.8203125,2.625 12,2.625 C17.1796875,2.625 21.375,6.8203125 21.375,12 C21.375,17.1796875 17.1796875,21.375 12,21.375 Z M14.896875,16.48125 L10.9171875,13.5890625 C10.771875,13.48125 10.6875,13.3125 10.6875,13.134375 L10.6875,5.4375 C10.6875,5.128125 10.940625,4.875 11.25,4.875 L12.75,4.875 C13.059375,4.875 13.3125,5.128125 13.3125,5.4375 L13.3125,12.0796875 L16.44375,14.3578125 C16.696875,14.540625 16.7484375,14.8921875 16.565625,15.1453125 L15.684375,16.359375 C15.5015625,16.6078125 15.15,16.6640625 14.896875,16.48125 Z" /></svg>
)
const TickIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z" /></svg>
)
const CloseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="18 7.2 16.8 6 12 10.8 7.2 6 6 7.2 10.8 12 6 16.8 7.2 18 12 13.2 16.8 18 18 16.8 13.2 12" /></svg>
)

const emptyFilter = () => ({ selected: new Set(), sortDir: null })
const FILTER_KEYS = ['customer', 'careType', 'cadence', 'status', 'funder', 'chargeSheet', 'payRateSheet']
const emptyFilters = () => Object.fromEntries(FILTER_KEYS.map(k => [k, emptyFilter()]))
const valueOf = (v, key) => (v[key] == null ? NOT_SET : v[key])

const SKIP_VERIFIED = 'Has a verified timesheet'
const SKIP_SENT = 'Timesheet is verified and locked: its invoice or pay advice has been sent'
const KEEP = '__keep'
const keepItem = { id: KEEP, name: 'Leave unchanged' }
const asItems = list => [keepItem, ...list.map(o => ({ id: o, name: o }))]
const VIEWERS = ['Finance user', 'Coordinator']

function BulkEditDialog({ visits, allVisits, canFinance, onClose, onConfirm, container }) {
  const [vals, setVals] = useState({ funder: null, chargeSheet: null, payRateSheet: null, careType: null })
  const set = (k, v) => setVals(prev => {
    return { ...prev, [k]: v === KEEP ? null : v }
  })

  // Funders grouped by type, active ones (linked to a visit) first
  const funderItems = useMemo(() => {
    const inUse = new Set(allVisits.map(v => v.funder).filter(Boolean))
    return FUNDER_TYPES.flatMap(type => FUNDER_LIST
      .filter(f => f.type === type)
      .sort((a, b) => (inUse.has(b.name) - inUse.has(a.name)) || a.name.localeCompare(b.name))
      .map(f => ({ id: f.name, name: f.name, group: type, tag: inUse.has(f.name) ? { label: 'Active', tone: 'active' } : { label: 'Inactive', tone: 'inactive' } })))
  }, [allVisits])

  // Work out, per visit, whether it changes and why not (AC 3)
  const plan = useMemo(() => visits.map(v => {
    if (v.verified && v.sent) return { v, skip: SKIP_SENT }
    if (v.verified) return { v, skip: SKIP_VERIFIED }
    return { v, skip: null }
  }), [visits])
  // Customers whose verified timesheets could still be unverified (invoice and pay advice not sent)
  const verifiedCustomers = useMemo(() => {
    const m = new Map()
    plan.filter(p => p.skip === SKIP_VERIFIED).forEach(p => m.set(p.v.customer, (m.get(p.v.customer) || 0) + 1))
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [plan])
  const changing = plan.filter(p => !p.skip).length
  const skipped = plan.length - changing
  const anyField = Object.values(vals).some(Boolean)

  const field = (k, label, list, items) => (
    <div className="vs-dialog-field" key={k}>
      <label>{label}</label>
      <SearchSelect items={items || asItems(list)} value={vals[k]} onChange={v => set(k, v)} placeholder="Leave unchanged" variant="select" portalContainer={container} />
    </div>
  )

  const n = visits.length
  return (
    <ModalPanel
      open
      onClose={onClose}
      title={`Bulk edit ${n} ${n === 1 ? 'visit' : 'visits'}`}
      width={560}
      footer={(
        <>
          <button className="round-btn tertiary-btn" onClick={onClose}>Cancel</button>
          <button className="round-btn primary-btn" disabled={!anyField || changing === 0} onClick={() => onConfirm(vals, plan)}>
            {changing > 0 ? `Update ${changing} ${changing === 1 ? 'visit' : 'visits'}` : 'Update'}
          </button>
        </>
      )}
    >
      <div className="vs-dialog">
        {canFinance && field('funder', 'Funder', FUNDERS, [keepItem, ...funderItems])}
        {canFinance && field('chargeSheet', 'Charge rate sheet', CHARGE_SHEETS)}
        {canFinance && field('payRateSheet', 'Pay rate sheet (optional)', PAY_SHEETS)}
        {field('careType', 'Care type', CARE_TYPES)}
        {!canFinance && <p className="vs-hint vs-hint--block">Funder and rate sheets need finance permission, so they aren't offered here.</p>}
        {skipped > 0 && (
          <div className="warning-banner orange vs-skip-banner">
            <div>
              <h4>Visits with a verified timesheet won't be changed</h4>
              <p>A visit with a verified timesheet is left as it is. To change one, unverify its timesheet first. Once its invoice or pay advice has been sent (or marked as sent) the timesheet is locked, so unsend it first, then unverify.</p>
              {verifiedCustomers.length > 0 && (
                <>
                  <p className="vs-skip-lead">Customers in your selection with verified visits:</p>
                  <ul>
                    {verifiedCustomers.map(([name, c]) => <li key={name}>{name}: {c} {c === 1 ? 'visit' : 'visits'}</li>)}
                  </ul>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </ModalPanel>
  )
}

const FIELD_LABEL = { funder: 'Funder', chargeSheet: 'Charge rate sheet', payRateSheet: 'Pay rate sheet', careType: 'Care type' }
const stamp = () => new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export default function App() {
  const pageRef = useRef(null)
  const [visits, setVisits] = useState(INITIAL_VISITS)
  const [filters, setFilters] = useState(emptyFilters)
  const [openDD, setOpenDD] = useState(null)
  const anchorRefs = useRef({})
  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(50)
  const [selected, setSelected] = useState(new Set())
  const [dialogOpen, setDialogOpen] = useState(false)
  const [result, setResult] = useState(null) // { changed, skipped: [{v, skip}] }, shown as a toast
  const [skippedOpen, setSkippedOpen] = useState(false)
  const toastTimer = useRef(null)
  const [audit, setAudit] = useState([])
  const [historyOpen, setHistoryOpen] = useState(false)
  const [viewer, setViewer] = useState(VIEWERS[0])
  const canFinance = viewer === 'Finance user'

  const openDropdown = useCallback(id => setOpenDD(prev => prev === id ? null : id), [])
  const closeDropdown = useCallback(() => setOpenDD(null), [])
  const setFilter = (key, sel, sortDir) => { setFilters(f => ({ ...f, [key]: { selected: sel, sortDir: sortDir ?? f[key].sortDir } })); setPage(1) }
  const clearFilter = key => { setFilters(f => ({ ...f, [key]: emptyFilter() })); setPage(1) }
  const anyFilter = Object.values(filters).some(f => f.selected.size)

  const rows = useMemo(() => {
    const has = (key, v) => !filters[key].selected.size || filters[key].selected.has(valueOf(v, key))
    let r = visits.filter(v => !isComplete(v) && FILTER_KEYS.every(k => has(k, v)))
    if (filters.customer.sortDir === 'desc') r = [...r].reverse()
    return r
  }, [visits, filters])

  const totalRows = rows.length
  const totalPages = Math.max(1, Math.ceil(totalRows / rowsPerPage))
  const safePage = Math.min(page, totalPages)
  const start = (safePage - 1) * rowsPerPage
  const pageRows = rows.slice(start, start + rowsPerPage)
  const showStart = totalRows ? start + 1 : 0
  const showEnd = Math.min(start + rowsPerPage, totalRows)

  const pageAllSelected = pageRows.length > 0 && pageRows.every(v => selected.has(v.id))
  const selectedVisits = visits.filter(v => selected.has(v.id))

  const toggleRow = id => setSelected(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  const togglePage = () => setSelected(s => {
    const n = new Set(s)
    pageAllSelected ? pageRows.forEach(v => n.delete(v.id)) : pageRows.forEach(v => n.add(v.id))
    return n
  })
  const selectAllMatching = () => setSelected(new Set(rows.map(v => v.id)))

  // Apply the bulk edit to the visits that can change; record who/when/field/old/new for each (AC 5)
  const applyBulk = (vals, plan) => {
    const when = stamp()
    const changes = Object.entries(vals).filter(([, val]) => val)
    const ok = new Map(plan.filter(p => !p.skip).map(p => [p.v.id, p.v]))
    const entries = []
    setVisits(prev => prev.map(v => {
      if (!ok.has(v.id)) return v
      const next = { ...v }
      changes.forEach(([k, val]) => {
        if (next[k] !== val) {
          entries.push({ id: `${v.id}-${k}-${entries.length}-${Date.now()}`, when, who: viewer === 'Finance user' ? 'Finance user' : 'Coordinator', customer: v.customer, visit: v.visitName, field: FIELD_LABEL[k], from: next[k], to: val })
          next[k] = val
        }
      })
      return next
    }))
    setAudit(a => [...entries, ...a])
    setResult({ changed: ok.size, skipped: plan.filter(p => p.skip) })
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setResult(null), plan.some(p => p.skip) ? 10000 : 5000)
    setDialogOpen(false)
    setSelected(new Set())
  }

  const withNotSet = (list, key) => (visits.some(v => v[key] == null) ? [NOT_SET, ...list] : list)
  const FILTER_ITEMS = {
    customer: [...new Set(visits.map(v => v.customer))],
    careType: withNotSet(CARE_TYPES, 'careType'),
    cadence: CADENCES,
    status: STATUSES,
    funder: withNotSet(FUNDERS, 'funder'),
    chargeSheet: withNotSet(CHARGE_SHEETS, 'chargeSheet'),
    payRateSheet: withNotSet(PAY_SHEETS, 'payRateSheet'),
  }

  const th = (key, label) => (
    <th>
      <span>{label}</span>
      <button ref={el => anchorRefs.current[key] = el} data-devmode-passthrough="true"
        className={`col-icon-btn ${filters[key].selected.size ? 'col-icon-btn--active' : ''}`} onClick={() => openDropdown(key)}>
        <FilterIcon active={filters[key].selected.size > 0} />
      </button>
      <FilterDropdown items={FILTER_ITEMS[key]} selected={filters[key].selected} hasSort={key === 'customer'}
        onApply={(sel, sortDir) => setFilter(key, sel, sortDir)} onClear={() => clearFilter(key)}
        isOpen={openDD === key} onClose={closeDropdown} anchorEl={anchorRefs.current[key]} />
    </th>
  )
  const cell = v => (v == null ? <span className="vs-unset">-</span> : v)
  const noSelection = selected.size === 0

  return (
    <>
      <DevToolbar>
        <DevEdit containerRef={pageRef} prototypeId={window.location.pathname} />
        <DevMode containerRef={pageRef} />
        <DevComments containerRef={pageRef} prototypeId={window.location.pathname} />
        <WireframeToggle />
        <AuditCapture containerRef={pageRef} />
      </DevToolbar>
      <div className="page" ref={pageRef}>
        <a href="../../" className="back-link"><BackIcon /> Prototypes</a>
        <SideNav activeItem="finance" />
        <div className="page-body">
          <TopNav />
          <FinanceNav active="visits-summary" />
          <div className="vs-page">
            <div className="vs-body">
              <div className="vs-header">
                <h1>Visits Summary</h1>
                <div className="vs-header-controls">
                  <button className="round-btn tertiary-btn btn-icon-left" onClick={() => setHistoryOpen(true)}>
                    <ClockIcon /> Change history{audit.length ? ` (${audit.length})` : ''}
                  </button>
                  <ActionsMenu
                    items={[
                      { label: 'All', onClick: selectAllMatching },
                      { label: 'None', onClick: () => setSelected(new Set()) },
                    ]}
                    trigger={({ toggle }) => (
                      <button className="round-btn secondary-btn btn-icon-right" onClick={toggle}>Select <ChevronDown /></button>
                    )}
                  />
                  <button className="round-btn secondary-btn" disabled={noSelection} onClick={() => setDialogOpen(true)}
                    title={noSelection ? 'Select visits to edit them together' : undefined}>
                    Bulk edit
                  </button>
                </div>
              </div>

              <div className="vs-sub-row">
                {anyFilter && (
                  <button className="clear-btn" onClick={() => { setFilters(emptyFilters()); setPage(1) }}><CloseIcon /> Clear</button>
                )}
                <div className="ts-header-sub-right vs-sub-right">
                  <div className="ts-sub-item">
                    <span className="ts-sub-label">Selected:</span>
                    <span className="ts-sub-value">{selected.size} – {totalRows}</span>
                  </div>
                  <div className="ts-sub-item">
                    <span className="ts-sub-label">Showing:</span>
                    <span className="ts-sub-value">{showStart} – {showEnd} of {totalRows}</span>
                  </div>
                  <button className="ts-nav-arrow pag-inline" disabled={safePage <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft /></button>
                  <button className="ts-nav-arrow pag-inline" disabled={safePage >= totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight /></button>
                </div>
              </div>

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      {th('customer', 'Customer')}
                      <th>Visit name</th>
                      {th('careType', 'Care type')}
                      <th>Fr</th>
                      <th>Dur</th>
                      {th('cadence', 'Cad')}
                      <th>Strt</th>
                      <th>End</th>
                      {th('status', 'Status')}
                      {th('funder', 'Funder')}
                      {th('chargeSheet', 'Chrg sheet')}
                      {th('payRateSheet', 'Pay sheet')}
                      <th className="check-col">
                        <label className="checkbox-wrap" title="Select all on this page">
                          <input type="checkbox" checked={pageAllSelected} onChange={togglePage} aria-label="Select all on this page" />
                          <span className="checkbox-box" />
                        </label>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.map(v => (
                      <tr key={v.id} className={selected.has(v.id) ? 'vs-row-selected' : ''}>
                        <td>{v.customer}</td>
                        <td>
                          {v.visitName}
                          {v.verified && <span className="vs-note">{v.sent ? 'Verified timesheet, locked' : 'Verified timesheet'}</span>}
                        </td>
                        <td>{cell(v.careType)}</td>
                        <td>{v.from}</td>
                        <td>{v.dur}</td>
                        <td>{v.cadence}</td>
                        <td>{v.start}</td>
                        <td>{v.end}</td>
                        <td><span className={`status-pill ${v.status === 'Active' ? 'vs-status-active' : 'vs-status-inactive'}`}>{v.status}</span></td>
                        <td>{cell(v.funder)}</td>
                        <td>{cell(v.chargeSheet)}</td>
                        <td>{cell(v.payRateSheet)}</td>
                        <td className="check-col">
                          <label className="checkbox-wrap">
                            <input type="checkbox" checked={selected.has(v.id)} onChange={() => toggleRow(v.id)} aria-label={`Select ${v.visitName} for ${v.customer}`} />
                            <span className="checkbox-box" />
                          </label>
                        </td>
                      </tr>
                    ))}
                    {totalRows === 0 && (
                      <tr><td colSpan={13} className="table-empty">
                        {!anyFilter ? 'Every visit has a care type, funder and charge rate sheet' : 'No visits match the current filters'}
                      </td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              <Pagination page={safePage} totalPages={totalPages} rowsPerPage={rowsPerPage}
                showStart={showStart} showEnd={showEnd} totalRows={totalRows}
                onPageChange={setPage} onRowsPerPageChange={n => { setRowsPerPage(n); setPage(1) }} />
            </div>
          </div>
        </div>

        {dialogOpen && (
          <BulkEditDialog visits={selectedVisits} allVisits={visits} canFinance={canFinance} onClose={() => setDialogOpen(false)} onConfirm={applyBulk} container={pageRef.current} />
        )}

        <ModalPanel open={skippedOpen} onClose={() => setSkippedOpen(false)} title="Visits that weren't changed" width={640}
          footer={<button className="round-btn primary-btn" onClick={() => setSkippedOpen(false)}>Done</button>}>
          <div className="vs-dialog">
            <div className="table-wrap vs-skip-table">
              <table className="data-table">
                <thead><tr><th>Customer</th><th>Visit name</th><th>Why it wasn't changed</th></tr></thead>
                <tbody>
                  {(result?.skipped || []).map(({ v, skip }) => (
                    <tr key={v.id}><td>{v.customer}</td><td>{v.visitName}</td><td>{skip}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </ModalPanel>

        {result && (
          <div className="toast-banner vs-toast" role="status">
            <div className="toast-banner-content">
              <TickIcon />
              <span>
                {result.changed} {result.changed === 1 ? 'visit' : 'visits'} updated{result.skipped.length > 0 ? `, ${result.skipped.length} not changed` : ''}
              </span>
              {result.skipped.length > 0 && <button className="vs-link-btn" onClick={() => setSkippedOpen(true)}>View</button>}
            </div>
            <button className="toast-banner-close" onClick={() => setResult(null)} aria-label="Dismiss"><CloseIcon /></button>
          </div>
        )}

        <ModalPanel open={historyOpen} onClose={() => setHistoryOpen(false)} title="Change history" width={800}
          footer={<button className="round-btn tertiary-btn" onClick={() => setHistoryOpen(false)}>Close</button>}>
          <div className="vs-dialog">
            {audit.length === 0 ? <p style={{ margin: 0 }}>No changes yet. Each bulk edit is recorded here: who, when, which field, and the old and new value.</p> : (
              <div className="table-wrap vs-skip-table">
                <table className="data-table">
                  <thead><tr><th>When</th><th>Who</th><th>Customer</th><th>Visit</th><th>Field</th><th>Old</th><th>New</th></tr></thead>
                  <tbody>
                    {audit.map(e => (
                      <tr key={e.id}><td className="nowrap">{e.when}</td><td>{e.who}</td><td>{e.customer}</td><td>{e.visit}</td><td>{e.field}</td><td>{e.from ?? '-'}</td><td>{e.to}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </ModalPanel>

        <div className="vs-proto" data-devmode-passthrough="true">
          <span className="vs-proto-tag">Prototype</span>
          <label className="vs-proto-label" htmlFor="vs-viewing-as">Viewing as</label>
          <select id="vs-viewing-as" className="vs-proto-select" value={viewer} onChange={e => setViewer(e.target.value)}>
            {VIEWERS.map(v => <option key={v}>{v}</option>)}
          </select>
        </div>
      </div>
    </>
  )
}
