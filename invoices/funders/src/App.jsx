import { useState, useMemo, useRef, useCallback } from 'react'
import SideNav from '../../../Components/SideNav'
import TopNav from '../../../Components/TopNav'
import FinanceNav from '../../../Components/FinanceNav'
import FilterDropdown from '../../../Components/FilterDropdown'
import ActionsMenu from '../../../Components/ActionsMenu'
import Pagination from '../../../Components/Pagination'
import SlidePanel from '../../../Components/SlidePanel'
import FunderContacts from '../../../Components/FunderContacts'
import DevToolbar from '../../../Components/DevToolbar'
import DevMode from '../../../Components/DevMode'
import DevComments from '../../../Components/DevComments'
import DevEdit from '../../../Components/DevEdit'
import WireframeToggle from '../../../Components/WireframeToggle'
import AuditCapture from '../../../Components/AuditCapture'
import {
  INITIAL_FUNDERS, FUNDER_TYPES, CHARGE_METHODS, INVOICE_CYCLES, STATUSES, deliveryLabel,
} from './data'

// Funders list in Finance (the page, not a customer's Funders tab). The
// slide-out's Contacts tab is the same multiple-invoice-contacts UI as
// customer-profile/funders (Components/FunderContacts.jsx, AIOP-25988).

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
const CloseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="18 7.2 16.8 6 12 10.8 7.2 6 6 7.2 10.8 12 6 16.8 7.2 18 12 13.2 16.8 18 18 16.8 13.2 12" /></svg>
)

const emptyFilter = () => ({ selected: new Set(), sortDir: null })

function FunderPanel({ funder, onClose, onSave, onDelete }) {
  const [tab, setTab] = useState('Contacts')
  const [contacts, setContacts] = useState(funder.contacts)
  const [deliveryEmail, setDeliveryEmail] = useState(funder.deliveryEmail)
  const [deliveryPost, setDeliveryPost] = useState(funder.deliveryPost)
  const dirty = JSON.stringify(contacts) !== JSON.stringify(funder.contacts)
    || deliveryEmail !== funder.deliveryEmail || deliveryPost !== funder.deliveryPost

  const rows = [
    ['Funder type', funder.type], ['Charge method', funder.chargeMethod], ['Payment method', funder.paymentMethod],
    ['Invoice cycle', funder.invoiceCycle || '-'], ['Invoice format', funder.invoiceFormat || '-'],
  ]

  return (
    <SlidePanel
      open
      onClose={onClose}
      title={<span className="fl-panel-title">{funder.name}<span className={`status-pill ${funder.status === 'Active' ? 'fl-status-active' : 'fl-status-inactive'}`}>{funder.status}</span></span>}
      headerExtra={
        <div className="fl-tabs" role="tablist">
          {['Details', 'Contacts', 'Customers'].map(t => (
            <button key={t} role="tab" aria-selected={tab === t} className={`fl-tab${tab === t ? ' active' : ''}`} onClick={() => setTab(t)}>{t}</button>
          ))}
        </div>
      }
      footer={
        <>
          <button className="round-btn tertiary-btn" onClick={onClose}>Cancel</button>
          <button className="round-btn tertiary-btn" onClick={() => { if (window.confirm(`Delete ${funder.name}?`)) onDelete() }}>Delete</button>
          <button className="round-btn primary-btn" disabled={!dirty} style={{ marginLeft: 'auto' }}
            onClick={() => onSave({ contacts, deliveryEmail, deliveryPost })}>Save changes</button>
        </>
      }
    >
      {tab === 'Details' && (
        <>
          <div className="fl-section">
            <h3 className="fd-modal-section-heading">Funder details</h3>
            {rows.map(([l, v]) => (
              <div className="fl-detail-row" key={l}><span className="fl-detail-label">{l}</span><span>{v}</span></div>
            ))}
          </div>
          <div className="fl-section">
            <h3 className="fd-modal-section-heading">Invoice delivery</h3>
            <div className="fl-delivery-row">
              <label className="checkbox-wrap">
                <input type="checkbox" checked={deliveryEmail} onChange={e => setDeliveryEmail(e.target.checked)} />
                <span className="checkbox-box" />Email
              </label>
              <label className="checkbox-wrap">
                <input type="checkbox" checked={deliveryPost} onChange={e => setDeliveryPost(e.target.checked)} />
                <span className="checkbox-box" />Post
              </label>
            </div>
          </div>
        </>
      )}
      {tab === 'Contacts' && (
        <FunderContacts contacts={contacts} emailDelivery={deliveryEmail} onChange={setContacts} />
      )}
      {tab === 'Customers' && (
        <div className="fl-section">
          <h3 className="fd-modal-section-heading">{funder.customers.length} {funder.customers.length === 1 ? 'customer' : 'customers'}</h3>
          <ul className="fl-customer-list">{funder.customers.map(c => <li key={c}>{c}</li>)}</ul>
        </div>
      )}
    </SlidePanel>
  )
}

