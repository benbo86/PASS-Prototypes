import { useEffect, useMemo, useRef, useState } from 'react'
import StatusBar from '../../../Components/StatusBar'
import AppHeader from '../../../Components/AppHeader'
import AccountScreen from '../../../Components/AccountScreen'
import BottomSheet from '../../../Components/BottomSheet'
import AlertDialog from '../../../Components/AlertDialog'
import SegmentedToggle from '../../../Components/SegmentedToggle'
import ScreenSlider from '../../../Components/ScreenSlider'
import IOSCalendarPopover from '../../../Components/IOSCalendarPopover'
import { CustomerHeader } from '../../../Components/CustomerMenu'
import { CUSTOMERS } from '../../../Components/customersData'
import DevToolbar from '../../../Components/DevToolbar'
import DevMode from '../../../Components/DevMode'
import DevComments from '../../../Components/DevComments'
import DevEdit from '../../../Components/DevEdit'
import WireframeToggle from '../../../Components/WireframeToggle'
import AuditCapture from '../../../Components/AuditCapture'
import SplitViewToggle from '../../../Components/SplitViewToggle'
import { DEMO_EMPLOYEE, useExpenses, updateExpenses, addExpense as addSharedExpense, withdrawExpense, hideFromCarer, resetExpenses } from '../../../Components/expensesStore'
import VisitScreen, { CustomerCard } from '../../tag-in-out/src/VisitScreen'
import { TaskStateIcon, TaskTypeBadge, NoteIcon } from '../../tag-in-out/src/icons'
import { TASKS } from '../../tag-in-out/src/data'
import {
  TODAY, EARLIEST_CLAIM_DATE, TYPES, VISITS, MILEAGE_RATE, toAppExpense,
  fmtShort, fmtNumeric, fmtDayHeading, canClaim, money, visitTimes, duration,
} from './data'

// ─── Icons ───────────────────────────────────────────────────────

const ChevronLeftIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z" />
  </svg>
)
const PlusIcon = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
  </svg>
)
// A stroked chevron whose line weight matches ExpandIcon (about 2px at 16px).
const ChevronRightTightIcon = () => (
  <svg width="16" height="16" viewBox="6 6 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9.5 7l5 5-5 5" />
  </svg>
)
const ChevronDownIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
    <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z" />
  </svg>
)
const CalendarIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17 12h-5v5h5v-5zM16 1v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2zm3 18H5V8h14v11z" />
  </svg>
)
const CameraIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 15.2a3.2 3.2 0 100-6.4 3.2 3.2 0 000 6.4zM9 2L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z" />
  </svg>
)
const CarIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.85 7h10.29l1.08 3.11H5.77L6.85 7zM19 17H5v-5h14v5z" />
    <circle cx="7.5" cy="14.5" r="1.5" />
    <circle cx="16.5" cy="14.5" r="1.5" />
  </svg>
)
const ReceiptIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.5 3.5L18 2l-1.5 1.5L15 2l-1.5 1.5L12 2l-1.5 1.5L9 2 7.5 3.5 6 2v14H3v3c0 1.66 1.34 3 3 3h12c1.66 0 3-1.34 3-3V2l-1.5 1.5zM19 19c0 .55-.45 1-1 1s-1-.45-1-1v-3H8V5h11v14zM9 7h6v2H9zM16 7h2v2h-2zM9 10h6v2H9zM16 10h2v2h-2z" />
  </svg>
)
const BinIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path d="M17.3321482,7.55624688 L17.3321482,18.222321 C17.3321482,19.1545359 16.6150014,19.9198978 15.7004386,19.9941034 L15.5544692,20 L8.44464196,20 C7.51158269,20 6.74617855,19.2812488 6.67197078,18.3680498 L6.66607411,18.222321 L6.66607411,7.55624688 L17.3321482,7.55624688 Z M15.332,9.556 L8.666,9.556 L8.666,18 L15.332,18 L15.332,9.556 Z M14.2212099,4 L15.1109383,4.88972835 L17.3321482,4.88972835 C17.7858666,4.88972835 18.1600628,5.22902311 18.2149467,5.66642439 L18.2218766,5.77767902 L18.2218766,6.66740737 L5.77812344,6.66740737 L5.77812344,5.77767902 C5.77812344,5.32560157 6.1174182,4.95153162 6.55481948,4.89665741 L6.66607411,4.88972835 L8.88906172,4.88972835 L9.77701239,4 L14.2212099,4 Z" fill="currentColor" fillRule="nonzero" />
  </svg>
)
const CloseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <polygon points="18 7.2 16.8 6 12 10.8 7.2 6 6 7.2 10.8 12 6 16.8 7.2 18 12 13.2 16.8 18 18 16.8 13.2 12" />
  </svg>
)
const GridIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
    <path d="M4 8h4V4H4v4zm6 12h4v-4h-4v4zm-6 0h4v-4H4v4zm0-6h4v-4H4v4zm6 0h4v-4h-4v4zm6-10v4h4V4h-4zm-6 4h4V4h-4v4zm6 6h4v-4h-4v4zm0 6h4v-4h-4v4z" />
  </svg>
)
const CloudOffIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.35 10.04A7.49 7.49 0 0012 4c-1.48 0-2.85.43-4.01 1.17l1.46 1.46a5.497 5.497 0 018.05 4.87v.5h1.5a2.5 2.5 0 011.08 4.75l1.45 1.45A4.496 4.496 0 0019.35 10.04zM3 5.27l2.75 2.74A5.99 5.99 0 006 20h11.73l2 2L21 20.73 4.27 4 3 5.27zM7.73 10l8 8H6c-2.21 0-4-1.79-4-4s1.79-4 4-4h1.73z" />
  </svg>
)

