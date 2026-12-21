import { useState, useEffect, useMemo, useRef, useCallback, createContext, useContext } from 'react'
import DatePicker, { CalendarContainer } from 'react-datepicker'
import { fmtDate as fmtRangeDate, DateRangeInput } from '../../../Components/DateRangePicker'
import SideNav from '../../../Components/SideNav'
import TopNav from '../../../Components/TopNav'
import ScheduleNav from '../../../Components/ScheduleNav'
import FilterDropdown from '../../../Components/FilterDropdown'
import ActionsMenu from '../../../Components/ActionsMenu'
import Pagination from '../../../Components/Pagination'
import ModalPanel from '../../../Components/ModalPanel'
import SlidePanel from '../../../Components/SlidePanel'
import DevToolbar from '../../../Components/DevToolbar'
import DevMode from '../../../Components/DevMode'
import DevComments from '../../../Components/DevComments'
import DevEdit from '../../../Components/DevEdit'
import WireframeToggle from '../../../Components/WireframeToggle'
import AuditCapture from '../../../Components/AuditCapture'
import ColLabel from '../../../Components/ColLabel'
import useSharedColumnWidths from '../../../Components/useSharedColumnWidths'
import Tooltip from '../../../Components/Tooltip'
import SplitViewToggle from '../../../Components/SplitViewToggle'
import { useExpenses, useExpenseAudit, updateExpenses, addAudit, notifyCarer, resetExpenses } from '../../../Components/expensesStore'
import { TYPES, TYPE_LABELS, STATUSES } from './data'

// Timesheets > Expenses (AIOP-26003). A queue of expenses carers submitted from the app.
// The coordinator reviews each one: approve (it joins the visit's timesheet as an expense,
// paid on the next pay advice and charged if its type is chargeable) or decline with a
// reason the carer sees in their Notifications centre. A visit whose timesheet is already
// verified can't be approved until it's unverified. Every decision is audited. A declined
// expense isn't resubmitted: the carer adds a new one. Prototype only: expenses aren't live.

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
const SortIcon = ({ dir }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" className={`col-icon sort-icon ${dir ? 'col-icon--active' : ''}`} strokeLinecap="square">
    <polyline points="7.5,9 12,5 16.5,9" stroke="currentColor" strokeWidth="2" fill="none" opacity={dir === 'desc' ? 0.35 : 1}/>
    <polyline points="7.5,19 12,15 16.5,19" stroke="currentColor" strokeWidth="2" fill="none"
      style={{ transform: 'scaleY(-1)', transformOrigin: '12px 17px' }} opacity={dir === 'asc' ? 0.35 : 1}/>
  </svg>
)
const FilterIcon = ({ active }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" className={`col-icon ${active ? 'col-icon--active' : ''}`}>
    <path d="M15 17c0-.552-.448-1-1-1h-4c-.552 0-1 .448-1 1s.448 1 1 1h4c.552 0 1-.448 1-1zm3-5c0-.552-.448-1-1-1H7c-.552 0-1 .448-1 1s.448 1 1 1h10c.552 0 1-.448 1-1zM4 8h16c.552 0 1-.448 1-1s-.448-1-1-1H4c-.552 0-1 .448-1 1s.448 1 1 1z" fill="currentColor" />
  </svg>
)
const ClockIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12,0.375 C5.578125,0.375 0.375,5.578125 0.375,12 C0.375,18.421875 5.578125,23.625 12,23.625 C18.421875,23.625 23.625,18.421875 23.625,12 C23.625,5.578125 18.421875,0.375 12,0.375 Z M12,21.375 C6.8203125,21.375 2.625,17.1796875 2.625,12 C2.625,6.8203125 6.8203125,2.625 12,2.625 C17.1796875,2.625 21.375,6.8203125 21.375,12 C21.375,17.1796875 17.1796875,21.375 12,21.375 Z M14.896875,16.48125 L10.9171875,13.5890625 C10.771875,13.48125 10.6875,13.3125 10.6875,13.134375 L10.6875,5.4375 C10.6875,5.128125 10.940625,4.875 11.25,4.875 L12.75,4.875 C13.059375,4.875 13.3125,5.128125 13.3125,5.4375 L13.3125,12.0796875 L16.44375,14.3578125 C16.696875,14.540625 16.7484375,14.892188 16.565625,15.1453125 L15.684375,16.359375 C15.5015625,16.6078125 15.15,16.6640625 14.896875,16.48125 Z" /></svg>
)
const TickIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z" /></svg>
)
const SettingsIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
)
const EditIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
    <path d="M5.00125,16.245799 L5.00125,18.6099151 C5.00125,18.8276627 5.17233735,18.99875 5.39008488,18.99875 L7.75420098,18.99875 C7.85529805,18.99875 7.95639512,18.9598665 8.0263854,18.8820995 L16.5185393,10.3977224 L13.6022776,7.48146073 L5.11790047,15.9658379 C5.04013349,16.0436049 5.00125,16.1369253 5.00125,16.245799 Z M18.7737816,8.14248004 C19.0770728,7.83918883 19.0770728,7.34925687 18.7737816,7.04596566 L16.9540343,5.22621841 C16.6507431,4.9229272 16.1608112,4.9229272 15.85752,5.22621841 L14.4343843,6.64935408 L17.3506459,9.56561571 L18.7737816,8.14248004 Z" />
  </svg>
)
const ExternalIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></svg>
)
const CloseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="18 7.2 16.8 6 12 10.8 7.2 6 6 7.2 10.8 12 6 16.8 7.2 18 12 13.2 16.8 18 18 16.8 13.2 12" /></svg>
)

