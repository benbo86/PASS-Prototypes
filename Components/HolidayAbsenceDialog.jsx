import { useState, useEffect, forwardRef } from 'react'
import Select, { components } from 'react-select'
import DatePicker from 'react-datepicker'
import TimeSelect, { makeTimeOptions } from './TimeSelect'

// Extracted from holiday-absences/assign-visits-on-holiday/src/HolidayAbsenceDialog.jsx
// (now that prototype's src/AddHolidayOrAbsencePage.jsx) so it can be reused
// and pre-populated from other flows (e.g. schedule/leave-requests' Approve
// action) — the original was a standalone demo with zero props and no real
// close/confirm callbacks. All props default to that original's own
// hardcoded values, so a caller that renders this with no props at all gets
// byte-for-byte the same look/behaviour as before this extraction.
//
// Renders only the modal box itself (`.modal.modal-add-absence`) — no
// scrim/overlay/page chrome — so callers decide how to frame it: a full-page
// `.modal-page-wrap` for a bare demo page, or a `.modal-overlay` scrim over
// real page content elsewhere.

const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <polygon fill="currentColor" stroke="currentColor" strokeLinejoin="round"
      points="18 7.2 16.8 6 12 10.8 7.2 6 6 7.2 10.8 12 6 16.8 7.2 18 12 13.2 16.8 18 18 16.8 13.2 12" />
  </svg>
)

const CalendarIcon = () => (
  <svg width="24" height="24" viewBox="0 0 25 25" xmlns="http://www.w3.org/2000/svg">
    <g transform="translate(0.9024, 0.7143)" fillRule="nonzero">
      <path fill="currentColor" d="M8.4375,13.5 L6.5625,13.5 C6.253125,13.5 6,13.246875 6,12.9375 L6,11.0625
        C6,10.753125 6.253125,10.5 6.5625,10.5 L8.4375,10.5 C8.746875,10.5 9,10.753125 9,11.0625 L9,12.9375
        C9,13.246875 8.746875,13.5 8.4375,13.5 Z M13.5,12.9375 L13.5,11.0625 C13.5,10.753125 13.246875,10.5
        12.9375,10.5 L11.0625,10.5 C10.753125,10.5 10.5,10.753125 10.5,11.0625 L10.5,12.9375
        C10.5,13.246875 10.753125,13.5 11.0625,13.5 L12.9375,13.5 C13.246875,13.5 13.5,13.246875
        13.5,12.9375 Z M18,12.9375 L18,11.0625 C18,10.753125 17.746875,10.5 17.4375,10.5 L15.5625,10.5
        C15.253125,10.5 15,10.753125 15,11.0625 L15,12.9375 C15,13.246875 15.253125,13.5 15.5625,13.5
        L17.4375,13.5 C17.746875,13.5 18,13.246875 18,12.9375 Z M13.5,17.4375 L13.5,15.5625
        C13.5,15.253125 13.246875,15 12.9375,15 L11.0625,15 C10.753125,15 10.5,15.253125 10.5,15.5625
        L10.5,17.4375 C10.5,17.746875 10.753125,18 11.0625,18 L12.9375,18 C13.246875,18 13.5,17.746875
        13.5,17.4375 Z M9,17.4375 L9,15.5625 C9,15.253125 8.746875,15 8.4375,15 L6.5625,15
        C6.253125,15 6,15.253125 6,15.5625 L6,17.4375 C6,17.746875 6.253125,18 6.5625,18 L8.4375,18
        C8.746875,18 9,17.746875 9,17.4375 Z M18,17.4375 L18,15.5625 C18,15.253125 17.746875,15
        17.4375,15 L15.5625,15 C15.253125,15 15,15.253125 15,15.5625 L15,17.4375
        C15,17.746875 15.253125,18 15.5625,18 L17.4375,18 C17.746875,18 18,17.746875 18,17.4375 Z
        M22.5,5.25 L22.5,21.75 C22.5,22.9921875 21.4921875,24 20.25,24 L3.75,24
        C2.5078125,24 1.5,22.9921875 1.5,21.75 L1.5,5.25 C1.5,4.0078125 2.5078125,3 3.75,3 L6,3
        L6,0.5625 C6,0.253125 6.253125,0 6.5625,0 L8.4375,0 C8.746875,0 9,0.253125 9,0.5625 L9,3
        L15,3 L15,0.5625 C15,0.253125 15.253125,0 15.5625,0 L17.4375,0 C17.746875,0 18,0.253125
        18,0.5625 L18,3 L20.25,3 C21.4921875,3 22.5,4.0078125 22.5,5.25 Z M20.25,21.46875
        L20.25,7.5 L3.75,7.5 L3.75,21.46875 C3.75,21.6234375 3.8765625,21.75 4.03125,21.75
        L19.96875,21.75 C20.1234375,21.75 20.25,21.6234375 20.25,21.46875 Z" />
    </g>
  </svg>
)

