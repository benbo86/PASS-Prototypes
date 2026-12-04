import { useState, useMemo, useRef, useCallback } from 'react';
import DatePicker from 'react-datepicker';
import FilterDropdown from '../../../Components/FilterDropdown';
import Pagination from '../../../Components/Pagination';
import Modal from '../../../Components/Modal';
import RowActionsMenu from '../../../Components/RowActionsMenu';
import Tooltip from '../../../Components/Tooltip';
import AuthGate from '../../../Components/AuthGate';
import ColLabel from '../../../Components/ColLabel';
import ColResizeHandle from '../../../Components/ColResizeHandle';
import useSharedColumnWidths from '../../../Components/useSharedColumnWidths';
import SideNav from '../../../Components/SideNav';
import TopNav from '../../../Components/TopNav';
import ScheduleNav from '../../../Components/ScheduleNav';
import HolidayAbsenceDialog from '../../../Components/HolidayAbsenceDialog';
import DevToolbar from '../../../Components/DevToolbar';
import DevMode from '../../../Components/DevMode';
import DevComments from '../../../Components/DevComments';
import DevEdit from '../../../Components/DevEdit';
import WireframeToggle from '../../../Components/WireframeToggle';
import AuditCapture from '../../../Components/AuditCapture';
import SplitViewToggle from '../../../Components/SplitViewToggle';
import SegmentedToggle from '../../../Components/SegmentedToggle';
import { fmtDate, DateRangeInput } from '../../../Components/DateRangePicker';
import { LEAVE_REQUESTS, EMPLOYEE_NAMES, EMPLOYEE_AREAS, STATUSES, fmtD, fmtDT, fmtDTShort } from './data';
import { DEMO_EMPLOYEE, useLeaveRequests, recordOfficeDecision, recordApprovedChange, resetLeaveRequests, useDemoScheme, setDemoScheme, useEntitlement } from '../../../Components/leaveRequestsStore';

// The signed-in office user — matches Components/TopNav.jsx's own default
// `userName` ("Alex Morgan"), declared explicitly here (rather than left
// implicit) and passed into <TopNav> below, so the nav's own identity and
// every audit-trail attribution this page records can never drift apart —
// same reasoning/pattern as web/messaging's own CURRENT_OFFICE_USER.
const CURRENT_OFFICE_USER = 'Alex Morgan';

// ─── Icons ──────────────────────────────────────────────────────────────────

const BackIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="15,18 9,12 15,6"/>
  </svg>
);
const ChevronLeft = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
    <path d="M15.7 16.9L11.1 12.3L15.7 7.70005L14.3 6.30005L8.30001 12.3L14.3 18.3L15.7 16.9Z"/>
  </svg>
);
const ChevronRight = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
    <path d="M8.29999 7.70005L12.9 12.3L8.29999 16.9L9.69999 18.3L15.7 12.3L9.69999 6.30005L8.29999 7.70005Z"/>
  </svg>
);
const FilterIcon = ({ active }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" className={`col-icon ${active ? 'col-icon--active' : ''}`}>
    {active ? (
      <path d="M10.5,15.7658125 L10.5,12 L6.75103413,7.83448237 C6.56630462,7.62922736 6.58294383,7.31308244 6.78819884,7.12835293 C6.88001119,7.04572181 6.99916031,7 7.1226812,7 L16.8773188,7 C17.1534612,7 17.3773188,7.22385763 17.3773188,7.5 C17.3773188,7.62352089 17.331597,7.74267001 17.2489659,7.83448237 L13.5,12 L13.5,17.4324792 C13.5,17.7086216 13.2761424,17.9324792 13,17.9324792 C12.8830317,17.9324792 12.7697653,17.8914711 12.6799078,17.8165898 L10.6799078,16.1499232 C10.5659115,16.0549263 10.5,15.9142024 10.5,15.7658125 Z" fill="currentColor"/>
    ) : (
      <path d="M15 17c0-.552-.448-1-1-1h-4c-.552 0-1 .448-1 1s.448 1 1 1h4c.552 0 1-.448 1-1zm3-5c0-.552-.448-1-1-1H7c-.552 0-1 .448-1 1s.448 1 1 1h10c.552 0 1-.448 1-1zM4 8h16c.552 0 1-.448 1-1s-.448-1-1-1H4c-.552 0-1 .448-1 1s.448 1 1 1z" fill="currentColor"/>
    )}
  </svg>
);
const SortIcon = ({ dir }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" className={`col-icon sort-icon ${dir ? 'col-icon--active' : ''}`} strokeLinecap="square">
    <polyline points="7.5,9 12,5 16.5,9" stroke="currentColor" strokeWidth="2" fill="none" opacity={dir === 'desc' ? 0.35 : 1}/>
    <polyline points="7.5,19 12,15 16.5,19" stroke="currentColor" strokeWidth="2" fill="none"
      style={{ transform: 'scaleY(-1)', transformOrigin: '12px 17px' }} opacity={dir === 'asc' ? 0.35 : 1}/>
  </svg>
);
// Icons/Clock.svg
const ClockIcon = () => (
  <svg width="24" height="24" viewBox="0 0 25 25" fill="none">
    <g transform="translate(0.0374, 0.7143)">
      <path fill="currentColor" d="M12,0.375 C5.578125,0.375 0.375,5.578125 0.375,12 C0.375,18.421875 5.578125,23.625 12,23.625 C18.421875,23.625 23.625,18.421875 23.625,12 C23.625,5.578125 18.421875,0.375 12,0.375 Z M12,21.375 C6.8203125,21.375 2.625,17.1796875 2.625,12 C2.625,6.8203125 6.8203125,2.625 12,2.625 C17.1796875,2.625 21.375,6.8203125 21.375,12 C21.375,17.1796875 17.1796875,21.375 12,21.375 Z M14.896875,16.48125 L10.9171875,13.5890625 C10.771875,13.48125 10.6875,13.3125 10.6875,13.134375 L10.6875,5.4375 C10.6875,5.128125 10.940625,4.875 11.25,4.875 L12.75,4.875 C13.059375,4.875 13.3125,5.128125 13.3125,5.4375 L13.3125,12.0796875 L16.44375,14.3578125 C16.696875,14.540625 16.7484375,14.8921875 16.565625,15.1453125 L15.684375,16.359375 C15.5015625,16.6078125 15.15,16.6640625 14.896875,16.48125 Z"/>
    </g>
  </svg>
);
const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <polygon fill="currentColor" stroke="currentColor" strokeLinejoin="round"
      points="18 7.2 16.8 6 12 10.8 7.2 6 6 7.2 10.8 12 6 16.8 7.2 18 12 13.2 16.8 18 18 16.8 13.2 12"/>
  </svg>
);

