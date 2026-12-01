import { useState, useEffect, forwardRef } from 'react'
import DatePicker from 'react-datepicker'
import SlidePanel from '../../../Components/SlidePanel'
import Tooltip from '../../../Components/Tooltip'
import { METHODS, CONTRIBUTORS, VISIT_FUNDER, VISITS, INITIAL_ALLOCATION } from './data'

// ─── Icons ────────────────────────────────────────────────────

// Icons/Chevron Down.svg
const ChevronDownIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><polygon points="16.6 8.6 12 13.2 7.4 8.6 6 10 12 16 18 10" /></svg>
)
// Icons/Info.svg, currentColor
const InfoIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12,2 C17.52,2 22,6.48 22,12 C22,17.52 17.52,22 12,22 C6.48,22 2,17.52 2,12 C2,6.48 6.48,2 12,2 Z M10.6662105,9.93690394 L10.581437,9.93690394 C10.1076337,9.93690394 9.72611507,10.3209137 9.72611507,10.7922258 C9.72611507,11.2660291 10.1101248,11.6475478 10.581437,11.6475478 L10.6662105,11.6475478 L10.6662105,16.6348056 L10.5826825,16.6348056 C10.1096134,16.6348056 9.72611507,17.0183039 9.72611507,17.491373 C9.72611507,17.9644422 10.1096134,18.3479405 10.5826825,18.3479405 L13.4173175,18.3479405 C13.8903866,18.3479405 14.2738849,17.9644422 14.2738849,17.491373 C14.2738849,17.0183039 13.8903866,16.6348056 13.4173175,16.6348056 L13.3387717,16.6348056 L13.3362805,10.936904 C13.3360752,10.3847645 12.8884201,9.93727594 12.3362806,9.93727594 L10.6662105,9.93690394 Z M11.8678197,5.65205952 C11.0006244,5.65205952 10.2992557,6.35342819 10.2992557,7.22062354 C10.2992557,8.08781889 11.0006244,8.78918756 11.8678197,8.78918756 C12.7350151,8.78918756 13.4363837,8.08781889 13.4363837,7.22062354 C13.4363837,6.35342819 12.7350151,5.65205952 11.8678197,5.65205952 Z" />
  </svg>
)
const CalendarIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" />
  </svg>
)

const DateInput = forwardRef(({ value, onClick, placeholder, disabled }, ref) => (
  <div className="input-wrap">
    <input ref={ref} type="text" className="form-input" value={value || ''} onClick={disabled ? undefined : onClick} onChange={() => {}} readOnly disabled={disabled} placeholder={placeholder} />
    <span className="input-icon"><CalendarIcon /></span>
  </div>
))
DateInput.displayName = 'DateInput'

const METHOD_HELP = 'By visit: each visit is funded by the funder chosen on the visit. The other methods add one contributor who pays part of the visits you choose; the rest is charged to the visit\'s funder.'

const AMOUNT_FIELD = {
  weekly: { label: 'Weekly contribution (£)', step: '0.01', max: null },
  percentage: { label: 'Percentage (%)', step: '0.01', max: 100 },
  hourly: { label: 'Hourly contribution (£ per hour)', step: '0.01', max: null },
}

const AMOUNT_HINT = {
  weekly: 'Expenses are not included in the contribution',
  percentage: 'The contributor pays this percentage of each chosen visit\'s charge. Expenses are not included.',
  hourly: 'The contributor pays this amount for each hour of the chosen visits, on planned or actual time as set by the office charging setting. Expenses are not included.',
}