// A stand-in receipt photo: the prototype has no camera.
const RECEIPT_THUMB = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="130" height="128" viewBox="0 0 130 128"><rect width="130" height="128" fill="#f4f1ea"/><rect x="22" y="10" width="86" height="108" fill="#fff" stroke="#d8d2c4"/>' +
  '<rect x="34" y="22" width="40" height="6" fill="#999"/><rect x="34" y="38" width="62" height="4" fill="#ccc"/><rect x="34" y="48" width="62" height="4" fill="#ccc"/><rect x="34" y="58" width="50" height="4" fill="#ccc"/><rect x="34" y="68" width="62" height="4" fill="#ccc"/><rect x="34" y="88" width="30" height="7" fill="#777"/><rect x="76" y="88" width="20" height="7" fill="#777"/></svg>'
)

// ─── Lookups ─────────────────────────────────────────────────────

const customerById = id => CUSTOMERS.find(c => c.id === id)
const fullName = c => `${c.firstName} ${c.lastName}`
const typeLabel = key => TYPES.find(t => t.key === key)?.label || key
const visitById = id => VISITS.find(v => v.id === id)
const visitLine = v => `${v.visitType} with ${fullName(customerById(v.customerId))}`

const STATUS_CLASS = {
  'Awaiting approval': 'exp-pill--submitted',
  Approved: 'exp-pill--approved',
  Rejected: 'exp-pill--rejected',
  'Waiting to send': 'exp-pill--queued',
}

function StatusPill({ status }) {
  return (
    <span className={`exp-pill ${STATUS_CLASS[status]}`}>
      {status === 'Waiting to send' && <CloudOffIcon />}
      {status}
    </span>
  )
}

function bookingFor(v) {
  const c = customerById(v.customerId)
  return { name: fullName(c), address: c.address, dob: c.dob, legalFlags: c.legalFlags, highRisk: !!c.highRisk, visitType: v.visitType, time: `${v.start} - ${v.end} (${duration(v)})` }
}

// ─── Screens ─────────────────────────────────────────────────────

function OfflineNote({ offline }) {
  if (!offline) return null
  return (
    <div className="exp-offline-note">
      <CloudOffIcon />
      <span>You're offline. Expenses you add are kept on this phone and sent when you're back online.</span>
    </div>
  )
}