const WarningIcon = () => (
  <svg className="warning-icon" width="24" height="24" viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path fill="currentColor" d="M10.27,3.99 C11.04,2.66 12.96,2.66 13.73,3.99 L21.26,17
      C22.03,18.33 21.07,20 19.53,20 L4.47,20 C2.93,20 1.97,18.33 2.74,17 Z M12,15
      C11.45,15 11,15.45 11,16 C11,16.55 11.45,17 12,17 C12.55,17 13,16.55 13,16
      C13,15.45 12.55,15 12,15 Z M12,7 C11.45,7 11,7.45 11,8 L11,12 C11,12.55 11.45,13
      12,13 C12.55,13 13,12.55 13,12 L13,8 C13,7.45 12.55,7 12,7 Z" />
  </svg>
)

const DropdownIndicator = (props) => (
  <components.DropdownIndicator {...props}>
    <svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <polygon fill="currentColor" points="16.6 8.6 12 13.2 7.4 8.6 6 10 12 16 18 10" />
    </svg>
  </components.DropdownIndicator>
)

const DateInput = forwardRef(({ value, onClick }, ref) => (
  <div className="input-wrap">
    <input ref={ref} type="text" value={value || ''} onClick={onClick} onChange={() => {}} readOnly />
    <span className="input-icon" onClick={onClick}><CalendarIcon /></span>
  </div>
))
DateInput.displayName = 'DateInput'

// Both time fields list every 5 minutes, starting at 00:00.
const TIME_OPTIONS = makeTimeOptions(5)

const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

const SELECT_STYLES = {
  control: (base, { isFocused, isDisabled }) => ({
    ...base,
    border: `1.5px solid ${isFocused ? '#9a26d6' : '#cac6d7'}`,
    // A locked field (see employeeLocked/absenceTypeLocked) reads as fixed,
    // not broken: same text, lavender fill, no chevron, no pointer.
    backgroundColor: isDisabled ? 'var(--ui-purple-7-lightest-lavendar)' : base.backgroundColor,
    borderRadius: 8,
    boxShadow: 'none',
    fontFamily: 'inherit',
    fontSize: 16,
    fontWeight: 500,
    cursor: isDisabled ? 'default' : 'pointer',
    '&:hover': { borderColor: isFocused ? '#9a26d6' : '#cac6d7' },
  }),
  valueContainer: (base) => ({ ...base, padding: '10px 14px' }),
  singleValue: (base) => ({ ...base, color: '#333', margin: 0 }),
  placeholder: (base) => ({ ...base, color: '#333' }),
  input: (base) => ({ ...base, margin: 0, padding: 0, color: '#333' }),
  indicatorSeparator: () => ({ display: 'none' }),
  dropdownIndicator: (base) => ({
    ...base,
    color: '#968caf',
    padding: '8px 10px 8px 0',
    '&:hover': { color: '#968caf' },
  }),
  menu: (base) => ({
    ...base,
    borderRadius: 8,
    border: '1.5px solid #cac6d7',
    boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
    overflow: 'hidden',
    marginTop: 4,
  }),
  menuList: (base) => ({ ...base, padding: 0 }),
  option: (base, { isSelected, isFocused }) => ({
    ...base,
    fontSize: 16,
    fontWeight: 500,
    color: isSelected ? '#fff' : '#333',
    backgroundColor: isSelected ? '#9a26d6' : isFocused ? '#f3f4f6' : '#fff',
    cursor: 'pointer',
    '&:active': { backgroundColor: '#8421b8' },
  }),
}