export default function AllocationPanel({ open, allocation, onClose, onSave }) {
  const [pending, setPending] = useState(allocation)
  useEffect(() => { if (open) setPending(allocation) }, [open, allocation])

  const update = (key, value) => setPending(p => ({ ...p, [key]: value }))
  const setMethod = method => setPending(p => ({ ...p, method, amount: '' }))
  const toggleVisit = id => setPending(p => ({
    ...p,
    visitIds: p.visitIds.includes(id) ? p.visitIds.filter(v => v !== id) : [...p.visitIds, id],
  }))

  const m = pending.method
  const isVisit = m === 'visit'
  const amountNum = parseFloat(pending.amount)
  const field = AMOUNT_FIELD[m]
  const amountOk = !isVisit && amountNum > 0 && (!field.max || amountNum <= field.max)
  const datesOk = pending.startDate && (!pending.endDate || pending.endDate >= pending.startDate)
  const canSave = isVisit || (pending.contributor && amountOk && pending.visitIds.length > 0 && datesOk)

  const handleSave = () => {
    onSave(isVisit ? { ...INITIAL_ALLOCATION } : pending)
  }

  return (
    <SlidePanel
      open={open}
      onClose={onClose}
      title="Funder allocation"
      footer={
        <>
          <button className="round-btn tertiary-btn" onClick={onClose}>Cancel</button>
          <button className="round-btn primary-btn" disabled={!canSave} onClick={handleSave}>Save changes</button>
        </>
      }
    >
      <div className="fa-form">
        <div className="fa-field">
          <div className="fa-label-row">
            <label className="fa-label"><span className="fa-required">*</span> Allocation method</label>
            <Tooltip text={METHOD_HELP}><span className="fa-info" tabIndex={0} role="img" aria-label="About allocation methods"><InfoIcon /></span></Tooltip>
          </div>
          <div className="fa-radio-row">
            {METHODS.map(opt => (
              <label key={opt.key} className="fa-radio">
                <input type="radio" className="form-radio" name="fa-method" checked={m === opt.key} onChange={() => setMethod(opt.key)} />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>

        {!isVisit && (
          <>
            <div className="fa-field">
              <label className="fa-label" htmlFor="fa-contributor"><span className="fa-required">*</span> Contributor</label>
              <div className="fa-select-wrap">
                <select id="fa-contributor" className="select-input" value={pending.contributor} onChange={e => update('contributor', e.target.value)}>
                  <option value="" />
                  {CONTRIBUTORS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <span className="fa-select-chevron"><ChevronDownIcon /></span>
              </div>
            </div>

            <div className="fa-field">
              <label className="fa-label" htmlFor="fa-amount"><span className="fa-required">*</span> {field.label}</label>
              <input
                id="fa-amount" className="form-input fa-amount" type="text" inputMode="decimal" autoComplete="off"
                value={pending.amount}
                onChange={e => { const v = e.target.value; if (/^\d*\.?\d{0,2}$/.test(v)) update('amount', v) }}
              />
              {field.max && amountNum > field.max && <p className="fa-error">The percentage can't be more than {field.max}.</p>}
              <p className="fa-hint">{AMOUNT_HINT[m]}</p>
            </div>

            {m === 'weekly' && (
              <label className="checkbox-wrap">
                <input type="checkbox" checked={pending.fullContribution} onChange={e => update('fullContribution', e.target.checked)} />
                <span className="checkbox-box" />
                <span>Always charge the full contribution</span>
              </label>
            )}

            <div className="fa-field">
              <label className="fa-label"><span className="fa-required">*</span> Apply to visits</label>
              <div className="fa-check-list">
                {VISITS.map(v => (
                  <label key={v.id} className="checkbox-wrap">
                    <input type="checkbox" checked={pending.visitIds.includes(v.id)} onChange={() => toggleVisit(v.id)} />
                    <span className="checkbox-box" />
                    <span>{v.title} (Funded by {VISIT_FUNDER})</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="fa-date-row">
              <div className="fa-field">
                <label className="fa-label"><span className="fa-required">*</span> Start date</label>
                <DatePicker selected={pending.startDate} onChange={d => update('startDate', d)} dateFormat="dd/MM/yyyy" customInput={<DateInput placeholder="Select" />} />
              </div>
              <div className="fa-field">
                <label className="fa-label">End date</label>
                <DatePicker selected={pending.endDate} onChange={d => update('endDate', d)} dateFormat="dd/MM/yyyy" minDate={pending.startDate} disabled={!!pending.ongoing} customInput={<DateInput placeholder="Select" disabled={!!pending.ongoing} />} />
              </div>
              <label className="checkbox-wrap fa-ongoing">
                <input type="checkbox" checked={!!pending.ongoing} onChange={e => setPending(p => ({ ...p, ongoing: e.target.checked, endDate: e.target.checked ? null : p.endDate }))} />
                <span className="checkbox-box" />
                <span>Ongoing</span>
              </label>
            </div>

            {m === 'weekly' && (
              <div className="fa-info-banner" role="note">
                <InfoIcon />
                <p>If the start and end date (optional) are not aligned to the invoice cycle the contribution will be applied pro-rata</p>
              </div>
            )}
          </>
        )}
      </div>
    </SlidePanel>
  )
}