// One expense as a card. Used on the Expenses list, and on a visit's Expenses
// tab (where `showVisit` is off, since the visit is already on screen).
function ExpenseCard({ expense: e, onDelete, showVisit = true }) {
  const v = visitById(e.visitId)
  return (
    <div className="exp-card">
      <StatusPill status={e.status} />
      <div className="exp-card-amount">
        {e.type === 'mileage' ? <CarIcon /> : <ReceiptIcon />}
        {e.submittedAmount != null && <s className="exp-card-was" aria-label={`was ${money(e.submittedAmount)}`}>{money(e.submittedAmount)}</s>}
        <span>{money(e.amount)}</span>
      </div>
      {e.submittedAmount != null && e.amountNote && <div className="exp-card-changed">{e.amountNote}</div>}
      <div className="exp-card-desc">{e.description}</div>
      {showVisit && <div className="exp-card-meta">{visitLine(v)}</div>}
      {showVisit && <div className="exp-card-meta">{fmtShort(v.date)}, {visitTimes(v)}</div>}
      {e.status === 'Rejected' && <div className="exp-card-reason">{e.reason}</div>}
      <div className="exp-card-requested">
        {e.status === 'Waiting to send' ? 'Saved on this phone' : `Requested on ${fmtShort(e.requested)}`}
      </div>
      {e.status !== 'Approved' && (
        <button className="exp-card-delete" aria-label="Delete expense" onClick={() => onDelete(e.id)}><BinIcon /></button>
      )}
    </div>
  )
}

function ExpensesList({ expenses, offline, onBack, onNew, onDelete }) {
  const awaiting = expenses.filter(e => e.status === 'Awaiting approval' || e.status === 'Waiting to send').reduce((s, e) => s + e.amount, 0)
  const approved = expenses.filter(e => e.status === 'Approved').reduce((s, e) => s + e.amount, 0)
  return (
    <div className="screen">
      <StatusBar />
      <AppHeader title="Expenses" onBack={onBack} />
      <div className="exp-body">
        <OfflineNote offline={offline} />
        <div className="exp-stats">
          <div className="exp-stat"><div className="exp-stat-label">Awaiting approval</div><div className="exp-stat-value">{money(awaiting)}</div></div>
          <div className="exp-stat"><div className="exp-stat-label">Approved</div><div className="exp-stat-value">{money(approved)}</div></div>
        </div>
        <button className="fab-square primary-btn exp-new-btn" onClick={() => onNew()}>
          <PlusIcon /> New expense
        </button>
        <div className="exp-list">
          {expenses.length === 0 && <div className="exp-empty">No expenses yet.</div>}
          {expenses.map(e => {
            return <ExpenseCard key={e.id} expense={e} onDelete={onDelete} />
          })}
        </div>
      </div>
    </div>
  )
}

function SelectField({ label, value, placeholder, onOpen, disabled, icon }) {
  return (
    <div className="exp-field">
      <label className="exp-label">{label}</label>
      <button type="button" className={`exp-input exp-input--select${value ? '' : ' exp-input--empty'}`} onClick={onOpen} disabled={disabled}>
        <span>{value || placeholder}</span>
        <span className="exp-input-icon">{icon || <ChevronDownIcon />}</span>
      </button>
    </div>
  )
}