// Starting proportions for the ten resizable columns; the edit and checkbox columns are fixed-width (and stay in view).
const RAW_COL_WIDTHS = [124, 124, 150, 95, 85, 113, 130, 128, 88, 162] // px at a 1440px window; each fits its heading and filter or sort button
const FIXED_COLS = [60, 53] // checkbox + edit columns

const emptyFilter = () => ({ selected: new Set() })
const FILTER_KEYS = ['employee', 'customer', 'typeLabel', 'payCharge', 'status']
const initialFilters = () => Object.fromEntries(FILTER_KEYS.map(k => [k, emptyFilter()]))
const NAME_KEYS = ['employee', 'customer']
// One column is sorted at a time; col null keeps the default order.
const NO_SORT = { col: null, dir: 'asc', nameField: 'first' }
const nameSortKey = (name, nameField) => { const parts = name.split(' '); return (nameField === 'last' ? parts[parts.length - 1] : parts[0]).toLowerCase() }
const slug = name => name.toLowerCase().replace(/ /g, '-')

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const fmtDate = iso => { const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return `${String(d).padStart(2, '0')} ${MONTHS[m - 1]} ${y}` }
const fmtDateTime = iso => `${fmtDate(iso)}, ${iso.slice(11, 16)}`
const payChargeLabel = e => (e.payEmployee && e.chargeFunder ? 'Pay and charge' : e.chargeFunder ? 'Charge' : 'Pay')
// One attachment per expense, any file type. Images preview; other types show the file name only.
const attachmentOf = e => (e.noReceipt ? null : e.attachment || { name: `attachment-${e.id}.jpg`, kind: 'image' })
// Prototype only: there's no real file, so download a small placeholder with the right name.
const downloadAttachment = att => {
  const url = URL.createObjectURL(new Blob([`Prototype placeholder for ${att.name}`], { type: 'text/plain' }))
  const a = document.createElement('a')
  a.href = url; a.download = att.name; a.click()
  URL.revokeObjectURL(url)
}
function AttachmentPreview({ att }) {
  return att.kind === 'image'
    ? <div className="ex-receipt" role="img" aria-label="Attachment"><span>Attachment</span></div>
    : <div className="ex-receipt"><span>{att.name}<br /><small>No preview for this file type</small></span></div>
}
const money = n => `£${Number(n).toFixed(2)}`
const stamp = () => '17 Dec 2026, ' + new Date().toTimeString().slice(0, 5)
const BASIS_KEY = 'pass-expenses-review-date-basis' // remembers which date the range filters on
const WHO = 'Priya Shah' // the coordinator using the prototype

function ExpensePanel({ expense, onClose, onSave }) {
  const [amount, setAmount] = useState(Number(expense.amount).toFixed(2))
  const [pay, setPay] = useState(expense.payEmployee)
  const [charge, setCharge] = useState(expense.chargeFunder)
  const [amountNote, setAmountNote] = useState(expense.amountNote || '')
  const [askReason, setAskReason] = useState(false) // Save was pressed on a changed amount: the reason box shows above the footer
  const type = TYPES[expense.type]
  const pending = expense.status === 'Awaiting approval'
  const amt = Number(amount)
  const valid = amt > 0
  const amountChanged = valid && amt !== expense.amount
  const flagsChanged = pay !== expense.payEmployee || charge !== expense.chargeFunder
  const original = expense.submittedAmount ?? expense.amount
  // Different from what the carer submitted: the carer is told, so a reason is needed.
  const differsFromSubmitted = valid && amt !== original
  const showReason = askReason && differsFromSubmitted
  const changed = valid && (pay || charge) && (amountChanged || flagsChanged) && (!showReason || amountNote.trim())
  // The carer is told about a changed amount, so Save first asks why.
  const save = () => (differsFromSubmitted && !askReason ? setAskReason(true) : onSave(expense, amt, pay, charge, differsFromSubmitted ? amountNote.trim() : ''))
  return (
    <SlidePanel
      open
      onClose={onClose}
      title="Expense"
      footer={pending ? (
        <div className="ex-footer">
          {showReason && (
            <div className="ex-footer-reason">
              <label className="ex-field-label" htmlFor="ex-amount-note">Reason for changing the amount</label>
              <textarea id="ex-amount-note" className="form-textarea" rows={2} autoFocus value={amountNote} onChange={e => setAmountNote(e.target.value)} placeholder="Shown to the carer, e.g. The receipt shows £2.00." />
            </div>
          )}
          <div className={`ex-footer-actions${showReason ? ' ex-footer-actions--end' : ''}`}>
            <button className="round-btn tertiary-btn" onClick={onClose}>Cancel</button>
            <button className="round-btn primary-btn" disabled={!changed} onClick={save}>Save</button>
          </div>
        </div>
      ) : <button className="round-btn tertiary-btn" onClick={onClose}>Close</button>}
    >
      <div className="ex-panel">
        {!pending && (
          <div className={`warning-banner ${expense.status === 'Approved' ? 'green' : expense.status === 'Declined' ? 'red' : 'orange'}`}>
            <div>
              <h4>{expense.status === 'Removed from timesheet' ? 'Removed from the timesheet' : expense.status} by {expense.actionedBy}</h4>
              <p>{fmtDateTime(expense.actionedAt)}</p>
              {expense.reason && <p>Reason shown to the carer: {expense.reason}</p>}
              {expense.status === 'Removed from timesheet' && <p>It was deleted from the visit's timesheet after approval, so it can't be approved again. To pay it, add it to the timesheet as an expense.</p>}
            </div>
          </div>
        )}
        {(pending || expense.status === 'Approved') && expense.verified && (
          <div className="warning-banner orange">
            <div>
              <h4>Timesheet is verified</h4>
              <p>{pending ? "You can change the amount, but the expense can't be approved until the timesheet is unverified." : "It can't be unapproved until the timesheet is unverified."}</p>
              <p><a className="ex-ext-link" href={`../filters/?employee=${slug(expense.employee)}`} target="_blank" rel="noreferrer">Open the timesheet <ExternalIcon /></a></p>
            </div>
          </div>
        )}
        <div className="ex-panel-cols">
          <div className="ex-panel-col">
            <div className="ex-field">
              <label className="ex-field-label" htmlFor="ex-amount-input">Amount (£)</label>
              {pending ? (
                <input id="ex-amount-input" className="form-input ex-amount-input" type="number" step="0.01" min="0" value={amount} onChange={e => { setAmount(e.target.value); setAskReason(false) }} />
              ) : <strong>{money(expense.amount)}</strong>}
              {(amountChanged || expense.submittedAmount != null) && (
                <p className="ex-hint"><del><span className="ex-visually-hidden">Submitted </span>{money(original)}</del>{expense.amountNote && !showReason ? ` ${expense.amountNote}` : ''}</p>
              )}
            </div>
            <div className="ex-pc">
              {pending ? (
                <>
                  <label className="checkbox-wrap"><input type="checkbox" checked={pay} onChange={e => setPay(e.target.checked)} /><span className="checkbox-box" /><span>Pay employee</span></label>
                  <label className="checkbox-wrap"><input type="checkbox" checked={charge} onChange={e => setCharge(e.target.checked)} /><span className="checkbox-box" /><span>Charge funder</span></label>
                  {!pay && !charge && <p className="ex-hint ex-hint--error">Choose at least one.</p>}
                </>
              ) : <strong>{payChargeLabel(expense)}</strong>}
            </div>
          </div>
          {attachmentOf(expense) && (
            <div className="ex-panel-col">
              <p className="ex-field-label">Attachment</p>
              <AttachmentPreview att={attachmentOf(expense)} />
              <p className="ex-attach-row">{attachmentOf(expense).name} <button className="ex-link-btn" onClick={() => downloadAttachment(attachmentOf(expense))}>Download</button></p>
            </div>
          )}
        </div>
      </div>
    </SlidePanel>
  )
}