// ─── Helpers ────────────────────────────────────────────────────────────────

// Requests still waiting on an office decision, each status with its own
// quick filter above the table (styled like its status pill). Same set the
// tab badge counts.
// Once a holiday's timesheet record has been verified it can't be edited or
// cancelled (AIOP-25000). The action stays visible but disabled, with the
// reason on hover. Keep holiday is unaffected.
const VERIFIED_REASON = "This holiday can't be changed because its timesheet record has been verified";
const verifiedLock = row => row.timesheetVerified ? { disabled: true, disabledReason: VERIFIED_REASON } : {};

const NEEDS_ACTION = new Set(['Awaiting Approval', 'Awaiting Cancellation']);

const statusClass = s => {
  if (s === 'Approved') return 'lr-status-approved';
  if (s === 'Declined') return 'lr-status-declined';
  if (s === 'Awaiting Cancellation') return 'lr-status-awaiting-cancellation';
  if (s === 'Cancelled') return 'lr-status-cancelled';
  if (s === 'Withdrawn') return 'lr-status-withdrawn';
  return 'lr-status-awaiting-approval';
};

// Employee/Status filters + sort — see FilterDropdown itself for
// the pending/selected/sortDir/nameField shape.
const emptyCheckboxFilter = () => ({ selected: new Set(), sortDir: 'asc', nameField: 'first' });

const STRING_SORT_COLS = ['status'];
const DATE_SORT_COLS = ['fromAt', 'toAt', 'submitted'];
const NUM_SORT_COLS = ['amount'];

// 8 columns: Employee, From, To, Amount, Status, Submitted, Notes, Actions.
// Notes holds the reasons and notes on a request, so Actions is just the menu.
const RAW_COL_WIDTHS = [150, 130, 130, 105, 175, 125, 215, 80];

// Amount is in days for most employees, but hours for an employee on an
// hourly/zero-hours contract (see data.js's own EMPLOYEE_CONTRACTS) —
// each request already carries its own `unit`, so formatting is a plain
// per-row lookup, no separate employee/contract check needed here.
// Adrianna Janowski is the employee signed in to the mobile Holidays app;
// her requests come from the shared store (Components/leaveRequestsStore.js)
// rather than this page's generated data. She's added to the filter list
// only — adding her to EMPLOYEE_NAMES itself would reshuffle the generated
// rows.
const FILTER_EMPLOYEES = [...EMPLOYEE_NAMES, DEMO_EMPLOYEE];

const isoToDate = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const dateToIso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hhmmToDate = hhmm => { const [h, m] = hhmm.split(':').map(Number); return new Date(2026, 0, 1, h, m); };
const dateToHhmm = d => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

// A request is dates with optional times, the same for both schemes
// (AIOP-21555, 28/10/2026). The list shows its start and end as date-times
// (AIOP-26229): no separate Time column. A whole-day request has no times, so
// it starts at 00:00 on its first day and ends at 00:00 on its last day (a
// whole-day 3-4 Nov reads 03/11/26, 00:00 to 04/11/26, 00:00). Once approved,
// the row carries the approved dates and times instead of the requested ones.
// Prototype assumption: with a start time but no end time, the end reads 23:59.
const atTime = (date, hhmm) => { const [h, m] = hhmm.split(':').map(Number); const d = new Date(date); d.setHours(h, m, 0, 0); return d; };
const addDaysTo = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
// No end time (or the 23:59 it's filled in as) is the end of the last day,
// which reads 00:00 on the following day, the same as picking 00:00 as the
// End time in the approve dialog.
const endsAtDayEnd = row => !row.endTime || row.endTime === '23:59';
const withFromTo = row => ({
  ...row,
  fromAt: atTime(row.fromDate, row.startTime || '00:00'),
  toAt: endsAtDayEnd(row) ? atTime(addDaysTo(row.toDate, 1), '00:00') : atTime(row.toDate, row.endTime),
});
// What the approve/edit dialog opens with: an end of day becomes 00:00 on the
// following day. And back: that dialog's 00:00 end is stored as the end of
// the last day (23:59), so the app and the amounts still count the same days.
const dialogEnd = row => (endsAtDayEnd(row)
  ? { endDate: addDaysTo(row.toDate, 1), endTime: hhmmToDate('00:00') }
  : { endDate: row.toDate, endTime: hhmmToDate(row.endTime) });
const storedEnd = (s, e, et) => {
  const midnight = et.getHours() === 0 && et.getMinutes() === 0;
  return midnight && addDaysTo(e, 0) > addDaysTo(s, 0)
    ? { toDate: dateToIso(addDaysTo(e, -1)), endTime: '23:59' }
    : { toDate: dateToIso(e), endTime: dateToHhmm(et) };
};

// Shared store record -> this table's row shape.
function toLinkedRow(r) {
  return withFromTo({
    ...r,
    linked: true,
    fromDate: isoToDate(r.fromDate),
    toDate: isoToDate(r.toDate),
    unit: r.contract === 'hours' ? 'hours' : 'days',
    submitted: new Date(r.submitted),
    actionedAt: r.actionedAt ? new Date(r.actionedAt) : null,
    approvedAt: r.approvedAt ? new Date(r.approvedAt) : null,
    changedAt: r.changedAt ? new Date(r.changedAt) : null,
    cancellationRequestedAt: r.cancellationRequestedAt ? new Date(r.cancellationRequestedAt) : null,
    withdrawnAt: r.withdrawnAt ? new Date(r.withdrawnAt) : null,
  });
}
const GENERATED_ROWS = LEAVE_REQUESTS.map(withFromTo);