export default function App() {
  const pageRef = useRef(null)
  const [funders, setFunders] = useState(INITIAL_FUNDERS)
  const [openId, setOpenId] = useState(() => {
    const p = new URLSearchParams(window.location.search).get('funder')
    return p ? Number(p) : null
  })
  const [openDD, setOpenDD] = useState(null)
  const anchorRefs = useRef({})
  const [filters, setFilters] = useState({ funder: emptyFilter(), charge: emptyFilter(), cycle: emptyFilter(), status: emptyFilter() })
  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(50)

  const openDropdown = useCallback(id => setOpenDD(prev => prev === id ? null : id), [])
  const closeDropdown = useCallback(() => setOpenDD(null), [])
  const setFilter = (key, sel, sortDir) => { setFilters(f => ({ ...f, [key]: { selected: sel, sortDir: sortDir ?? f[key].sortDir } })); setPage(1) }
  const clearFilter = key => { setFilters(f => ({ ...f, [key]: emptyFilter() })); setPage(1) }
  const anyFilter = Object.values(filters).some(f => f.selected.size)

  const rows = useMemo(() => {
    const has = (f, v) => !f.selected.size || f.selected.has(v)
    let r = funders.filter(x => has(filters.funder, x.name) && has(filters.charge, x.chargeMethod) && has(filters.cycle, x.invoiceCycle) && has(filters.status, x.status))
    r = [...r].sort((a, b) => a.name.localeCompare(b.name))
    if (filters.funder.sortDir === 'desc') r.reverse()
    return r
  }, [funders, filters])

  const totalRows = rows.length
  const totalPages = Math.max(1, Math.ceil(totalRows / rowsPerPage))
  const safePage = Math.min(page, totalPages)
  const start = (safePage - 1) * rowsPerPage
  const pageRows = rows.slice(start, start + rowsPerPage)
  const showStart = totalRows ? start + 1 : 0
  const showEnd = Math.min(start + rowsPerPage, totalRows)
  const openFunder = funders.find(f => f.id === openId)

  const th = (key, label, items, wide) => (
    <th>
      <span>{label}</span>
      <button ref={el => anchorRefs.current[key] = el} data-devmode-passthrough="true"
        className={`col-icon-btn ${filters[key].selected.size ? 'col-icon-btn--active' : ''}`} onClick={() => openDropdown(key)}>
        <FilterIcon active={filters[key].selected.size > 0} />
      </button>
      <FilterDropdown items={items} selected={filters[key].selected} hasSort={key === 'funder'}
        onApply={(sel, sortDir) => setFilter(key, sel, sortDir)} onClear={() => clearFilter(key)}
        isOpen={openDD === key} onClose={closeDropdown} anchorEl={anchorRefs.current[key]} />
    </th>
  )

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
          <FinanceNav active="funders" />
          <div className="fl-page">
            <div className="fl-body">
              <div className="fl-header">
                <h1>Funders</h1>
                <div className="fl-header-controls">
                  <button className="round-btn primary-btn">Add funder</button>
                  <ActionsMenu items={[{ label: 'Select all on page', onClick: () => {} }]}
                    trigger={({ toggle }) => <button className="round-btn secondary-btn btn-icon-right" onClick={toggle}>Select <ChevronDown /></button>} />
                </div>
              </div>

              <div className="fl-sub-row">
                {anyFilter && <button className="clear-btn" onClick={() => setFilters({ funder: emptyFilter(), charge: emptyFilter(), cycle: emptyFilter(), status: emptyFilter() })}><CloseIcon /> Clear</button>}
                <div className="ts-header-sub-right fl-sub-right">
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
                      {th('funder', 'Funder', funders.map(f => f.name))}
                      {th('charge', 'Chrg method', CHARGE_METHODS)}
                      <th>Pay method</th>
                      {th('cycle', 'Inv cycle', INVOICE_CYCLES)}
                      <th>Inv delivery method</th>
                      <th>Inv format</th>
                      {th('status', 'Status', STATUSES)}
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.map(f => (
                      <tr key={f.id} className="fl-row" tabIndex={0} onClick={() => setOpenId(f.id)}
                        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpenId(f.id) } }}>
                        <td>{f.name}</td>
                        <td>{f.chargeMethod}</td>
                        <td>{f.paymentMethod}</td>
                        <td>{f.invoiceCycle || '-'}</td>
                        <td>{deliveryLabel(f)}</td>
                        <td>{f.invoiceFormat || '-'}</td>
                        <td><span className={`status-pill ${f.status === 'Active' ? 'fl-status-active' : 'fl-status-inactive'}`}>{f.status}</span></td>
                      </tr>
                    ))}
                    {totalRows === 0 && <tr><td colSpan={7} className="table-empty">No funders match the current filters</td></tr>}
                  </tbody>
                </table>
              </div>

              <Pagination page={safePage} totalPages={totalPages} rowsPerPage={rowsPerPage}
                showStart={showStart} showEnd={showEnd} totalRows={totalRows}
                onPageChange={setPage} onRowsPerPageChange={n => { setRowsPerPage(n); setPage(1) }} />
            </div>
          </div>
        </div>
        {openFunder && (
          <FunderPanel
            key={openFunder.id}
            funder={openFunder}
            onClose={() => setOpenId(null)}
            onSave={patch => { setFunders(prev => prev.map(f => f.id === openFunder.id ? { ...f, ...patch } : f)); setOpenId(null) }}
            onDelete={() => { setFunders(prev => prev.filter(f => f.id !== openFunder.id)); setOpenId(null) }}
          />
        )}
      </div>
    </>
  )
}