function ExpenseForm({ initialVisitId, offline, onBack, onSubmit }) {
  const [type, setType] = useState(null)
  const [value, setValue] = useState('')
  const [description, setDescription] = useState('')
  const [visitId, setVisitId] = useState(initialVisitId || null)
  // The date comes first and narrows the Visit list to that day. It starts
  // on today, or on the day of the visit the form was opened from.
  const [date, setDate] = useState(initialVisitId ? visitById(initialVisitId).date : TODAY)
  const [calOpen, setCalOpen] = useState(false)
  const dateWrapRef = useRef(null)
  const [receipt, setReceipt] = useState(false)
  const [sheet, setSheet] = useState(null) // 'type' | 'visit' | 'photo'

  // Opened from a visit: the visit and its day are already known, so the
  // Date and Visit fields are replaced by a plain line saying where it goes.
  const fromVisit = !!initialVisitId
  const isMileage = type === 'mileage'
  const num = parseFloat(value)
  const amount = Number.isFinite(num) ? (isMileage ? Math.round(num * MILEAGE_RATE * 100) / 100 : num) : 0
  const visit = visitId ? visitById(visitId) : null
  // The visits on the chosen date (the calendar only allows the last 14 days,
  // so every one of them can still take an expense).
  const choices = useMemo(() => VISITS.filter(v => v.date === date), [date])
  const pickDate = iso => {
    setDate(iso)
    setCalOpen(false)
    if (visit && visit.date !== iso) setVisitId(null)
  }
  const valid = type && num > 0 && description.trim() && visit

  const submit = () => {
    if (!valid) return
    onSubmit({
      type, miles: isMileage ? num : undefined, amount, description: description.trim(),
      visitId, receipt,
    })
  }

  return (
    <div className="screen">
      <StatusBar />
      <AppHeader title="New expense" onBack={onBack} />
      <div className="exp-body exp-body--form">
        <OfflineNote offline={offline} />
        <div className="exp-form-card">
          {fromVisit && (
            <div className="exp-field">
              <div className="exp-label">Visit</div>
              <div className="exp-context">
                <strong>{fullName(customerById(visit.customerId))}</strong>
                <span>{visit.visitType}, {visit.date === TODAY ? 'Today' : fmtShort(visit.date)}, {visitTimes(visit)}</span>
              </div>
            </div>
          )}
          <SelectField label="Type*" value={type && typeLabel(type)} placeholder="Select" onOpen={() => setSheet('type')} />
          <div className="exp-field">
            <label className="exp-label" htmlFor="exp-amount">{isMileage ? 'Miles*' : 'Amount (£)*'}</label>
            <input
              id="exp-amount"
              className="exp-input"
              type="text"
              inputMode="decimal"
              placeholder={isMileage ? '0' : '0.00'}
              value={value}
              onChange={e => setValue(e.target.value.replace(/[^0-9.]/g, ''))}
            />
          </div>
          <div className="exp-field">
            <label className="exp-label" htmlFor="exp-desc">Description*</label>
            <textarea id="exp-desc" className="exp-input exp-textarea" value={description} onChange={e => setDescription(e.target.value)} />
          </div>
          {!fromVisit && <div className="exp-field" ref={dateWrapRef}>
            <label className="exp-label">Date*</label>
            <button type="button" className="exp-input exp-input--select" onClick={() => setCalOpen(true)}>
              <span>{fmtNumeric(date)}</span>
              <span className="exp-input-icon"><CalendarIcon /></span>
            </button>
            {calOpen && (
              <IOSCalendarPopover
                value={date}
                today={TODAY}
                minDate={EARLIEST_CLAIM_DATE}
                maxDate={TODAY}
                anchorEl={dateWrapRef.current}
                onSelect={pickDate}
                onClose={() => setCalOpen(false)}
              />
            )}
          </div>}
          {!fromVisit && (
            <SelectField
              label="Visit*"
              value={visit && `${fullName(customerById(visit.customerId))}, ${visitTimes(visit)}`}
              placeholder={choices.length === 0 ? 'No visits on this date' : 'Select'}
              disabled={choices.length === 0}
              onOpen={() => setSheet('visit')}
            />
          )}
          <div className="exp-field">
            <label className="exp-label">Attachment</label>
            {receipt ? (
              <div className="exp-thumb">
                <img src={RECEIPT_THUMB} alt="Receipt" />
                <button className="exp-thumb-remove" aria-label="Remove photo" onClick={() => setReceipt(false)}><CloseIcon /></button>
              </div>
            ) : (
              <button className="exp-camera" aria-label="Add a photo of the receipt" onClick={() => setSheet('photo')}><CameraIcon /></button>
            )}
          </div>
        </div>
      </div>
      <div className="exp-form-footer">
        <div className="exp-total"><span>Total</span><span className="exp-total-value">{money(amount)}</span></div>
        <button className="fab-square exp-submit" disabled={!valid} onClick={submit}>Submit request</button>
      </div>

      <BottomSheet open={sheet === 'type'} onClose={() => setSheet(null)}>
        <div className="exp-sheet-title">Type</div>
        {TYPES.map(t => (
          <button key={t.key} className={`exp-option${type === t.key ? ' exp-option--active' : ''}`} onClick={() => { setType(t.key); setValue(''); setSheet(null) }}>{t.label}</button>
        ))}
      </BottomSheet>
      <BottomSheet open={sheet === 'visit'} onClose={() => setSheet(null)}>
        <div className="exp-sheet-title">Visits on {fmtNumeric(date)}</div>
        <div className="exp-sheet-scroll">
          {choices.map(v => (
            <button key={v.id} className={`exp-option exp-option--two${visitId === v.id ? ' exp-option--active' : ''}`} onClick={() => { setVisitId(v.id); setSheet(null) }}>
              <span>{fullName(customerById(v.customerId))}, {visitTimes(v)}</span>
              <small>{v.visitType}</small>
            </button>
          ))}
        </div>
      </BottomSheet>
      <BottomSheet open={sheet === 'photo'} onClose={() => setSheet(null)}>
        <button className="fab-square primary-btn exp-sheet-btn" onClick={() => { setReceipt(true); setSheet(null) }}>Take photo</button>
        <button className="fab-square secondary-btn exp-sheet-btn" onClick={() => { setReceipt(true); setSheet(null) }}>Choose from library</button>
        <button className="fab-square tertiary-btn exp-sheet-btn" onClick={() => setSheet(null)}>Cancel</button>
      </BottomSheet>
    </div>
  )
}