// A request's amount only means something once the office has approved
// it: before that it's just every day in the range, which overcounts
// anyone who doesn't work all of them (PASS doesn't know which days she
// works). The office sets the real figure in the Approve dialog.
function hasConfirmedAmount(row) {
  if (row.status === 'Approved' || row.status === 'Awaiting Cancellation') return true;
  return row.status === 'Cancelled' && row.cancelledFrom !== 'Awaiting Approval';
}

function fmtAmount(row) {
  if (!hasConfirmedAmount(row)) return '—';
  return row.unit === 'hours' ? `${row.amount} hrs` : `${row.amount} ${row.amount === 1 ? 'day' : 'days'}`;
}

// ─── Notes ──────────────────────────────────────────────────────────────────
// A request can collect several notes: the office's note when approving,
// her reason for asking to cancel (AIOP-25140), then the office's reason
// for keeping or cancelling it. The Notes cell shows only the one that
// matters now; the popover lists them all, newest first. Declined and
// Cancelled reasons have no prefix, as the Status pill already says it.

// [{ text, meta, at }] newest first. `text` may be null (no note given).
function requestHistory(row) {
  const entries = [];
  if (row.approvedBy && row.approvedAt) {
    entries.push({ text: (row.originalApprovalNote !== undefined ? row.originalApprovalNote : row.approvalNote) || null, meta: `Approved by ${row.approvedBy} on ${fmtDT(row.approvedAt)}`, at: row.approvedAt });
  }
  if (row.changedAt && row.changedBy) {
    entries.push({ text: row.changeNote || null, meta: `Changed by ${row.changedBy} on ${fmtDT(row.changedAt)}`, at: row.changedAt });
  }
  if (row.cancellationRequestedAt) {
    entries.push({ text: row.cancellationReason || null, meta: `Cancellation requested by employee on ${fmtDT(row.cancellationRequestedAt)}`, at: row.cancellationRequestedAt });
  }
  if (row.cancellationKept && row.status === 'Approved' && row.actionedAt) {
    entries.push({ text: row.keptReason || null, meta: `Holiday kept by ${row.actionedBy} on ${fmtDT(row.actionedAt)}`, at: row.actionedAt });
  }
  if ((row.status === 'Declined' || row.status === 'Cancelled') && row.actionedAt) {
    entries.push({ text: row.reason || null, meta: `${row.status} by ${row.actionedBy} on ${fmtDT(row.actionedAt)}`, at: row.actionedAt });
  }
  return entries.sort((a, b) => b.at.getTime() - a.at.getTime());
}

// The single line shown in the Actions cell, or null for none.
function noteLine(row) {
  switch (row.status) {
    case 'Awaiting Cancellation':
      return row.cancellationReason ? `Employee — ${row.cancellationReason}` : 'Cancellation requested by employee';
    case 'Approved':
      if (row.cancellationKept) return row.keptReason ? `Kept — ${row.keptReason}` : 'Cancellation not approved';
      return row.approvalNote || null;
    case 'Declined':
      return row.reason;
    case 'Cancelled':
      if (row.reason) return row.reason;
      return row.cancelledFrom === 'Awaiting Cancellation' ? "Cancelled at employee's request" : 'Cancelled';
    default:
      return null;
  }
}

function RequestNote({ row }) {
  const line = noteLine(row);
  const history = requestHistory(row);
  // No note to show, but there is history: a clock icon gives the popover
  // something to hover (AIOP-24999, SH 2026-12-01).
  if (!line && !history.length) return null;
  const note = line
    ? <span className="lr-cancelled-note">{line}</span>
    : <span className="lr-history-icon" aria-label="History"><ClockIcon /></span>;
  if (!history.length) return note;
  return (
    <Tooltip
      wrapClassName="lr-cancelled-tooltip-wrap lr-audit-popover"
      text={history.map((e, i) => (
        <div key={i} className="lr-popover-entry">
          {e.text && <div className="lr-popover-reason">{e.text}</div>}
          <div className="lr-popover-meta">{e.meta}</div>
        </div>
      ))}
    >
      {note}
    </Tooltip>
  );
}

// Copy for the shared reason dialog. Decline and Cancel need a reason; Keep
// holiday's is optional (the holiday simply stands).
const ACTION_COPY = {
  decline: { title: 'Decline holiday request', label: 'Decline reason', placeholder: 'Explain why this holiday request is being declined', confirm: 'Confirm decline' },
  cancel: { title: 'Cancel holiday request', label: 'Cancellation reason', placeholder: 'Explain why this holiday request is being cancelled', confirm: 'Confirm cancellation' },
  keep: { title: 'Keep holiday', label: 'Reason (optional)', placeholder: 'Explain why the cancellation isn\'t being approved', confirm: 'Keep holiday' },
  // Cancelling a holiday she asked to cancel: she may already have said
  // why, so the office's reason is optional.
  cancelRequested: { title: 'Cancel holiday request', label: 'Note for the employee (optional)', placeholder: 'Add a note for the employee', confirm: 'Confirm cancellation' },
};
const OPTIONAL_REASON_MODES = new Set(['keep', 'cancelRequested']);

function confirmResetLeaveRequests() {
  if (window.confirm('Reset all holiday requests (here and on the mobile app) to the starting examples?')) resetLeaveRequests();
}