function ReceiptDialog({ expense, onClose }) {
  const att = attachmentOf(expense)
  return (
    <ModalPanel open onClose={onClose} title="Attachment" width={560}
      footer={(
        <>
          <button className="round-btn tertiary-btn" onClick={onClose}>Close</button>
          <button className="round-btn secondary-btn" onClick={() => downloadAttachment(att)}>Download</button>
        </>
      )}>
      <div className="ex-dialog">
        <p className="ex-hint">{expense.employee}, {TYPES[expense.type].label} {money(expense.amount)}{expense.note ? `: ${expense.note}` : ''}</p>
        <AttachmentPreview att={att} />
        <p className="ex-hint">{att.name}</p>
      </div>
    </ModalPanel>
  )
}

function DeclineDialog({ list, onClose, onConfirm }) {
  const [reason, setReason] = useState('')
  const n = list.length
  return (
    <ModalPanel open onClose={onClose} title={`Decline ${n} ${n === 1 ? 'expense' : 'expenses'}`} width={560}
      footer={(
        <>
          <button className="round-btn tertiary-btn" onClick={onClose}>Cancel</button>
          <button className="round-btn primary-btn" disabled={!reason.trim()} onClick={() => onConfirm(reason.trim())}>Decline</button>
        </>
      )}>
      <div className="ex-dialog">
        <div className="ex-reject">
          <label htmlFor="ex-reason">Reason (the {n === 1 ? 'carer sees' : 'carers see'} this)</label>
          <textarea id="ex-reason" className="form-input ex-reason" value={reason} onChange={e => setReason(e.target.value)} placeholder="For example: No receipt attached. Please add a new expense with the receipt photo." autoFocus />
          <p className="ex-hint">A declined expense can't be resubmitted. The carer adds a new one, so say what to fix.</p>
        </div>
      </div>
    </ModalPanel>
  )
}

function ApproveDialog({ list, onClose, onConfirm }) {
  const n = list.length
  const charged = list.filter(e => e.chargeFunder).length
  return (
    <ModalPanel open onClose={onClose} title={`Approve ${n} ${n === 1 ? 'expense' : 'expenses'}`} width={640}
      subtitle={n === 1 ? "On approval it's added to the visit's timesheet as an expense." : "On approval each is added to its visit's timesheet as an expense."}
      footer={(
        <>
          <button className="round-btn tertiary-btn" onClick={onClose}>Cancel</button>
          <button className="round-btn primary-btn" onClick={onConfirm}>Approve</button>
        </>
      )}>
      <div className="ex-dialog">
        <div className="warning-banner blue">
          <div>
            <h4>Expenses are paid only, unless you've chosen to charge them</h4>
            <p>{charged === 0
              ? `None of ${n === 1 ? 'this expense is' : 'these expenses are'} set to be charged to the funder. To charge ${n === 1 ? 'it' : 'one'}, cancel, open the expense and tick Charge funder, then approve.`
              : `${charged} of ${n} will be charged to the funder as well as paid. The rest are paid only. To change one, cancel, open the expense and change Pay employee or Charge funder, then approve.`}</p>
          </div>
        </div>
      </div>
    </ModalPanel>
  )
}