export const EMPLOYEES = [
  { value: 'amirah', label: 'Amirah Marsden' },
  { value: 'sarah',  label: 'Sarah Mitchell' },
  { value: 'james',  label: 'James Okafor' },
]

export const ABSENCE_TYPES = [
  { value: 'holiday',   label: 'Holiday' },
  { value: 'sickness',  label: 'Sickness' },
  { value: 'other',     label: 'Other' },
]

// ── "Days deducted from entitlement" breakdown — opt-in via showDayBreakdown,
// off by default so schedule/leave-requests' existing usage (no prop passed)
// is completely unaffected. Deliberately has no defaulting logic tied to an
// employee's contract availability — availability is only ever a scheduling
// visibility aid (not enforced, not necessarily accurate, never something
// anyone's been asked to maintain for pay purposes), so basing a pay default
// on it risks implying a link between the two that doesn't really exist.
// Every day in the range starts blank, as the live dialog's single total
// field does: the person adding the holiday enters each day's amount (a half
// day, or 0 for a day not worked at all), and can't continue until every day
// has one. A per-day
// number — rather than a plain tick — is what lets a half day still produce
// its own dated record at the correct fractional amount, instead of forcing
// a manual override of the total that would have nowhere to say which date
// it applies to (the whole reason this is per-day in the first place).
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function roundDeduction(value) {
  if (Number.isNaN(value)) return 0
  // Rounds off float drift (e.g. 0.1 + 0.2) rather than letting it surface
  // in the total — this field is 2-decimal-place input, not arbitrary
  // precision. No min/max clamp — any number is accepted, per-day.
  return Math.round(value * 100) / 100
}

function eachDateInRange(start, end) {
  const days = []
  const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate())
  const last = new Date(end.getFullYear(), end.getMonth(), end.getDate())
  while (cur <= last) {
    days.push(new Date(cur))
    cur.setDate(cur.getDate() + 1)
  }
  return days
}

