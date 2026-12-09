import { useState, useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { toMinutes, EMPLOYEE_SCHEDULE, VISIT_DETAIL } from './data'

const pad = (n) => String(n).padStart(2, '0')
export const fmtMin = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`

// Colour by options for the visit card's left border.
export const STATUS_COLOURS = { Completed: '#a8d08d', Overdue: '#e8928f', Booked: '#968caf', Pending: '#e4e4ea' }
export const AREA_COLOURS = { 'Coleraine Central': '#e8928f', Portstewart: '#5b9bd5', Portrush: '#6ebb56', Ballymoney: '#f0a205', Castlerock: '#b173c7' }
export const CARE_COLOURS = { 'Personal care': '#9a26d6', Medication: '#e61c1c', 'Meal preparation': '#f0a205', Companionship: '#5b9bd5' }

// Works out the gaps between an employee's visits: travel (hatched bar
// before each visit), insufficient travel (gap shorter than travel), free
// time, excess waiting (free time over 60 min) and one rest break.
export function buildDay(empId, extraAvail = []) {
  const emp = EMPLOYEE_SCHEDULE[empId]
  if (!emp) return null
  const visits = [...emp.visits].sort((a, b) => toMinutes(a.start) - toMinutes(b.start))
  const segments = []
  let restPlaced = false
  visits.forEach((v, i) => {
    const start = toMinutes(v.start)
    const travel = VISIT_DETAIL[v.id].travel
    const prevEnd = i === 0 ? start - travel : toMinutes(visits[i - 1].end)
    const gap = start - prevEnd
    if (i === 0) { segments.push({ kind: 'travel', from: start - travel, to: start, minutes: travel, visit: v }); return }
    if (gap < travel) {
      segments.push({ kind: 'insufficient', from: prevEnd, to: start, minutes: travel - gap, travel, visit: v })
      return
    }
    const free = gap - travel
    if (free > 0) {
      const rest = !restPlaced && free >= 20 && prevEnd >= 11 * 60
      if (rest) restPlaced = true
      segments.push({ kind: rest ? 'rest' : 'free', from: prevEnd, to: prevEnd + free, minutes: free, visit: v })
      if (free > 60) segments.push({ kind: 'excess', from: prevEnd, to: prevEnd + free, minutes: free - 60, visit: v })
    }
    segments.push({ kind: 'travel', from: start - travel, to: start, minutes: travel, visit: v })
  })
  return { visits, segments, avail: [emp.works.map(toMinutes), ...extraAvail.map(a => [a.start, a.end])] }
}

// A card that follows an anchor rect. pointer-events none so it never
// steals the hover that opened it.
export function HoverCard({ anchor, children, interactive }) {
  const ref = useRef(null)
  const [pos, setPos] = useState({ left: -9999, top: -9999 })
  useLayoutEffect(() => {
    if (!anchor || !ref.current) return
    const w = ref.current.offsetWidth, h = ref.current.offsetHeight
    let left = Math.min(Math.max(8, anchor.left + anchor.width / 2 - w / 2), window.innerWidth - w - 8)
    let top = anchor.top - h - 8
    if (top < 56) top = anchor.bottom + 8
    setPos({ left, top })
  }, [anchor])
  if (!anchor) return null
  return createPortal(<div ref={ref} className="ds-hovercard" style={interactive ? { ...pos, pointerEvents: 'auto' } : pos}>{children}</div>, document.body)
}

export function ViewSettings({ settings, onChange, onClose }) {
  const set = (k, v) => onChange({ ...settings, [k]: v })
  const radios = (key, options) => options.map(([val, label]) => (
    <label key={val} className="ds-vs-opt"><input type="radio" name={`vs-${key}`} checked={settings[key] === val} onChange={() => set(key, val)} /><span>{label}</span></label>
  ))
  return (
    <div className="ds-viewsettings" onMouseDown={e => e.stopPropagation()}>
      <h3 className="ds-vs-title">View settings</h3>
      <h4 className="ds-vs-heading">Colour by</h4>
      {radios('colourBy', [['status', 'Status'], ['area', 'Area'], ['care', 'Care Type']])}
      <h4 className="ds-vs-heading">Travel time</h4>
      {radios('travel', [['bars', 'Travel bars'], ['flags', 'Flags'], ['hidden', 'Hidden']])}
      <h4 className="ds-vs-heading">Daily view</h4>
      {[['compact', 'Compact view'], ['rest', 'Show rest breaks']].map(([k, label]) => (
        <label key={k} className="ds-vs-opt"><input type="checkbox" checked={settings[k]} onChange={e => set(k, e.target.checked)} /><span>{label}</span></label>
      ))}
    </div>
  )
}