export default function LeaveRequests() {
  const pageRef = useRef(null);
  const [localRows, setLocalRows] = useState(GENERATED_ROWS);
  // Requests from the mobile Holidays prototype — submitted, withdrawn and
  // decided on in either place, updating the other live. Only her requests
  // for the holiday scheme currently selected in the app are shown.
  const linkedRecords = useLeaveRequests();
  const scheme = useDemoScheme();
  // Adrianna's figures, for the approve dialog's entitlement summary
  // (matching what her app shows).
  const entitlement = useEntitlement(scheme, scheme === 'hours' ? 224 : 28);
  const rows = useMemo(
    () => [...localRows, ...linkedRecords.filter(r => r.contract === scheme).map(toLinkedRow)],
    [localRows, linkedRecords, scheme],
  );

  // A decision on a linked row is written to the shared store, which also
  // sends Adrianna a notification in the mobile app; anything else is just
  // this page's own state.
  const updateRow = (row, patch) => {
    if (row.linked) {
      recordOfficeDecision(row.id, { ...patch, actionedAt: patch.actionedAt.toISOString() });
    } else {
      const { approved, kept, note, ...rest } = patch;
      setLocalRows(prev => prev.map(r => r.id === row.id ? withFromTo({
        ...r,
        ...rest,
        ...(approved ? { approvalNote: note || null, approvedBy: rest.actionedBy, approvedAt: rest.actionedAt } : {}),
        ...(kept ? { reason: r.reason, keptReason: rest.reason, cancellationKept: true } : {}),
        ...(rest.status === 'Cancelled' ? { cancelledFrom: r.status } : {}),
        ...(approved ? {
          fromDate: isoToDate(approved.fromDate), toDate: isoToDate(approved.toDate),
          amount: approved.amount, startTime: approved.startTime, endTime: approved.endTime, dayDeductions: approved.dayDeductions,
        } : {}),
      }) : r));
    }
  };

  // Leave Requests tab badge — a live queue-depth count, not a "new since
  // last visit" notification (an earlier version tracked that via
  // localStorage; see [[project_leave_requests_prototype]] memory for why
  // that was the wrong model). A leave request doesn't become less urgent
  // just because someone opened the tab without deciding on it, so this
  // counts everything still awaiting a decision — Awaiting Approval *and* Awaiting
  // Cancellation, both of which need someone to actually act — and reads
  // off the live `rows` state (not the static LEAVE_REQUESTS import) so
  // it decrements the moment a request is approved/cancelled, the same
  // way a real approvals-queue badge would.
  const actionRequiredCount = rows.filter((r) => NEEDS_ACTION.has(r.status)).length;
  const awaitingApprovalCount = rows.filter((r) => r.status === 'Awaiting Approval').length;
  const awaitingCancellationCount = actionRequiredCount - awaitingApprovalCount;
  // Quick filters: 'Awaiting Approval' and/or 'Awaiting Cancellation'. Both
  // on shows either kind.
  const [quickStatuses, setQuickStatuses] = useState(() => new Set());
  const toggleQuickStatus = status => {
    setQuickStatuses(prev => { const next = new Set(prev); next.has(status) ? next.delete(status) : next.add(status); return next; });
    setPage(1);
  };

  // Lists requests whose dates overlap the range. Defaults to the holiday
  // entitlement year (1 Apr – 31 Mar, matching the Add Holiday dialog's
  // "2026 – 2027"); the arrows move by the range's own length.
  const [dateRange, setDateRange] = useState([new Date(2026, 3, 1), new Date(2027, 2, 31)]);
  const [hoverDate, setHoverDate] = useState(null);
  const [startDate, endDate] = dateRange;

  // Prototype only: starts filtered to Adrianna, the employee linked to the
  // mobile Holidays app, so a demo opens on her requests. Clear shows everyone.
  const [employeeFilter, setEmployeeFilter] = useState(() => ({ ...emptyCheckboxFilter(), selected: new Set([DEMO_EMPLOYEE]) }));
    const [statusFilter, setStatusFilter] = useState(emptyCheckboxFilter());

  const [sort, setSort] = useState({ col: null, dir: 'asc' });
  const [openDD, setOpenDD] = useState(null);
  const anchorRefs = useRef({});
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  const [approveRow, setApproveRow] = useState(null);
  // An approved holiday being edited (opens the same dialog as Approve).
  const [editRow, setEditRow] = useState(null);
  // Decline (Awaiting Approval -> Declined, an initial office decision) and Cancel
  // (Approved/Awaiting Cancellation -> Cancelled, calling off something
  // already agreed) share one dialog — same reason-required shape, just a
  // different resulting status/copy — rather than duplicating the whole
  // block. See STATUSES' own comment in data.js for why these are two
  // distinct terminal states, not one.
  const [actionRow, setActionRow] = useState(null);
  const [actionMode, setActionMode] = useState('cancel'); // 'decline' | 'cancel' | 'cancelRequested' | 'keep'
  const [actionReason, setActionReason] = useState('');

  const {
    tableRef, colWidths, resizeColumn,
    widthsDirty, savingWidths, justSavedWidths, saveWidthsError, requestSaveWidths,
    gateStep, passwordInput, setPasswordInput, passwordError, signingIn,
    nameInput, setNameInput, submitPassword, submitName, closeGate,
  } = useSharedColumnWidths({
    rawWidths: RAW_COL_WIDTHS,
    storageKey: 'schedule-leave-requests-col-widths',
    prototypeId: window.location.pathname,
  });

  const openDropdown  = useCallback(id => setOpenDD(prev => prev === id ? null : id), []);
  const closeDropdown = useCallback(() => setOpenDD(null), []);
  const toggleSort    = col => setSort(prev => prev.col === col ? { col, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { col, dir: 'asc' });

  const backwardHighlight = useMemo(() => {
    if (!startDate || endDate || !hoverDate || hoverDate >= startDate) return [];
    const dates = [], cur = new Date(hoverDate);
    while (cur < startDate) { dates.push(new Date(cur)); cur.setDate(cur.getDate() + 1); }
    return [{ 'react-datepicker__day--in-selecting-range': dates }];
  }, [startDate, endDate, hoverDate]);

  const rangeLabel = startDate && endDate
    ? startDate.toDateString() === endDate.toDateString() ? fmtDate(startDate) : `${fmtDate(startDate)} – ${fmtDate(endDate)}`
    : startDate ? fmtDate(startDate) : 'Select dates';

  const navigateRange = dir => {
    if (!startDate || !endDate) return;
    // A range of whole months (like the default holiday year) moves by that
    // many months, so it stays 1 Apr – 31 Mar rather than drifting by a day.
    const endIsMonthEnd = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate() + 1).getDate() === 1;
    if (startDate.getDate() === 1 && endIsMonthEnd) {
      const months = (endDate.getFullYear() - startDate.getFullYear()) * 12 + endDate.getMonth() - startDate.getMonth() + 1;
      const ns = new Date(startDate.getFullYear(), startDate.getMonth() + dir * months, 1);
      setDateRange([ns, new Date(ns.getFullYear(), ns.getMonth() + months, 0)]);
      return;
    }
    const ms = endDate.getTime() - startDate.getTime() + 86400000;
    setDateRange([new Date(startDate.getTime() + dir * ms), new Date(endDate.getTime() + dir * ms)]);
  };

  const clearAllFilters = () => {
    setEmployeeFilter(emptyCheckboxFilter());
    setStatusFilter(emptyCheckboxFilter());
    setQuickStatuses(new Set());
    setSort({ col: null, dir: 'asc' });
    setPage(1);
  };

  const filtered = useMemo(() => {
    let r = rows;
    if (startDate) {
      const rangeEnd = endDate || startDate;
      r = r.filter(rec => rec.fromDate <= rangeEnd && rec.toDate >= startDate);
    }
    if (employeeFilter.selected.size) r = r.filter(rec => employeeFilter.selected.has(rec.employee));
    if (statusFilter.selected.size) r = r.filter(rec => statusFilter.selected.has(rec.status));
    if (quickStatuses.size) r = r.filter(rec => quickStatuses.has(rec.status));
    return r;
  }, [rows, startDate, endDate, employeeFilter, statusFilter, quickStatuses]);

  const sorted = useMemo(() => {
    const r = [...filtered];
    // Default (no explicit column sort): Submitted descending — most
    // recent first, per the explicit spec, unlike every other prototype's
    // own ascending-by-primary-date default.
    if (!sort.col) return r.sort((a, b) => b.submitted.getTime() - a.submitted.getTime());
    return r.sort((a, b) => {
      if (DATE_SORT_COLS.includes(sort.col)) {
        const av = a[sort.col].getTime(), bv = b[sort.col].getTime();
        return sort.dir === 'asc' ? av - bv : bv - av;
      }
      if (NUM_SORT_COLS.includes(sort.col)) {
        // Rows with no confirmed amount (shown as a dash) sort last.
        const av = hasConfirmedAmount(a) ? a[sort.col] : null, bv = hasConfirmedAmount(b) ? b[sort.col] : null;
        if (av === null || bv === null) return (av === null) - (bv === null);
        return sort.dir === 'asc' ? av - bv : bv - av;
      }
      if (STRING_SORT_COLS.includes(sort.col)) {
        return sort.dir === 'asc' ? a[sort.col].localeCompare(b[sort.col]) : b[sort.col].localeCompare(a[sort.col]);
      }
      return 0;
    });
  }, [filtered, sort]);

  const totalRows  = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / rowsPerPage));
  const safePage   = Math.min(page, totalPages);
  const pageRows   = sorted.slice((safePage - 1) * rowsPerPage, safePage * rowsPerPage);
  const showStart  = totalRows === 0 ? 0 : (safePage - 1) * rowsPerPage + 1;
  const showEnd    = Math.min(safePage * rowsPerPage, totalRows);
  const anyFilter  = !!(employeeFilter.selected.size || statusFilter.selected.size || quickStatuses.size);

  // Other employees' holidays that overlap a date range (approved or still
  // pending), for the Approve dialog's clash warning. Skips the request being
  // approved and anyone else with the same name.
  const findClashes = (forRow, start, end) => rows
    .filter(r => r.employee !== forRow.employee
      && (r.status === 'Approved' || r.status === 'Awaiting Approval' || r.status === 'Awaiting Cancellation')
      && r.fromDate <= end && r.toDate >= start)
    .map(r => ({ id: r.id, employee: r.employee, fromDate: r.fromDate, toDate: r.toDate, status: r.status === 'Awaiting Approval' ? 'Pending' : 'Approved', areas: EMPLOYEE_AREAS[r.employee] || [] }))
    .sort((a, b) => a.fromDate - b.fromDate || a.employee.localeCompare(b.employee));

  // ── Approve flow ──────────────────────────────────────────────────────────
  // Clicking Approve does NOT change status immediately — it opens the
  // existing Add-Holiday dialog, pre-populated. The status only becomes
  // Approved once the office user actually completes that dialog's own
  // step-2 Confirm; closing/backing out leaves the request Awaiting Approval.
  // The office may change the dates/times; whatever they confirm is what's
  // booked, and her app shows that it differs from what she asked for.
  const handleApproveConfirm = ({ startDate: s, endDate: e, startTime: st, endTime: et, daysDeducted, dayDeductions, note }) => {
    updateRow(approveRow, {
      status: 'Approved', actionedBy: CURRENT_OFFICE_USER, actionedAt: new Date(), note,
      approved: { fromDate: dateToIso(s), ...storedEnd(s, e, et), startTime: dateToHhmm(st), amount: daysDeducted, dayDeductions },
    });
    setApproveRow(null);
  };

  // ── Edit flow ─────────────────────────────────────────────────────────────
  // Editing an approved holiday stands in for changing its absence from the
  // Absences page or a timesheet (AIOP-25143). Her app is only told when the
  // dates, times or amount taken actually change.
  const handleEditConfirm = ({ startDate: s, endDate: e, startTime: st, endTime: et, daysDeducted, dayDeductions, note }) => {
    const approved = { fromDate: dateToIso(s), ...storedEnd(s, e, et), startTime: dateToHhmm(st), amount: daysDeducted, dayDeductions };
    if (editRow.linked) {
      recordApprovedChange(editRow.id, { approved, note, actionedBy: CURRENT_OFFICE_USER, actionedAt: new Date().toISOString() });
    } else {
      setLocalRows(prev => prev.map(r => r.id === editRow.id ? withFromTo({
        ...r,
        fromDate: isoToDate(approved.fromDate), toDate: isoToDate(approved.toDate),
        startTime: approved.startTime, endTime: approved.endTime, amount: approved.amount, dayDeductions: approved.dayDeductions,
        approvalNote: note || null,
        originalApprovalNote: r.originalApprovalNote !== undefined ? r.originalApprovalNote : r.approvalNote ?? null,
        changeNote: (note || null) !== (r.approvalNote || null) ? (note || null) : null,
        changedBy: CURRENT_OFFICE_USER, changedAt: new Date(),
      }) : r));
    }
    setEditRow(null);
  };

  // ── Decline / Cancel flow ───────────────────────────────────────────────────
  // Decline is the office's own initial rejection of a still-undecided
  // request; Cancel calls off something already Approved (reached via
  // Awaiting Cancellation, the care-worker-initiated withdrawal of an
  // already-approved holiday). Both require a reason. "Keep holiday" turns
  // down her cancellation request: the holiday stands and goes back to
  // Approved, with an optional reason.
  const openActionDialog = (row, mode) => { setActionRow(row); setActionMode(mode); setActionReason(''); };
  const closeActionDialog = () => { setActionRow(null); setActionReason(''); };
  const handleActionConfirm = () => {
    const reason = actionReason.trim();
    if (actionMode === 'keep') {
      updateRow(actionRow, { status: 'Approved', reason: reason || null, kept: true, actionedBy: CURRENT_OFFICE_USER, actionedAt: new Date() });
      closeActionDialog();
      return;
    }
    if (!reason && !OPTIONAL_REASON_MODES.has(actionMode)) return;
    const nextStatus = actionMode === 'decline' ? 'Declined' : 'Cancelled';
    updateRow(actionRow, { status: nextStatus, reason: reason || null, actionedBy: CURRENT_OFFICE_USER, actionedAt: new Date() });
    closeActionDialog();
  };

  return (
    <>
      <DevToolbar>
        <DevEdit containerRef={pageRef} prototypeId={window.location.pathname} />
        <DevMode containerRef={pageRef} />
        <DevComments containerRef={pageRef} prototypeId={window.location.pathname} />
        <WireframeToggle />
        <AuditCapture containerRef={pageRef} />
        <SplitViewToggle
          otherUrl="../../mobile/holidays/?screen=holidays"
          selfLabel="Holiday Requests (web)"
          otherLabel="Holidays (mobile app)"
          defaultSelfShare={0.65}
          defaultOpen
          controls={<>
            <span>Employee holiday scheme</span>
            <SegmentedToggle value={scheme} onChange={setDemoScheme} options={[{ value: 'days', label: 'Days scheme' }, { value: 'hours', label: 'Hours scheme' }]} />
            <button type="button" className="split-view-toolbar-btn" onClick={confirmResetLeaveRequests}>Reset demo data</button>
          </>}
        />
      </DevToolbar>
      <div className="schedule-page" ref={pageRef}>
      <a href="../../" className="back-link"><BackIcon /> Prototypes</a>
      <SideNav activeItem="schedule" />
      <div className="page-body">
      <TopNav userName={CURRENT_OFFICE_USER} />
      <ScheduleNav active="leave-requests" tabBadges={{ 'leave-requests': actionRequiredCount }} />
      <main className="lr-content">

        <div className="lr-page-header">
          <h1>Holiday Requests</h1>
          <div className="lr-date-nav">
            <button className="lr-nav-arrow" onClick={() => navigateRange(-1)}><ChevronLeft /></button>
            <DatePicker
              selectsRange startDate={startDate} endDate={endDate}
              onChange={update => {
                const [ns, ne] = update;
                if (startDate && !endDate && ns && !ne && ns < startDate) setDateRange([ns, startDate]);
                else setDateRange(update);
              }}
              customInput={<DateRangeInput label={rangeLabel} />}
              calendarStartDay={1} formatWeekDay={d => d.slice(0, 1)}
              highlightDates={backwardHighlight}
              renderDayContents={(day, date) => (
                <span onMouseEnter={() => { if (startDate && !endDate) setHoverDate(date); }} onMouseLeave={() => setHoverDate(null)}>{day}</span>
              )}
              popperPlacement="bottom" portalId="lr-datepicker-portal"
            />
            <button className="lr-nav-arrow" onClick={() => navigateRange(1)}><ChevronRight /></button>
          </div>
        </div>

        <div className="lr-sub-row">
          <div className="lr-sub-row-left">
            {/* Each looks like its status pill in the table, with a count. */}
            {[
              { status: 'Awaiting Approval', count: awaitingApprovalCount },
              { status: 'Awaiting Cancellation', count: awaitingCancellationCount },
            ].map(({ status, count }) => (
              <button
                key={status}
                type="button"
                className={`status-pill ${statusClass(status)} lr-quick-filter${quickStatuses.has(status) ? ' active' : ''}`}
                aria-pressed={quickStatuses.has(status)}
                onClick={() => toggleQuickStatus(status)}
              >
                {status}
                <span className="lr-quick-count">{count}</span>
              </button>
            ))}
            {(widthsDirty || justSavedWidths) && (
              <div className="col-widths-save">
                <button className="col-widths-save-btn" disabled={savingWidths || !widthsDirty} onClick={requestSaveWidths}>
                  {savingWidths ? 'Saving…' : (justSavedWidths && !widthsDirty) ? 'Saved ✓' : 'Save column widths'}
                </button>
                {saveWidthsError && <span className="col-widths-save-error">{saveWidthsError}</span>}
              </div>
            )}
          </div>
          {anyFilter && <button className="clear-btn" onClick={clearAllFilters}><CloseIcon /> Clear</button>}
          <span className="count-label">Showing: {showStart} – {showEnd} of {totalRows}</span>
          <button className="lr-nav-arrow pag-inline" disabled={safePage <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}><ChevronLeft /></button>
          <button className="lr-nav-arrow pag-inline" disabled={safePage >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}><ChevronRight /></button>
        </div>

        <div className="table-wrap">
          <table className="data-table resizable-table" ref={tableRef}>
            <colgroup>
              {colWidths.map((w, i) => <col key={i} style={{ width: `${w}%` }} />)}
            </colgroup>
            <thead>
              <tr>
                {/* Employee — checkbox filter, name sort (no separate sort icon) */}
                <th>
                  <ColLabel>Employee</ColLabel>
                  <button ref={el => anchorRefs.current['employee'] = el}
                    className={`col-icon-btn ${employeeFilter.selected.size ? 'col-icon-btn--active' : ''}`}
                    data-devmode-passthrough="true"
                    onClick={() => openDropdown('employee')}>
                    <FilterIcon active={employeeFilter.selected.size > 0} />
                  </button>
                  <FilterDropdown items={FILTER_EMPLOYEES} selected={employeeFilter.selected}
                    onApply={(sel, sortDir, nameField) => { setEmployeeFilter({ selected: sel, sortDir, nameField }); setPage(1); }}
                    onClear={() => { setEmployeeFilter(emptyCheckboxFilter()); setPage(1); }}
                    hasNameSort
                    isOpen={openDD === 'employee'} onClose={closeDropdown} anchorEl={anchorRefs.current['employee']}
                  />
                  <ColResizeHandle onDrag={dx => resizeColumn(0, dx)} />
                </th>

                {/* From — sort only (by the start) */}
                <th className={sort.col === 'fromAt' ? 'sorted' : ''}>
                  <ColLabel>From</ColLabel>
                  <button className="col-icon-btn" onClick={() => toggleSort('fromAt')}><SortIcon dir={sort.col === 'fromAt' ? sort.dir : null} /></button>
                  <ColResizeHandle onDrag={dx => resizeColumn(1, dx)} />
                </th>

                {/* To — sort only (by the end) */}
                <th className={sort.col === 'toAt' ? 'sorted' : ''}>
                  <ColLabel>To</ColLabel>
                  <button className="col-icon-btn" onClick={() => toggleSort('toAt')}><SortIcon dir={sort.col === 'toAt' ? sort.dir : null} /></button>
                  <ColResizeHandle onDrag={dx => resizeColumn(2, dx)} />
                </th>

                {/* Amount — sort only, numeric. Mixed units (days vs
                    hours, see fmtAmount) sort on the raw number regardless —
                    same as any table sorting mixed units, not a bug to fix. */}
                <th className={`th-num ${sort.col === 'amount' ? 'sorted' : ''}`}>
                  <ColLabel>Amount</ColLabel>
                  <button className="col-icon-btn" onClick={() => toggleSort('amount')}><SortIcon dir={sort.col === 'amount' ? sort.dir : null} /></button>
                  <ColResizeHandle onDrag={dx => resizeColumn(3, dx)} />
                </th>

                {/* Status — checkbox filter AND a real sort icon */}
                <th className={sort.col === 'status' ? 'sorted' : ''}>
                  <ColLabel>Status</ColLabel>
                  <button ref={el => anchorRefs.current['status'] = el}
                    className={`col-icon-btn ${statusFilter.selected.size ? 'col-icon-btn--active' : ''}`}
                    data-devmode-passthrough="true"
                    onClick={() => openDropdown('status')}>
                    <FilterIcon active={statusFilter.selected.size > 0} />
                  </button>
                  <button className="col-icon-btn" onClick={() => toggleSort('status')}>
                    <SortIcon dir={sort.col === 'status' ? sort.dir : null} />
                  </button>
                  <FilterDropdown items={STATUSES} selected={statusFilter.selected}
                    onApply={(sel, sortDir, nameField) => { setStatusFilter({ selected: sel, sortDir, nameField }); setPage(1); }}
                    onClear={() => { setStatusFilter(emptyCheckboxFilter()); setPage(1); }}
                    isOpen={openDD === 'status'} onClose={closeDropdown} anchorEl={anchorRefs.current['status']}
                  />
                  <ColResizeHandle onDrag={dx => resizeColumn(4, dx)} />
                </th>

                {/* Submitted — sort only; default table order (no col sort) is this column, descending */}
                <th className={sort.col === 'submitted' ? 'sorted' : ''}>
                  <ColLabel>Submitted</ColLabel>
                  <button className="col-icon-btn" onClick={() => toggleSort('submitted')}><SortIcon dir={sort.col === 'submitted' ? sort.dir : null} /></button>
                  <ColResizeHandle onDrag={dx => resizeColumn(5, dx)} />
                </th>

                <th>
                  <ColLabel>Notes</ColLabel>
                  <ColResizeHandle onDrag={dx => resizeColumn(6, dx)} />
                </th>

                <th><span>Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map(row => (
                <tr key={row.id}>
                  <td className="td-name">{row.employee}</td>
                  <td className="nowrap">{fmtDTShort(row.fromAt)}</td>
                  <td className="nowrap">{fmtDTShort(row.toAt)}</td>
                  <td className="td-num">{fmtAmount(row)}</td>
                  <td><span className={`status-pill ${statusClass(row.status)}`}>{row.status}</span></td>
                  <td className="nowrap">{fmtDTShort(row.submitted)}</td>
                  {/* One line: the note that matters for the row's status
                      now. Hover for every note on the request (approval,
                      her cancellation reason, the office's decision). */}
                  <td>
                    {row.status === 'Withdrawn' ? (
                      <span className="lr-cancelled-note">
                        Withdrawn by employee{row.withdrawnAt ? ` on ${fmtD(row.withdrawnAt)}` : ''}
                      </span>
                    ) : <RequestNote row={row} />}
                  </td>
                  <td>
                    {row.status === 'Awaiting Approval' && (
                      <span className="lr-actions">
                        {/* All three Awaiting Approval outcomes live in one kebab menu —
                            a lone visible "Approve" text link next to the "⋮"
                            read oddly as two different action styles sitting
                            side by side, so it moved in alongside Decline/
                            Cancel rather than staying split out. */}
                        <RowActionsMenu
                          items={[
                            { label: 'Approve', onClick: () => setApproveRow(row) },
                            { label: 'Decline', onClick: () => openActionDialog(row, 'decline') },
                            { label: 'Cancel', onClick: () => openActionDialog(row, 'cancel') },
                          ]}
                        />
                      </span>
                    )}
                    {row.status === 'Approved' && (
                      <span className="lr-actions">
                        <RowActionsMenu
                          items={[
                            { label: 'Edit', onClick: () => setEditRow(row), ...verifiedLock(row) },
                            { label: 'Cancel', onClick: () => openActionDialog(row, 'cancel'), ...verifiedLock(row) },
                          ]}
                        />
                      </span>
                    )}
                    {row.status === 'Awaiting Cancellation' && (
                      <span className="lr-actions">
                        <RowActionsMenu
                          items={[
                            { label: 'Cancel', onClick: () => openActionDialog(row, 'cancelRequested'), ...verifiedLock(row) },
                            { label: 'Keep holiday', onClick: () => openActionDialog(row, 'keep') },
                          ]}
                        />
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {totalRows === 0 && (
                <tr><td colSpan={9} className="table-empty">No holiday requests match the current filters</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={safePage} totalPages={totalPages} rowsPerPage={rowsPerPage}
          showStart={showStart} showEnd={showEnd} totalRows={totalRows}
          onPageChange={setPage}
          onRowsPerPageChange={n => { setRowsPerPage(n); setPage(1); }}
        />
      </main>
      </div>
      </div>

      {approveRow && (() => {
        // A missing time is the start or end of that day, so an all-day
        // request covers every visit on those days. The end of the last day
        // opens as 00:00 on the following day (see dialogEnd).
        const startTime = hhmmToDate(approveRow.startTime || '00:00');
        const { endDate, endTime } = dialogEnd(approveRow);
        return (
          <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setApproveRow(null) }}>
            <HolidayAbsenceDialog
              employee={{ value: approveRow.employee, label: approveRow.employee }}
              absenceType={{ value: 'holiday', label: 'Holiday' }}
              employeeLocked
              absenceTypeLocked
              startDate={approveRow.fromDate}
              endDate={endDate}
              startTime={startTime}
              endTime={endTime}
              showDayBreakdown
              defaultVisitsOption="unassign"
              primaryLabel="Approve holiday"
              confirmLabel="Approve holiday"
              unit={approveRow.unit}
              proRata={approveRow.unit === 'hours'}
              findClashes={(start, end) => findClashes(approveRow, start, end)}
              areas={EMPLOYEE_AREAS[approveRow.employee] || []}
              noteField={{ label: 'Note for the employee (optional)', placeholder: 'e.g. why the dates or amount differ from the request' }}
              entitlement={approveRow.linked
                ? { total: entitlement.total, alreadyBooked: entitlement.booked + entitlement.taken }
                : { total: approveRow.unit === 'hours' ? 224 : 28, alreadyBooked: 0 }}
              onClose={() => setApproveRow(null)}
              onConfirm={handleApproveConfirm}
            />
          </div>
        );
      })()}

      {editRow && (() => {
        const startTime = hhmmToDate(editRow.startTime || '00:00');
        const { endDate, endTime } = dialogEnd(editRow);
        return (
          <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setEditRow(null) }}>
            <HolidayAbsenceDialog
              employee={{ value: editRow.employee, label: editRow.employee }}
              absenceType={{ value: 'holiday', label: 'Holiday' }}
              employeeLocked
              absenceTypeLocked
              startDate={editRow.fromDate}
              endDate={endDate}
              startTime={startTime}
              endTime={endTime}
              showDayBreakdown
              dayDeductions={editRow.dayDeductions}
              defaultVisitsOption="unassign"
              primaryLabel="Save changes"
              confirmLabel="Save changes"
              unit={editRow.unit}
              proRata={editRow.unit === 'hours'}
              noteField={{ label: 'Note for the employee (optional)', placeholder: 'e.g. why the dates or amount have changed', initial: editRow.approvalNote || '' }}
              entitlement={editRow.linked
                ? { total: entitlement.total, alreadyBooked: Math.max(0, entitlement.booked + entitlement.taken - editRow.amount) }
                : { total: editRow.unit === 'hours' ? 224 : 28, alreadyBooked: 0 }}
              onClose={() => setEditRow(null)}
              onConfirm={handleEditConfirm}
            />
          </div>
        );
      })()}

      {actionRow && (
        <Modal title={ACTION_COPY[actionMode].title} onClose={closeActionDialog}>
          <div className="lr-cancel-summary">
            <div><span className="lr-cancel-label">From</span><span>{fmtDTShort(actionRow.fromAt)}</span></div>
            <div><span className="lr-cancel-label">To</span><span>{fmtDTShort(actionRow.toAt)}</span></div>
            {hasConfirmedAmount(actionRow) && (
              <div><span className="lr-cancel-label">{actionRow.unit === 'hours' ? 'Hours booked' : 'Days booked'}</span><span>{actionRow.amount}</span></div>
            )}
            {actionRow.status === 'Awaiting Cancellation' && (
              <div><span className="lr-cancel-label">Employee's reason</span><span>{actionRow.cancellationReason || 'None given'}</span></div>
            )}
          </div>
          <div className="field">
            <label htmlFor="action-reason">{ACTION_COPY[actionMode].label}</label>
            <textarea
              id="action-reason"
              value={actionReason}
              onChange={e => setActionReason(e.target.value)}
              rows={3}
              placeholder={ACTION_COPY[actionMode].placeholder}
            />
          </div>
          <div className="btn-row">
            <button className="round-btn tertiary-btn" onClick={closeActionDialog}>Cancel</button>
            <button className="round-btn primary-btn" disabled={!OPTIONAL_REASON_MODES.has(actionMode) && !actionReason.trim()} onClick={handleActionConfirm}>
              {ACTION_COPY[actionMode].confirm}
            </button>
          </div>
        </Modal>
      )}

      {gateStep && (
        <AuthGate
          step={gateStep}
          passwordTitle="Enter password to save column widths"
          password={passwordInput} setPassword={setPasswordInput}
          passwordError={passwordError} signingIn={signingIn}
          onSubmitPassword={submitPassword}
          name={nameInput} setName={setNameInput}
          onSubmitName={submitName}
          onClose={closeGate}
        />
      )}
    </>
  );
}