// The visit's tabs: Tasks (the default) and Expenses. The right-hand slot
// holds Expand all on Tasks and View all on Expenses.
function VisitTabs({ tab, onTab, visit, expenses, taskDone, taskTotal, onViewAll }) {
  const count = expenses.filter(e => e.visitId === visit.id).length
  return (
    <div className="exp-tabs" role="tablist">
      <button role="tab" aria-selected={tab === 'tasks'} className={`exp-tab${tab === 'tasks' ? ' exp-tab--active' : ''}`} onClick={() => onTab('tasks')}>Tasks ({taskDone}/{taskTotal})</button>
      <button role="tab" aria-selected={tab === 'expenses'} className={`exp-tab${tab === 'expenses' ? ' exp-tab--active' : ''}`} onClick={() => onTab('expenses')}>Expenses ({count})</button>
      <span className="exp-tabs-right">
        {tab === 'tasks' && <button type="button" className="exp-tasks-expand"><ExpandIcon /> Expand all</button>}
        {tab === 'expenses' && <button type="button" className="exp-tasks-expand" onClick={onViewAll}>View all <ChevronRightTightIcon /></button>}
      </span>
    </div>
  )
}

// The Expenses tab: this visit's expenses, with a way through to all of them.
function VisitExpensesPanel({ visit, expenses, onAdd, onDelete }) {
  const mine = expenses.filter(e => e.visitId === visit.id)
  const open = canClaim(visit)
  return (
    <div className="exp-visit-panel">
      {open && (
        <button className="fab-square primary-btn exp-new-btn" onClick={() => onAdd(visit.id)}>
          <PlusIcon /> New expense
        </button>
      )}
      {mine.length === 0 && <div className="exp-visit-empty">{open ? 'No expenses added for this visit.' : 'Expenses can only be added within 14 days of a visit.'}</div>}
      {mine.length > 0 && (
        <div className="exp-list">
          {mine.map(e => <ExpenseCard key={e.id} expense={e} showVisit={false} onDelete={onDelete} />)}
        </div>
      )}
    </div>
  )
}

const ExpandIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M21 11V3h-8l3.29 3.29-10 10L3 13v8h8l-3.29-3.29 10-10L21 11z" />
  </svg>
)

function VisitNote({ text }) {
  return (
    <div className="exp-visit-note">
      <NoteIcon size={24} />
      <span>{text}</span>
    </div>
  )
}

const VISIT_NOTE = 'Greeted on arrival and gained verbal consent. Helped with the evening routine and medication, then made sure everything was left tidy.'