// 'YYYY-MM-DD' for a local date, the key of the `dayDeductions` map.
function dateKey(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

// deduction is null until entered, unless `known` (a { 'YYYY-MM-DD': amount }
// map, as when editing an approved holiday) already has the day.
function buildDayPlan(startDate, endDate, known = null) {
  return eachDateInRange(startDate, endDate).map((date) => ({
    date,
    weekday: WEEKDAYS[date.getDay()],
    deduction: known?.[dateKey(date)] ?? null,
  }))
}

function fmtDay(date) {
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
}

// "02 Nov" or "02 Nov – 06 Nov"
function fmtClashDates(from, to) {
  return from.getTime() === to.getTime() ? fmtDay(from) : `${fmtDay(from)} – ${fmtDay(to)}`
}

export default function HolidayAbsenceDialog({
  employee: employeeProp,
  absenceType: absenceTypeProp,
  startDate: startDateProp,
  endDate: endDateProp,
  startTime: startTimeProp,
  endTime: endTimeProp,
  daysDeducted = 1,
  deductedLabel = 'Days deducted',
  showVisitsStep = true,
  showDayBreakdown = false,
  // Each day's amount, { 'YYYY-MM-DD': amount }, to start from when editing
  // a holiday that's already been approved. Days in it keep their amount
  // when the dates change; new days start blank.
  dayDeductions = null,
  // Fix the field to its passed-in value. Used when approving an employee's
  // leave request (schedule/leave-requests): the request is that employee's
  // and is always a holiday, so approving it as someone else, or as
  // sickness/other, would leave her app saying "Approved" while her
  // entitlement and pay disagree. The standalone add flow leaves both open.
  employeeLocked = false,
  absenceTypeLocked = false,
  // Day-breakdown options, used when approving a holiday request:
  //   unit: 'days' or 'hours' — the employee's holiday scheme; relabels the
  //     breakdown and entitlement summary.
  //   entitlement: { total, alreadyBooked } for the summary lines; this
  //     holiday is added on top of alreadyBooked.
  // Which visits option ('unassign' or 'keep') starts selected on the
  // visits step.
  defaultVisitsOption = 'keep',
  // Button wording, e.g. "Approve holiday" when approving a request.
  primaryLabel = 'Add absence',
  confirmLabel = 'Confirm',
  unit = 'days',
  entitlement = { total: 28, alreadyBooked: 0 },
  // Accrual (pro-rata) schemes: entitlement is what's accrued so far, and
  // the office may book ahead of it, so going over is a flag, not a block.
  proRata = false,
  // Optional free-text note, e.g. approving a request with a message for
  // the employee: { label, placeholder, initial? }. `initial` starts the box
  // with the existing note when editing. Returned as `note` on confirm.
  noteField = null,
  // Clash check, run when Approve is clicked (AIOP-25143 thread, 3 Nov):
  //   findClashes(startDate, endDate) -> other employees' requests that
  //     overlap, each { employee, fromDate, toDate, status, areas }.
  //   areas: the person's own area tags. Relevant clashes are those sharing
  //     any area; with no tags it's everyone.
  // If anyone relevant is off, nothing is saved: a warning shows in this
  // dialog, the dates stay editable, and the button becomes "Approve anyway".
  // Changing the dates clears it and the next click checks again.
  findClashes = null,
  areas = [],
  onClose,
  onConfirm,
}) {
  const [step,        setStep]        = useState(1)
  const [employee,    setEmployee]    = useState(employeeProp || EMPLOYEES[0])
  const [absenceType, setAbsenceType] = useState(absenceTypeProp || ABSENCE_TYPES[0])
  const [startDate,   setStartDate]   = useState(startDateProp || new Date(2026, 3, 30))
  const [endDate,     setEndDate]     = useState(endDateProp || new Date(2026, 4, 1))
  const [startTime,   setStartTime]   = useState(startTimeProp || new Date(2026, 0, 1, 0, 0))
  const [endTime,     setEndTime]     = useState(endTimeProp || new Date(2026, 0, 1, 0, 0))
  // True once choosing 00:00 as the End time has moved the End date on, so
  // choosing it again doesn't move it a second time.
  const [endMovedForMidnight, setEndMovedForMidnight] = useState(() => !!endTimeProp && endTimeProp.getHours() === 0 && endTimeProp.getMinutes() === 0)
  const [option,      setOption]      = useState(defaultVisitsOption)
  const [note,        setNote]        = useState(noteField?.initial || '')
  const [clashShown,  setClashShown]  = useState(false)
  useEffect(() => { setClashShown(false) }, [startDate, endDate])

  // An End time of 00:00 is the end of the day before, so the End date being
  // later than the Start date doesn't add a day: nothing is booked on it.
  // The day breakdown and clash check stop at the last day that has time in it.
  const dayOnly = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const endsAtMidnight = endTime.getHours() === 0 && endTime.getMinutes() === 0
  const lastDay = endsAtMidnight && dayOnly(endDate) > dayOnly(startDate) ? addDays(dayOnly(endDate), -1) : endDate

  // Recomputed whenever the date range changes — every day starts blank,
  // with no per-employee difference (see the module comment above for why).
  // A fresh date range always starts from that default rather than carrying
  // forward manual adjustments made against a different range. Exclude
  // weekends resets alongside it — it's a one-off bulk action against
  // whatever's currently in the table, not a sticky setting, so a new range
  // shouldn't silently claim to still be "excluding weekends" against days
  // it's never actually been applied to.
  const [dayPlan, setDayPlan] = useState(() => (showDayBreakdown ? buildDayPlan(startDate, lastDay, dayDeductions) : []))
  const [excludeWeekends, setExcludeWeekends] = useState(false)
  useEffect(() => {
    if (!showDayBreakdown) return
    setDayPlan(buildDayPlan(startDate, lastDay, dayDeductions))
    setExcludeWeekends(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showDayBreakdown, startDate, lastDay.getTime()])

  const updateDayDeduction = (idx, rawValue) => {
    const value = rawValue === '' ? null : roundDeduction(parseFloat(rawValue))
    setDayPlan((prev) => prev.map((d, i) => (i === idx ? { ...d, deduction: value } : d)))
  }

  // A bulk action, not a persistent filter — toggling it off clears every
  // weekend row back to blank regardless of what it held before, same as
  // toggling it on zeroes every weekend row regardless of any prior manual
  // edit. Simpler and more predictable than trying to remember/protect
  // hand-edited weekend values across the toggle.
  const toggleExcludeWeekends = () => {
    const next = !excludeWeekends
    setExcludeWeekends(next)
    setDayPlan((prev) => prev.map((d) => (
      d.weekday === 'Sat' || d.weekday === 'Sun'
        ? { ...d, deduction: next ? 0 : null }
        : d
    )))
  }

  const computedDaysDeducted = dayPlan.reduce((sum, d) => sum + (d.deduction ?? 0), 0)
  const hasBlankDay = showDayBreakdown && dayPlan.some((d) => d.deduction === null)
  const effectiveDaysDeducted = showDayBreakdown ? computedDaysDeducted : daysDeducted
  // Each day's amount, handed back on confirm so it can be edited later.
  const dayAmounts = showDayBreakdown ? Object.fromEntries(dayPlan.map((d) => [dateKey(d.date), d.deduction ?? 0])) : null
  const unitWord = unit === 'hours' ? 'Hours' : 'Days'
  const unitShort = unit === 'hours' ? 'hrs' : 'days'
  // The summary shows the balance before this booking, so it doesn't move
  // as the days deducted are edited. Going over is caught separately below.
  const balance = entitlement.total - entitlement.alreadyBooked
  const remaining = Math.max(0, balance)
  const isOverEntitlement = showDayBreakdown && computedDaysDeducted > remaining + 1e-9
  // Pro-rata: the same check only warns, and Remaining may show negative.
  const blocksApproval = isOverEntitlement && !proRata
  const overBy = Math.round((computedDaysDeducted - Math.max(0, balance)) * 100) / 100

  // Skips straight to confirming when the visits-affected warning/choice
  // (step 2) doesn't apply to the calling flow — e.g. a leave request being
  // approved has no "visits already assigned" context to weigh in on.
  const allClashes = findClashes ? findClashes(startDate, lastDay) : []
  const shareArea = (c) => areas.length === 0 || c.areas.some((a) => areas.includes(a))
  const relevantClashes = allClashes.filter(shareArea)
  // Everyone is listed, colleagues who share an area first.
  const shownClashes = [...relevantClashes, ...allClashes.filter((c) => !shareArea(c))]
  const areaText = areas.join(' or ')

  // Choosing 00:00 as the End time moves the End date on a day (it's the end
  // of that day), once. Choosing another End time afterwards, or 00:00 again,
  // leaves the date as it is, as on live. Picking an End date yourself starts
  // it over.
  const handleEndTimeChange = (time) => {
    if (time.getHours() === 0 && time.getMinutes() === 0 && !endMovedForMidnight) {
      setEndDate(addDays(endDate, 1))
      setEndMovedForMidnight(true)
    }
    setEndTime(time)
  }
  const handleEndDateChange = (date) => {
    setEndMovedForMidnight(false)
    setEndDate(date)
  }

  const handlePrimary = () => {
    if (findClashes && !clashShown && allClashes.length > 0) {
      setClashShown(true)
      return
    }
    if (showVisitsStep) {
      setStep(2)
    } else {
      onConfirm?.({ employee, absenceType, startDate, endDate, startTime, endTime, option: null, daysDeducted: effectiveDaysDeducted, dayDeductions: dayAmounts, note: note.trim() || null })
    }
  }

  return (
    <div className="modal modal-add-absence">
      <button className="modal-close-btn" aria-label="Close" onClick={onClose}><CloseIcon /></button>

      {step === 1 && (
        <div>
          <h1>Add a Holiday or Absence</h1>

          <div className="field">
            <label htmlFor="employee">Employee</label>
            <Select
              inputId="employee"
              options={EMPLOYEES}
              value={employee}
              onChange={setEmployee}
              isDisabled={employeeLocked}
              styles={SELECT_STYLES}
              components={{ DropdownIndicator: employeeLocked ? null : DropdownIndicator }}
            />
          </div>

          <div className="field">
            <label htmlFor="absence-type">Absence type</label>
            <Select
              inputId="absence-type"
              options={ABSENCE_TYPES}
              value={absenceType}
              onChange={setAbsenceType}
              isDisabled={absenceTypeLocked}
              styles={SELECT_STYLES}
              components={{ DropdownIndicator: absenceTypeLocked ? null : DropdownIndicator }}
            />
          </div>

          <div className="entitlement PASSBodyBody-Std">
            <div>Holiday entitlement year: 2026 – 2027</div>
            <div>Scheme name: Everylife</div>
            <div>Entitlement: {entitlement.total} {unitShort}</div>
            <div>Adjustment: 0 {unitShort}</div>
            <div>Booked &amp; taken: {entitlement.alreadyBooked} {unitShort}</div>
            <div>Remaining: {proRata ? balance : remaining} {unitShort}</div>
          </div>

          <div className="date-row field">
            <div>
              <label>Start date</label>
              <DatePicker
                selected={startDate}
                onChange={setStartDate}
                dateFormat="dd/MM/yyyy"
                customInput={<DateInput />}
              />
            </div>
            <div>
              <label>End date</label>
              <DatePicker
                selected={endDate}
                onChange={handleEndDateChange}
                dateFormat="dd/MM/yyyy"
                customInput={<DateInput />}
              />
            </div>
          </div>

          <div className={`time-row field${showDayBreakdown ? ' time-row--compact' : ''}`}>
            <div>
              <label>Start time</label>
              <TimeSelect value={startTime} onChange={setStartTime} options={TIME_OPTIONS} />
            </div>
            <div>
              <label>End time</label>
              <TimeSelect value={endTime} onChange={handleEndTimeChange} options={TIME_OPTIONS} />
            </div>
            {!showDayBreakdown && (
              <div>
                <label htmlFor="days-deducted">{deductedLabel}</label>
                <input type="text" id="days-deducted" value={effectiveDaysDeducted} readOnly />
              </div>
            )}
          </div>

          {showDayBreakdown && (
            <div className="field">
              <label>{unitWord} deducted from entitlement</label>
              <div className="day-plan-hint">Enter the amount for each day, or 0 for a day not worked</div>
              <div className="day-plan-list">
                <div className="day-plan-row day-plan-header">
                  <span className="day-plan-header-date-cell">
                    Date
                    <label className="day-plan-exclude-weekends">
                      <span className="checkbox-wrap">
                        <input type="checkbox" checked={excludeWeekends} onChange={toggleExcludeWeekends} />
                        <span className="checkbox-box" />
                      </span>
                      Exclude weekends
                    </label>
                  </span>
                  <span>{unitWord} deducted</span>
                </div>
                {dayPlan.map((d, i) => (
                  <div key={i} className="day-plan-row">
                    <span className="day-plan-date">
                      {fmtDay(d.date)} <span className="day-plan-weekday">{d.weekday}</span>
                    </span>
                    <input
                      type="number"
                      className="day-plan-deduction-input"
                      step={0.01}
                      value={d.deduction ?? ''}
                      onChange={(e) => updateDayDeduction(i, e.target.value)}
                      onFocus={(e) => e.target.select()}
                      onMouseUp={(e) => e.preventDefault()}
                      aria-label={`${unitWord} deducted for ${fmtDay(d.date)}`}
                    />
                  </div>
                ))}
              </div>
              <div className="day-plan-total">Total {unitWord.toLowerCase()} deducted: <strong>{computedDaysDeducted}</strong></div>
            </div>
          )}

          {/* Holiday can't go beyond what's remaining, so the primary
              button is disabled too. Wording matches the live product.
              On a pro-rata scheme it only warns (customers approve ahead of
              what's accrued, e.g. emergency leave early in the year). */}
          {isOverEntitlement && (
            <div className="warning-banner orange">
              <WarningIcon />
              <div>
                <h4>Warning</h4>
                <p>{proRata
                  ? `This is ${overBy} ${unitShort} more than the employee has accrued so far. You can still approve it.`
                  : 'The employee does not have enough holiday remaining for this booking.'}</p>
              </div>
            </div>
          )}

          {clashShown && (
            <div className="warning-banner orange clash-warning">
              <WarningIcon />
              <div>
                <h4>Warning</h4>
                <p>
                  <strong>{`${shownClashes.length} ${shownClashes.length === 1 ? 'employee' : 'employees'}`}</strong>
                  {` ${shownClashes.length === 1 ? 'is' : 'are'} off during these dates`}
                  {areas.length > 0 && <>{' '}<strong>{`(${relevantClashes.length} in ${areaText})`}</strong></>}
                  {'. '}You can still approve it, or change the dates.
                </p>
                <ul className="clash-list">
                  {shownClashes.map((c) => (
                    <li key={c.id}>
                      <span className="clash-name">{c.employee}</span>
                      <span className="clash-dates">{fmtClashDates(c.fromDate, c.toDate)}</span>
                      <span className={`clash-status${c.status === 'Approved' ? '' : ' pending'}`}>{c.status === 'Approved' ? 'Approved' : 'Pending'}</span>
                      <span className="clash-areas">
                        {c.areas.length === 0
                          ? <span className="clash-tag none">No area</span>
                          : c.areas.map((a) => <span key={a} className={`clash-tag${areas.includes(a) ? ' shared' : ''}`}>{a}</span>)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {noteField && (
            <div className="field">
              <label htmlFor="absence-note">{noteField.label}</label>
              <textarea
                id="absence-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder={noteField.placeholder}
              />
            </div>
          )}

          <div className="btn-row">
            <button className="round-btn primary-btn" onClick={handlePrimary} disabled={blocksApproval || hasBlankDay}>{clashShown ? 'Approve anyway' : primaryLabel}</button>
          </div>
        </div>
      )}

      {step === 2 && showVisitsStep && (
        <div>
          <h2>Add a Holiday or Absence</h2>

          <div className="warning-banner">
            <WarningIcon />
            <div>
              <h4>Warning</h4>
              <ul>
                <li>4 visits are assigned during this period. What would you like to do with them?</li>
              </ul>
            </div>
          </div>

          {['unassign', 'keep'].map((key) => (
            <div
              key={key}
              className={`option-card${option === key ? ' selected' : ''}`}
              onClick={() => setOption(key)}
              role="radio"
              aria-checked={option === key}
            >
              <div className={`radio${option === key ? ' checked' : ''}`} />
              <div>
                <p className="opt-title">
                  {key === 'keep' ? 'Keep assigned' : 'Move to unassigned'}
                </p>
                <p className="opt-desc PASSBodyBody-Sml">
                  {key === 'keep'
                    ? 'The employee will still carry out these visits during their holiday period.'
                    : 'Visits are unassigned to be allocated to another carer.'}
                </p>
              </div>
            </div>
          ))}

          <div className="btn-row">
            <button className="round-btn secondary-btn" onClick={() => setStep(1)}>Back</button>
            <button
              className="round-btn primary-btn"
              onClick={() => onConfirm?.({ employee, absenceType, startDate, endDate, startTime, endTime, option, daysDeducted: effectiveDaysDeducted, dayDeductions: dayAmounts, note: note.trim() || null })}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