function VerifiedDialog({ action, blocked, approvable, onClose, onApproveRest }) {
  const verb = action === 'unapprove' ? 'unapproved' : 'approved'
  return (
    <ModalPanel open onClose={onClose} title="Some timesheets are verified" width={680}
      footer={(
        <>
          <button className="round-btn tertiary-btn" onClick={onClose}>{approvable ? 'Cancel' : 'Close'}</button>
          {approvable > 0 && <button className="round-btn primary-btn" onClick={onApproveRest}>{action === 'unapprove' ? 'Unapprove' : 'Approve'} the other {approvable}</button>}
        </>
      )}>
      <div className="ex-dialog">
        <p className="ex-intro">
          An expense can't be {verb} on a visit whose timesheet is verified, because it would change a record that's been signed off.
          Unverify the timesheet, then come back to {action === 'unapprove' ? 'unapprove' : 'approve'} it. If its invoice or pay advice has been sent, unsend that first.
        </p>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Employee</th><th>Customer</th><th>Visit</th><th>Expense</th><th>Timesheet</th></tr></thead>
            <tbody>
              {blocked.map(e => (
                <tr key={e.id}>
                  <td>{e.employee}</td>
                  <td>{e.customer}</td>
                  <td>{e.visit}<span className="ex-note">{fmtDate(e.date)}, {e.start} - {e.end}</span></td>
                  <td className="nowrap">{TYPES[e.type].label} {money(e.amount)}</td>
                  <td><a className="ex-ext-link" href={`../filters/?employee=${slug(e.employee)}`} target="_blank" rel="noreferrer">Open <ExternalIcon /></a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {approvable > 0 && <p className="ex-hint">{approvable} other selected {approvable === 1 ? 'expense is' : 'expenses are'} ready to {action === 'unapprove' ? 'unapprove' : 'approve'}.</p>}
      </div>
    </ModalPanel>
  )
}

// The date picker's first row: which date the range filters on.
const BasisContext = createContext(null)
function BasisCalendarContainer({ className, children }) {
  const { basis, setBasis } = useContext(BasisContext)
  return (
    <CalendarContainer className={className}>
      <div className="ex-basis">
        <label htmlFor="ex-basis-select">Filtering by:</label>
        {/* The hidden text gives the select the width of what's chosen, so the arrow sits right after it. */}
        <span className="ex-basis-pick">
          <span className="ex-basis-sizer" aria-hidden="true">{basis === 'visit' ? 'visit date' : 'submitted date'}</span>
          <select id="ex-basis-select" className="ex-basis-select" value={basis} onChange={e => setBasis(e.target.value)}>
            <option value="visit">visit date</option>
            <option value="submitted">submitted date</option>
          </select>
        </span>
      </div>
      <div style={{ position: 'relative' }}>{children}</div>
    </CalendarContainer>
  )
}

function confirmResetExpenses() {
  if (window.confirm("Reset all expenses (here and in the app) to the starting examples?")) resetExpenses()
}

export default function App() {
  const pageRef = useRef(null)
  // Shared with the carer's app (Components/expensesStore.js), so what's decided here shows there.
  // 'Waiting to send' is an expense still on the carer's phone: not ours to list yet.
  const allExpenses = useExpenses()
  const expenses = useMemo(() => allExpenses.filter(e => e.status !== 'Waiting to send'), [allExpenses])
  const setExpenses = updateExpenses
  const audit = useExpenseAudit()
  const [filters, setFilters] = useState(initialFilters)
  // Free-text search on the Visit column (visit name, date or time).
  const [visitSearch, setVisitSearch] = useState('')
  const [sort, setSort] = useState(NO_SORT)
  // Sort-only columns (Amount, Submitted): first click A-Z/low-high, then flips.
  const toggleSort = col => { setSort(prev => prev.col === col ? { ...prev, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { ...NO_SORT, col }); setPage(1) }
  const [quick, setQuick] = useState(false) // the "Awaiting approval" pill; while on, the date range is ignored
  // Range filters on the visit's date or on when it was submitted. Defaults to this month.
  const [dateBasis, setDateBasisState] = useState(() => (localStorage.getItem(BASIS_KEY) === 'submitted' ? 'submitted' : 'visit'))
  const setDateBasis = v => { setDateBasisState(v); localStorage.setItem(BASIS_KEY, v) }
  const [dateRange, setDateRange] = useState([new Date(2026, 11, 1), new Date(2026, 11, 31)])
  const [hoverDate, setHoverDate] = useState(null)
  const [startDate, endDate] = dateRange
  const [openDD, setOpenDD] = useState(null)
  // With Dev Edit on, drag a column edge to resize; Dev Edit's "Save as version" then shares the widths with everyone.
  const { tableRef, colgroup, handle } = useSharedColumnWidths({
    rawWidths: RAW_COL_WIDTHS,
    storageKey: 'timesheets-expenses-review-col-widths',
    prototypeId: window.location.pathname,
    layoutVersion: 2, // 2: sort/filter buttons on Amount, Pay/charge and Submitted
    fixedCols: FIXED_COLS, // checkbox + edit icon columns stay put
  })
  const anchorRefs = useRef({})
  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(50)
  const [selected, setSelected] = useState(new Set())
  const [receipt, setReceipt] = useState(null)
  const [editing, setEditing] = useState(null)
  const [rejectList, setRejectList] = useState(null)
  const [approveConfirm, setApproveConfirm] = useState(null) // expenses about to be approved
  const [verifiedBlock, setVerifiedBlock] = useState(null) // { blocked, ok }
  const [result, setResult] = useState(null)
  const toastTimer = useRef(null)
  const [historyOpen, setHistoryOpen] = useState(false)

  const rowsAll = useMemo(() => expenses.map(e => ({ ...e, typeLabel: TYPES[e.type].label, payCharge: payChargeLabel(e) })), [expenses])
  const pendingCount = expenses.filter(e => e.status === 'Awaiting approval').length

  const openDropdown = useCallback(id => setOpenDD(prev => prev === id ? null : id), [])
  const closeDropdown = useCallback(() => setOpenDD(null), [])
  const setFilter = (key, sel, sortDir, nameField) => { setFilters(f => ({ ...f, [key]: { selected: sel } })); if (sortDir) setSort({ col: key, dir: sortDir, nameField: nameField || 'first' }); setPage(1) }
  const clearFilter = key => { setFilters(f => ({ ...f, [key]: emptyFilter() })); setSort(s => (s.col === key ? NO_SORT : s)); setPage(1) }
  const anyFilter = quick || !!visitSearch || !!sort.col || Object.values(filters).some(f => f.selected.size)

  const backwardHighlight = useMemo(() => {
    if (!startDate || endDate || !hoverDate || hoverDate >= startDate) return []
    const dates = [], cur = new Date(hoverDate)
    while (cur < startDate) { dates.push(new Date(cur)); cur.setDate(cur.getDate() + 1) }
    return [{ 'react-datepicker__day--in-selecting-range': dates }]
  }, [startDate, endDate, hoverDate])
  const rangeLabel = startDate && endDate
    ? startDate.toDateString() === endDate.toDateString() ? fmtRangeDate(startDate) : `${fmtRangeDate(startDate)} – ${fmtRangeDate(endDate)}`
    : startDate ? fmtRangeDate(startDate) : 'Select dates'
  const navigateRange = dir => {
    if (!startDate || !endDate) return
    const endIsMonthEnd = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate() + 1).getDate() === 1
    if (startDate.getDate() === 1 && endIsMonthEnd) {
      const months = (endDate.getFullYear() - startDate.getFullYear()) * 12 + endDate.getMonth() - startDate.getMonth() + 1
      const ns = new Date(startDate.getFullYear(), startDate.getMonth() + dir * months, 1)
      setDateRange([ns, new Date(ns.getFullYear(), ns.getMonth() + months, 0)])
    } else {
      const ms = endDate.getTime() - startDate.getTime() + 86400000
      setDateRange([new Date(startDate.getTime() + dir * ms), new Date(endDate.getTime() + dir * ms)])
    }
    setPage(1)
  }
  const inRange = e => {
    if (!startDate || !endDate) return true
    const d = new Date((dateBasis === 'visit' ? e.date : e.submitted.slice(0, 10)) + 'T00:00:00')
    return d >= startDate && d <= endDate
  }

  const matchesVisit = e => {
    if (!visitSearch) return true
    const q = visitSearch.toLowerCase()
    return `${e.visit} ${fmtDate(e.date)} ${e.start} - ${e.end}`.toLowerCase().includes(q)
  }
  const rows = useMemo(() => {
    let r = rowsAll.filter(e => (quick ? e.status === 'Awaiting approval' : inRange(e)) && FILTER_KEYS.every(k => !filters[k].selected.size || filters[k].selected.has(e[k])) && matchesVisit(e))
    if (sort.col) {
      const { col, dir, nameField } = sort
      const cmp = NAME_KEYS.includes(col) ? (a, b) => nameSortKey(a[col], nameField).localeCompare(nameSortKey(b[col], nameField))
        : col === 'amount' ? (a, b) => a.amount - b.amount
        : col === 'submitted' ? (a, b) => a.submitted.localeCompare(b.submitted)
        : col === 'visit' ? (a, b) => a.visit.localeCompare(b.visit) || a.date.localeCompare(b.date) || a.start.localeCompare(b.start)
        : (a, b) => String(a[col]).localeCompare(String(b[col]))
      r = [...r].sort((a, b) => cmp(a, b) * (dir === 'desc' ? -1 : 1))
    }
    return r
  }, [rowsAll, filters, quick, dateBasis, dateRange, visitSearch, sort]) // eslint-disable-line

  const totalRows = rows.length
  const totalPages = Math.max(1, Math.ceil(totalRows / rowsPerPage))
  const safePage = Math.min(page, totalPages)
  const start = (safePage - 1) * rowsPerPage
  const pageRows = rows.slice(start, start + rowsPerPage)
  const showStart = totalRows ? start + 1 : 0
  const showEnd = Math.min(start + rowsPerPage, totalRows)
  const pageAllSelected = pageRows.length > 0 && pageRows.every(e => selected.has(e.id))
  const selectedPending = rowsAll.filter(e => selected.has(e.id) && e.status === 'Awaiting approval')
  const selectedApproved = rowsAll.filter(e => selected.has(e.id) && e.status === 'Approved')

  const toggleRow = id => setSelected(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  const togglePage = () => setSelected(s => {
    const n = new Set(s)
    pageAllSelected ? pageRows.forEach(e => n.delete(e.id)) : pageRows.forEach(e => n.add(e.id))
    return n
  })

  const toast = (text, ms = 6000) => {
    setResult(text)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setResult(null), ms)
  }
  const decide = (list, status, reason) => {
    const when = stamp()
    const ids = new Set(list.map(e => e.id))
    setExpenses(prev => prev.map(e => ids.has(e.id) ? { ...e, status, reason: reason || undefined, actionedBy: WHO, actionedAt: '2026-12-17T' + when.slice(-5) } : e))
    addAudit(list.map(x => ({ id: `${x.id}-${Date.now()}`, when, who: WHO, employee: x.employee, expense: `${TYPES[x.type].label} ${money(x.amount)}`, decision: status, reason: reason || '' })))
    list.forEach(x => notifyCarer({ ...x, reason: reason || undefined }, status))
    setSelected(new Set())
  }
  const approveList = list => {
    decide(list, 'Approved')
    const charged = list.filter(e => e.chargeFunder).length
    toast(`${list.length} ${list.length === 1 ? 'expense' : 'expenses'} approved and added to the timesheet${charged ? `, ${charged} to be charged` : ', paid only (none chosen for charging)'}. ${list.length === 1 ? 'The carer is' : 'Carers are'} notified.`)
  }
  const saveAmount = (e, amount, payEmployee, chargeFunder, amountNote = '') => {
    const when = stamp()
    const amountChanged = amount !== e.amount
    const flagsChanged = payEmployee !== e.payEmployee || chargeFunder !== e.chargeFunder
    const next = { ...e, payEmployee, chargeFunder }
    const changes = [amountChanged && `amount changed to ${money(amount)}`, flagsChanged && `set to ${payChargeLabel(next).toLowerCase()}`].filter(Boolean).join(', ')
    setExpenses(prev => prev.map(x => x.id === e.id ? { ...x, amount, payEmployee, chargeFunder, submittedAmount: amountChanged ? (x.submittedAmount ?? x.amount) : x.submittedAmount, amountNote: amount !== (x.submittedAmount ?? x.amount) ? amountNote : undefined } : x))
    addAudit([{ id: `${e.id}-${Date.now()}`, when, who: WHO, employee: e.employee, expense: `${TYPES[e.type].label} ${money(e.submittedAmount ?? e.amount)}`, decision: changes.charAt(0).toUpperCase() + changes.slice(1), reason: amountNote }])
    setEditing(null)
    toast(`Saved: ${changes}.`)
  }
  const startApprove = () => {
    const blocked = selectedPending.filter(e => e.verified)
    const ok = selectedPending.filter(e => !e.verified)
    if (blocked.length) setVerifiedBlock({ action: 'approve', blocked, ok })
    else setApproveConfirm(ok)
  }
  // Back to Awaiting approval and off the timesheet. The carer isn't sent anything: it's a correction.
  const unapproveList = list => {
    const when = stamp()
    const ids = new Set(list.map(e => e.id))
    setExpenses(prev => prev.map(e => ids.has(e.id) ? { ...e, status: 'Awaiting approval', actionedBy: undefined, actionedAt: undefined } : e))
    addAudit(list.map(x => ({ id: `${x.id}-${Date.now()}`, when, who: WHO, employee: x.employee, expense: `${TYPES[x.type].label} ${money(x.amount)}`, decision: 'Unapproved', reason: '' })))
    setSelected(new Set())
    toast(`${list.length} ${list.length === 1 ? 'expense' : 'expenses'} unapproved and taken off the timesheet. ${list.length === 1 ? 'It is' : 'They are'} back in Awaiting approval.`)
  }
  const startUnapprove = () => {
    const blocked = selectedApproved.filter(e => e.verified)
    const ok = selectedApproved.filter(e => !e.verified)
    if (blocked.length) setVerifiedBlock({ action: 'unapprove', blocked, ok })
    else unapproveList(ok)
  }
  const confirmReject = reason => {
    const list = rejectList
    decide(list, 'Declined', reason)
    setRejectList(null)
    toast(`${list.length} ${list.length === 1 ? 'expense' : 'expenses'} declined. ${list.length === 1 ? 'The carer is' : 'Carers are'} notified and ${list.length === 1 ? 'sees' : 'see'} the reason.`)
  }

  const visitTh = (
    <th>
      Visit
      <button ref={el => anchorRefs.current.visit = el} data-devmode-passthrough="true"
        className={`col-icon-btn ${visitSearch || sort.col === 'visit' ? 'col-icon-btn--active' : ''}`} onClick={() => openDropdown('visit')}>
        <FilterIcon active={!!visitSearch || sort.col === 'visit'} />
      </button>
      <FilterDropdown items={[]} selected={new Set()} searchOnly initialSearch={visitSearch}
        initialSortDir={sort.col === 'visit' ? sort.dir : 'asc'}
        onApply={(_, sortDir, ___, search) => { setVisitSearch((search || '').trim()); setSort({ ...NO_SORT, col: 'visit', dir: sortDir }); setPage(1) }}
        onClear={() => { setVisitSearch(''); setSort(s => (s.col === 'visit' ? NO_SORT : s)); setPage(1) }}
        isOpen={openDD === 'visit'} onClose={closeDropdown} anchorEl={anchorRefs.current.visit} />
      {handle(2)}
    </th>
  )
  const FILTER_ITEMS = {
    employee: [...new Set(expenses.map(e => e.employee))].sort(),
    customer: [...new Set(expenses.map(e => e.customer))].sort(),
    typeLabel: TYPE_LABELS,
    payCharge: ['Pay', 'Charge', 'Pay and charge'],
    status: STATUSES,
  }
  const th = (key, label, col) => (
    <th>
      <ColLabel>{label}</ColLabel>
      <button ref={el => anchorRefs.current[key] = el} data-devmode-passthrough="true"
        className={`col-icon-btn ${filters[key].selected.size || sort.col === key ? 'col-icon-btn--active' : ''}`} onClick={() => openDropdown(key)}>
        <FilterIcon active={filters[key].selected.size > 0 || sort.col === key} />
      </button>
      <FilterDropdown items={FILTER_ITEMS[key]} selected={filters[key].selected} hasNameSort={NAME_KEYS.includes(key)}
        initialSortDir={sort.col === key ? sort.dir : 'asc'} initialNameField={sort.col === key ? sort.nameField : 'first'}
        onApply={(sel, sortDir, nameField) => setFilter(key, sel, sortDir, nameField)} onClear={() => clearFilter(key)}
        isOpen={openDD === key} onClose={closeDropdown} anchorEl={anchorRefs.current[key]} />
      {col != null && handle(col)}
    </th>
  )
  const sortTh = (col, label, handleCol) => (
    <th>
      <ColLabel>{label}</ColLabel>
      <button className="col-icon-btn" onClick={() => toggleSort(col)} aria-label={`Sort by ${label}`}><SortIcon dir={sort.col === col ? sort.dir : null} /></button>
      {handle(handleCol)}
    </th>
  )
  const pillClass = s => (s === 'Approved' ? 'ex-pill-approved' : s === 'Declined' ? 'ex-pill-rejected' : s === 'Removed from timesheet' ? 'ex-pill-removed' : 'ex-pill-pending')
  const noActions = selectedPending.length === 0 && selectedApproved.length === 0
  const actionItems = [
    { label: 'Approve', onClick: startApprove, disabled: selectedPending.length === 0, disabledReason: 'Select expenses awaiting approval' },
    { label: 'Decline', onClick: () => setRejectList(selectedPending), disabled: selectedPending.length === 0, disabledReason: 'Select expenses awaiting approval' },
    { label: 'Unapprove', onClick: startUnapprove, disabled: selectedApproved.length === 0, disabledReason: 'Select approved expenses' },
  ]

  return (
    <>
      <DevToolbar>
        <DevEdit containerRef={pageRef} prototypeId={window.location.pathname} />
        <DevMode containerRef={pageRef} />
        <DevComments containerRef={pageRef} prototypeId={window.location.pathname} />
        <WireframeToggle />
        <AuditCapture containerRef={pageRef} />
        <SplitViewToggle
          otherUrl="../../mobile/expenses/?screen=expenses"
          selfLabel="Expenses (web)"
          otherLabel="Expenses (mobile app)"
          defaultSelfShare={0.65}
          defaultOpen
          controlsWhenClosed
          controls={<button type="button" className="split-view-toolbar-btn" onClick={confirmResetExpenses}>Reset demo data</button>}
        />
      </DevToolbar>
      <div className="page" ref={pageRef}>
        <a href="../../" className="back-link"><BackIcon /> Prototypes</a>
        <SideNav activeItem="finance" />
        <div className="page-body">
          <TopNav />
          <ScheduleNav active="expenses" tabBadges={{ expenses: pendingCount }} />
          <div className="ex-page">
            <div className="ex-body">
              <div className="ex-header">
                <h1>Expenses</h1>
                <div className={`ex-date-nav${quick ? ' ex-date-nav--off' : ''}`} title={quick ? 'Awaiting approval shows every expense waiting, whatever the dates' : undefined}>
                  <button className="ts-nav-arrow" onClick={() => navigateRange(-1)} aria-label="Previous period"><ChevronLeft /></button>
                  <BasisContext.Provider value={{ basis: dateBasis, setBasis: v => { setDateBasis(v); setPage(1) } }}>
                  <DatePicker
                    selectsRange startDate={startDate} endDate={endDate}
                    onChange={update => {
                      const [ns, ne] = update
                      if (startDate && !endDate && ns && !ne && ns < startDate) setDateRange([ns, startDate])
                      else setDateRange(update)
                      setPage(1)
                    }}
                    customInput={<DateRangeInput label={rangeLabel} />}
                    calendarStartDay={1} formatWeekDay={d => d.slice(0, 1)}
                    highlightDates={backwardHighlight}
                    renderDayContents={(day, date) => (
                      <span onMouseEnter={() => { if (startDate && !endDate) setHoverDate(date) }} onMouseLeave={() => setHoverDate(null)}>{day}</span>
                    )}
                    popperPlacement="bottom" portalId="ex-datepicker-portal"
                    calendarContainer={BasisCalendarContainer}
                  />
                  </BasisContext.Provider>
                  <button className="ts-nav-arrow" onClick={() => navigateRange(1)} aria-label="Next period"><ChevronRight /></button>
                </div>
                <div className="ex-header-controls">
                  <button className="round-btn tertiary-btn btn-icon-left" onClick={() => setHistoryOpen(true)}>
                    <ClockIcon /> History
                  </button>
                  <ActionsMenu
                    items={[
                      { label: 'All', onClick: () => setSelected(new Set(rows.map(e => e.id))) },
                      { label: 'None', onClick: () => setSelected(new Set()) },
                    ]}
                    trigger={({ toggle }) => (
                      <button className="round-btn secondary-btn btn-icon-right" onClick={toggle}>Select <ChevronDown /></button>
                    )}
                  />
                  <ActionsMenu
                    disabled={noActions}
                    items={actionItems}
                    trigger={({ toggle }) => (
                      <button className="round-btn tertiary-btn btn-icon-left btn-icon-right" disabled={noActions} onClick={toggle}
                        title={noActions ? 'Select expenses to approve, decline or unapprove them' : undefined}>
                        <SettingsIcon /> Actions <ChevronDown />
                      </button>
                    )}
                  />
                </div>
              </div>

              <div className="ex-sub-row">
                <button type="button" className={`status-pill ex-pill-pending quick-filter ex-quick${quick ? ' active' : ''}`} aria-pressed={quick}
                  onClick={() => { setQuick(q => !q); setPage(1) }}>
                  Awaiting approval
                  <span className="quick-count ex-quick-count">{pendingCount}</span>
                </button>
                {anyFilter && (
                  <button className="clear-btn" onClick={() => { setFilters(initialFilters()); setVisitSearch(''); setSort(NO_SORT); setQuick(false); setPage(1) }}><CloseIcon /> Clear</button>
                )}
                <div className="ts-header-sub-right ex-sub-right">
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
                <table className="data-table resizable-table" ref={tableRef}>
                  {colgroup}
                  <thead>
                    <tr>
                      {th('employee', 'Employee', 0)}
                      {th('customer', 'Customer', 1)}
                      {visitTh}
                      {th('typeLabel', 'Type', 3)}
                      <th>Note{handle(4)}</th>
                      {sortTh('amount', 'Amount', 5)}
                      {th('payCharge', 'Pay / charge', 6)}
                      {sortTh('submitted', 'Submitted', 7)}
                      <th>Attachment{handle(8)}</th>
                      {th('status', 'Status')}
                      <th className="check-col">
                        <label className="checkbox-wrap" title="Select all on this page">
                          <input type="checkbox" checked={pageAllSelected} onChange={togglePage} aria-label="Select all on this page" />
                          <span className="checkbox-box" />
                        </label>
                      </th>
                      <th className="icon-col"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.map(e => (
                      <tr key={e.id} className={`data-row${selected.has(e.id) ? ' ex-row-selected' : ''}`} onClick={() => setEditing(e.id)}>
                        <td>{e.employee}</td>
                        <td>{e.customer}</td>
                        <td>
                          {e.visit}
                          <span className="ex-note">{fmtDate(e.date)}, {e.start} - {e.end}</span>
                        </td>
                        <td>{e.typeLabel}{e.miles ? <span className="ex-note">{e.miles} miles</span> : null}</td>
                        <td>
                          {(e.note || e.reason) ? (
                            <Tooltip wrapClassName="ex-note-wrap" text={<>{e.note && <div>{e.note}</div>}{e.reason && <div className="ex-tip-reason">Declined: {e.reason}</div>}</>}>
                              {e.note || <span className="ex-unset">-</span>}{e.reason && <span className="ex-note">Declined: {e.reason}</span>}
                            </Tooltip>
                          ) : <span className="ex-unset">-</span>}
                        </td>
                        <td className="nowrap">{money(e.amount)}{e.submittedAmount != null && <span className="ex-note">Submitted {money(e.submittedAmount)}</span>}</td>
                        <td>{payChargeLabel(e)}</td>
                        <td className="nowrap">{fmtDateTime(e.submitted)}</td>
                        <td>{e.noReceipt ? <span className="ex-unset">-</span> : <button className="ex-link-btn" onClick={ev => { ev.stopPropagation(); setReceipt(e.id) }}>View</button>}</td>
                        <td>
                          <span className={`status-pill ${pillClass(e.status)}`}>{e.status}</span>
                          {e.verified && (e.status === 'Awaiting approval' || e.status === 'Approved') && <span className="ex-note ex-note--warn">Timesheet verified</span>}
                        </td>
                        <td className="check-col" onClick={ev => ev.stopPropagation()}>
                          <label className="checkbox-wrap">
                            <input type="checkbox" checked={selected.has(e.id)} onChange={() => toggleRow(e.id)} aria-label={`Select ${e.typeLabel} expense for ${e.employee}`} />
                            <span className="checkbox-box" />
                          </label>
                        </td>
                        <td className="icon-col">
                          <button className="edit-icon-btn" aria-label={`Edit expense for ${e.employee}`} onClick={ev => { ev.stopPropagation(); setEditing(e.id) }}><EditIcon /></button>
                        </td>
                      </tr>
                    ))}
                    {totalRows === 0 && (
                      <tr><td colSpan={12} className="table-empty">
                        {quick && pendingCount === 0 ? 'Nothing is waiting for review' : !anyFilter ? 'No expenses yet' : 'No expenses match the current filters'}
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

        {editing && <ExpensePanel key={editing} expense={expenses.find(e => e.id === editing)} onClose={() => setEditing(null)} onSave={saveAmount} />}
        {receipt && <ReceiptDialog expense={expenses.find(e => e.id === receipt)} onClose={() => setReceipt(null)} />}
        {rejectList && <DeclineDialog list={rejectList} onClose={() => setRejectList(null)} onConfirm={confirmReject} />}
        {approveConfirm && <ApproveDialog list={approveConfirm} onClose={() => setApproveConfirm(null)} onConfirm={() => { const l = approveConfirm; setApproveConfirm(null); approveList(l) }} />}
        {verifiedBlock && (
          <VerifiedDialog action={verifiedBlock.action} blocked={verifiedBlock.blocked} approvable={verifiedBlock.ok.length} onClose={() => setVerifiedBlock(null)}
            onApproveRest={() => { const { ok, action } = verifiedBlock; setVerifiedBlock(null); action === 'unapprove' ? unapproveList(ok) : setApproveConfirm(ok) }} />
        )}

        {result && (
          <div className="toast-banner ex-toast" role="status">
            <div className="toast-banner-content">
              <TickIcon />
              <span>{result}</span>
            </div>
            <button className="toast-banner-close" onClick={() => setResult(null)} aria-label="Dismiss"><CloseIcon /></button>
          </div>
        )}

        <ModalPanel open={historyOpen} onClose={() => setHistoryOpen(false)} title="History" width={800}
          footer={<button className="round-btn tertiary-btn" onClick={() => setHistoryOpen(false)}>Close</button>}>
          <div className="ex-dialog">
            {audit.length === 0 ? <p style={{ margin: 0 }}>No actions yet. Each approval, decline and change is recorded here: who, when, and the reason.</p> : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>When</th><th>User</th><th>Employee</th><th>Expense</th><th>Action</th><th>Reason</th></tr></thead>
                  <tbody>
                    {audit.map(a => (
                      <tr key={a.id}><td className="nowrap">{a.when}</td><td>{a.who}</td><td>{a.employee}</td><td>{a.expense}</td><td>{a.decision}</td><td>{a.reason || '-'}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </ModalPanel>
      </div>
    </>
  )
}