function CompletedVisit({ visit, expenses, tab, onTab, onBack, onAddExpense, onViewAll, onDelete }) {
  return (
    <div className="screen">
      <StatusBar />
      <AppHeader title={visit.visitType} onBack={onBack} />
      <div className="visit-body">
        <CustomerCard booking={bookingFor(visit)} tagTimes={{ in: visit.start, out: visit.end }} />
        <VisitTabs tab={tab} onTab={onTab} visit={visit} expenses={expenses} taskDone={TASKS.length} taskTotal={TASKS.length} onViewAll={onViewAll} />
        {tab === 'tasks' ? (
          <>
            <VisitNote text={VISIT_NOTE} />
            <div className="visit-task-list">
              {TASKS.map(t => (
                <div className="visit-task-row visit-task-row--complete" key={t.key}>
                  <span className="visit-task-status"><TaskStateIcon status="complete" /></span>
                  <div className="visit-task-body">
                    <span className="visit-task-label">{t.label}</span>
                    <span className="visit-task-time">{t.time}</span>
                  </div>
                  <span className="visit-task-badge"><TaskTypeBadge type={t.type} /></span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <VisitExpensesPanel visit={visit} expenses={expenses} onAdd={onAddExpense} onDelete={onDelete} />
        )}
      </div>
    </div>
  )
}

// The live Customer visits screen: oldest at the top, most recent at the
// bottom. It opens on the visits in the sync window (today here); LOAD
// PREVIOUS (revealed by pulling down on the live app) adds the older ones.
// Layout from Figma Mobile App 3399:15441.
function CustomerVisits({ customer, onBack, onOpenVisit }) {
  const [loaded, setLoaded] = useState(false)
  const listRef = useRef(null)
  const mine = VISITS.filter(v => v.customerId === customer.id && (loaded || v.date === TODAY))
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
  const days = [...new Set(mine.map(v => v.date))]
  // After loading, stay at the bottom so today is still in view.
  useEffect(() => {
    if (loaded && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
  }, [loaded])
  return (
    <div className="screen">
      <CustomerHeader customer={customer} onBack={onBack} />
      <div className="exp-cv-bar"><span>Visits</span><span className="exp-cv-menu"><GridIcon /> Menu</span></div>
      <div className="exp-cv-list" ref={listRef}>
        {!loaded && (
          <div className="exp-cv-load"><button className="round-btn primary-btn" onClick={() => setLoaded(true)}>LOAD PREVIOUS</button></div>
        )}
        {days.map(d => (
          <div key={d}>
            <div className={`exp-cv-day${d === TODAY ? ' exp-cv-day--today' : ''}`}>{d === TODAY && <span className="exp-cv-arrow" />}{fmtDayHeading(d)}</div>
            {mine.filter(v => v.date === d).map(v => (
              <button className="exp-cv-visit" key={v.id} onClick={() => onOpenVisit(v.id)}>
                <TaskStateIcon status="complete" />
                <span className="exp-cv-visit-text">
                  <span className="exp-cv-visit-name">{v.visitType}</span>
                  <span className="exp-cv-visit-time">{v.start} - {v.end} ({duration(v)})</span>
                </span>
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="exp-cv-footer"><button className="fab-square secondary-btn"><PlusIcon size={24} /> Unscheduled visit</button></div>
    </div>
  )
}

// ─── App ─────────────────────────────────────────────────────────

const SCENES = {
  account: [{ v: 'account' }],
  visit: [{ v: 'visit', visitId: 'arthur-0721-pm' }],
  customer: [{ v: 'customer' }],
}
const SCENE_OPTIONS = [
  { value: 'account', label: 'Account' },
  { value: 'visit', label: 'During a visit' },
  { value: 'customer', label: 'Customer visits' },
]
const CONNECTION_OPTIONS = [
  { value: 'online', label: 'Online' },
  { value: 'offline', label: 'Offline' },
]

function confirmResetExpenses() {
  if (window.confirm('Reset all expenses (here and on the web) to the starting examples?')) resetExpenses()
}

export default function App() {
  const pageRef = useRef(null)
  const [scene, setScene] = useState('account')
  // ?screen=expenses opens the Expenses list, for the split view and for links from a notification.
  const [stack, setStack] = useState(() => (new URLSearchParams(window.location.search).get('screen') === 'expenses' ? [...SCENES.account, { v: 'expenses' }] : SCENES.account))
  // Shared with the coordinator's Expenses page (Components/expensesStore.js):
  // only this carer's, in the app's own words.
  const shared = useExpenses()
  const expenses = useMemo(() => shared.filter(e => e.employee === DEMO_EMPLOYEE && !e.hiddenFromCarer).map(toAppExpense), [shared])
  const [offline, setOffline] = useState(false)
  const [toast, setToast] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  // Which tab a visit opens on: Tasks, unless the carer switches to Expenses.
  const [visitTab, setVisitTab] = useState('tasks')
  const toastTimer = useRef(null)
  // The New expense form slides in over whatever opened it (Expenses, or a
  // visit) and slides back out. It's kept mounted while it slides away.
  const [formOpen, setFormOpen] = useState(false)
  const [shownForm, setShownForm] = useState(null)
  const formTimer = useRef(null)
  const openForm = visitId => {
    clearTimeout(formTimer.current)
    setShownForm({ visitId, key: Date.now() })
    setFormOpen(true)
  }
  const closeForm = () => {
    setFormOpen(false)
    clearTimeout(formTimer.current)
    formTimer.current = setTimeout(() => setShownForm(null), 400)
  }

  const top = stack[stack.length - 1]
  const push = entry => setStack(s => [...s, entry])
  const pop = () => setStack(s => (s.length > 1 ? s.slice(0, -1) : s))
  const chooseScene = key => { setScene(key); setStack(SCENES[key]); setToast(null); setFormOpen(false); setShownForm(null); setVisitTab('tasks') }

  const showToast = text => {
    setToast(text)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 4000)
  }
  useEffect(() => () => { clearTimeout(toastTimer.current); clearTimeout(formTimer.current) }, [])

  // Coming back online sends whatever was saved on the phone.
  const firstRun = useRef(true)
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return }
    if (offline) return
    const queued = shared.filter(e => e.status === 'Waiting to send').length
    if (!queued) return
    showToast(`${queued} expense${queued === 1 ? '' : 's'} sent`)
    updateExpenses(list => list.map(e => (e.status === 'Waiting to send' ? { ...e, status: 'Awaiting approval', submitted: `${TODAY}T${new Date().toTimeString().slice(0, 5)}` } : e)))
  }, [offline])

  const addExpense = data => {
    const v = visitById(data.visitId)
    const c = customerById(v.customerId)
    addSharedExpense({
      employee: DEMO_EMPLOYEE, customer: fullName(c), visit: v.visitType, date: v.date, start: v.start, end: v.end,
      type: data.type, amount: data.amount, miles: data.miles ?? null, note: data.description, noReceipt: !data.receipt, visitId: v.id,
      submitted: `${TODAY}T${new Date().toTimeString().slice(0, 5)}`, status: offline ? 'Waiting to send' : 'Awaiting approval',
    })
    showToast(offline ? 'Saved. It will be sent when you\'re back online' : 'Expense submitted')
    closeForm()
  }

  // Awaiting approval: withdrawn, so it leaves the office's list (History keeps a record).
  // Rejected: just cleared from her list, the office still has it.
  const deleteExpense = id => {
    const e = expenses.find(x => x.id === id)
    if (e?.status === 'Rejected') hideFromCarer(id)
    else withdrawExpense(id)
  }
  const reset = () => { resetExpenses(); setOffline(false); setToast(null); chooseScene(scene) }

  const customer = customerById('arthur-barrington')

  // The Expenses list slides over whichever screen opened it (Account, or a
  // visit) and stays mounted while it slides away.
  const viewExpenses = () => push({ v: 'expenses' })
  const baseDepth = top.v === 'expenses' ? stack.length - 1 : stack.length
  const base = stack[baseDepth - 1]
  let basePrimary = null
  if (base.v === 'account') {
    basePrimary = (
      <div className="screen">
        <AccountScreen onGoToExpenses={viewExpenses} />
      </div>
    )
  } else if (base.v === 'visit') {
    const visit = visitById(base.visitId)
    // From the customer's visit list every visit is a past visit, so no timer.
    basePrimary = visit.status === 'inProgress' && scene !== 'customer' ? (
      <VisitScreen
        inProgress
        booking={bookingFor(visit)}
        startElapsed={754}
        hideTasks={visitTab !== 'tasks'}
        onBack={baseDepth > 1 ? pop : undefined}
        onCancelVisit={() => {}}
      >
        <VisitTabs tab={visitTab} onTab={setVisitTab} visit={visit} expenses={expenses} taskDone={TASKS.filter(t => t.status === 'complete').length} taskTotal={TASKS.length} onViewAll={viewExpenses} />
        {visitTab !== 'tasks' && <VisitExpensesPanel visit={visit} expenses={expenses} onAdd={openForm} onDelete={setDeleteId} />}
      </VisitScreen>
    ) : (
      <CompletedVisit visit={visit} expenses={expenses} tab={visitTab} onTab={setVisitTab} onBack={pop} onAddExpense={openForm} onViewAll={viewExpenses} onDelete={setDeleteId} />
    )
  } else if (base.v === 'customer') {
    basePrimary = <CustomerVisits customer={customer} onBack={() => {}} onOpenVisit={id => { setVisitTab('tasks'); push({ v: 'visit', visitId: id }) }} />
  }
  const screen = (
    <ScreenSlider
      secondaryActive={top.v === 'expenses'}
      primary={basePrimary}
      secondary={<ExpensesList expenses={expenses} offline={offline} onBack={pop} onNew={() => openForm()} onDelete={setDeleteId} />}
    />
  )

  return (
    <>
      <DevToolbar floating>
        <DevEdit containerRef={pageRef} prototypeId={window.location.pathname} />
        <DevMode containerRef={pageRef} />
        <DevComments containerRef={pageRef} prototypeId={window.location.pathname} />
        <WireframeToggle />
        <AuditCapture containerRef={pageRef} />
        <SplitViewToggle
          floating
          otherUrl="../../timesheets/expenses-review/"
          selfLabel="Expenses (mobile app)"
          otherLabel="Expenses (web)"
          defaultSelfShare={0.35}
          controls={<>
            <span>Connection</span>
            <SegmentedToggle options={CONNECTION_OPTIONS} value={offline ? 'offline' : 'online'} onChange={v => setOffline(v === 'offline')} />
            <button type="button" className="split-view-toolbar-btn" onClick={confirmResetExpenses}>Reset demo data</button>
          </>}
        />
      </DevToolbar>
      <div className="phone-wrap">
        <a href="../../" className="back-link"><ChevronLeftIcon /> Prototypes</a>
        <div className="phone-frame" ref={pageRef}>
          <div className="screen-area">
            <ScreenSlider
              secondaryActive={formOpen}
              primary={screen}
              secondary={shownForm
                ? <ExpenseForm key={shownForm.key} initialVisitId={shownForm.visitId} offline={offline} onBack={closeForm} onSubmit={addExpense} />
                : <div className="screen" />}
            />
            {toast && <div className="exp-toast" role="status">{toast}</div>}
            {deleteId && (
              <AlertDialog
                title="Delete expense?"
                message={expenses.find(e => e.id === deleteId)?.status === 'Rejected'
                  ? 'It will be removed from your list. The office keeps a record of it.'
                  : 'This action cannot be undone'}
                actions={[
                  { label: 'Delete Expense', onClick: () => { deleteExpense(deleteId); setDeleteId(null) } },
                  { label: 'Cancel', onClick: () => setDeleteId(null) },
                ]}
                onDismiss={() => setDeleteId(null)}
              />
            )}
          </div>
        </div>
      </div>
      <div className="exp-proto">
        <div className="exp-proto-group"><span className="exp-proto-label">Start from</span><SegmentedToggle options={SCENE_OPTIONS} value={scene} onChange={chooseScene} /></div>
        <div className="exp-proto-group"><span className="exp-proto-label">Connection</span><SegmentedToggle options={CONNECTION_OPTIONS} value={offline ? 'offline' : 'online'} onChange={v => setOffline(v === 'offline')} /></div>
        <button className="exp-proto-reset" onClick={reset}>Reset demo data</button>
      </div>
    </>
  )
}
