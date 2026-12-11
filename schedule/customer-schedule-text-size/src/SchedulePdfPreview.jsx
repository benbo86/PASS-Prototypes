// Mock-up of the customer schedule PDF (AIOP-25799). Page units are points
// (1 CSS px = 1pt) on an A4 page, scaled to fit by the caller.
//
//   11pt (default) → 7 day columns, ~11pt card text (the new size, matching Nourish)
//   current        → the layout as it was before AIOP-25799: same columns, 6.75–8.25pt text
//   layout 'list'  → "for consideration": a Nourish-style list, one row per visit (time, visit name, employee), over as many pages as it needs
//
// Visit data is a fixed week for the live example customer; the dialog's
// Include pending / cancelled checkboxes filter it.

import { useState, useRef, useLayoutEffect } from 'react'

// Scales the page with transform, not CSS zoom (browsers disagree on what
// getBoundingClientRect() returns inside a zoomed element, which made Dev Edit /
// Dev Mode highlight the wrong place). A transform doesn't take up scaled space,
// so the wrapper's height is measured and set explicitly.
export function ScaledPage({ scale, width, children }) {
  const ref = useRef(null)
  const [h, setH] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => setH(el.offsetHeight)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div className="ps-preview-frame" style={{ width: width * scale, height: h * scale }}>
      <div ref={ref} style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width }}>{children}</div>
    </div>
  )
}

export const DAYS = ['Mon 16', 'Tue 17', 'Wed 18', 'Thu 19', 'Fri 20', 'Sat 21', 'Sun 22']

// carers: who is booked. A shadow carer is flagged; an empty list is an unassigned visit.
const C = name => ({ name })
const VISITS = [
  { day: 0, time: '07:15 - 07:45', carers: [C('Christina Constant')], label: 'Morning personal care and medication prompt', status: 'booked' },
  { day: 0, time: '13:00 - 13:30', carers: [C('Dorina Eperjesi')], label: 'Lunch and fluids', status: 'pending' },
  { day: 0, time: '21:30 - 22:00', carers: [C('Hayley Bolitho-Webb')], label: 'Bed', status: 'booked' },
  { day: 1, time: '07:15 - 07:45', carers: [C('Christina Constant')], label: 'Morning', status: 'booked' },
  { day: 1, time: '21:30 - 22:00', carers: [C('Hayley Bolitho-Webb')], label: 'Bed', status: 'booked' },
  { day: 2, time: '07:15 - 07:45', carers: [C('Eghosa Orumwense'), C('Josephine Cockle')], label: 'Morning hoist transfer (double up)', status: 'booked' },
  { day: 2, time: '21:30 - 22:00', carers: [C('Josephine Cockle')], label: 'Bedtime routine, continence care and repositioning', status: 'booked' },
  { day: 3, time: '07:15 - 07:45', carers: [C('Eghosa Orumwense')], label: 'Morning', status: 'booked' },
  { day: 3, time: '21:30 - 22:00', carers: [C('Josephine Cockle'), { name: 'Amara Okafor', shadow: true }], label: 'Bed', status: 'booked' },
  { day: 4, time: '07:05 - 07:35', carers: [C('Epiphania Muindis')], label: 'Morning', status: 'booked' },
  { day: 4, time: '13:00 - 13:30', carers: [], label: 'Lunch call with meal preparation', status: 'cancelled' },
  { day: 4, time: '21:30 - 22:00', carers: [C('Jessica Rose-Sheikh')], label: 'Bed', status: 'booked' },
  { day: 5, time: '07:05 - 07:35', carers: [], label: 'Morning', status: 'pending' },
  { day: 5, time: '21:30 - 22:00', carers: [C('Jessica Rose-Sheikh')], label: 'Bed', status: 'booked' },
  { day: 6, time: '07:15 - 07:45', carers: [C('Shahanaz Begum Ali')], label: 'Morning call, wash and dress', status: 'pending' },
  { day: 6, time: '21:30 - 22:00', carers: [C('Hayley Bolitho-Webb')], label: 'Bed', status: 'booked' },
]

// The employee schedule is the same document from the other side: who the visit is for,
// (live names neither a shadow nor the other employee on a double-up).
const EMP_VISITS = [
  { day: 0, time: '07:15 - 07:45', customer: 'Christine Gowans', label: 'Morning personal care and medication prompt', status: 'booked' },
  { day: 0, time: '09:00 - 09:45', customer: 'Harold Pryce', label: 'Morning', status: 'booked' },
  { day: 0, time: '17:30 - 18:00', customer: 'Margaret Ellis', label: 'Tea call with meal preparation', status: 'pending' },
  { day: 1, time: '07:15 - 07:45', customer: 'Christine Gowans', label: 'Morning', status: 'booked' },
  { day: 1, time: '09:00 - 09:45', customer: 'Harold Pryce', label: 'Morning', status: 'booked' },
  { day: 2, time: '07:15 - 07:45', customer: 'Christine Gowans', label: 'Morning hoist transfer (double up)', status: 'booked' },
  { day: 2, time: '12:30 - 13:00', customer: 'Dorothy Walsh', label: 'Lunch and fluids', status: 'booked' },
  { day: 3, time: '07:15 - 07:45', customer: 'Christine Gowans', label: 'Morning', status: 'booked' },
  { day: 3, time: '21:30 - 22:00', customer: 'Christine Gowans', label: 'Bed', status: 'booked' },
  { day: 4, time: '07:05 - 07:35', customer: 'Christine Gowans', label: 'Morning', status: 'booked' },
  { day: 4, time: '13:00 - 13:30', customer: 'Margaret Ellis', label: 'Lunch call with meal preparation', status: 'cancelled' },
  { day: 5, time: '09:00 - 09:45', customer: 'Harold Pryce', label: 'Morning', status: 'booked' },
  { day: 6, time: '07:15 - 07:45', customer: 'Dorothy Walsh', label: 'Morning call, wash and dress', status: 'pending' },
]

// The lines shown for "who": the employees on a customer's visit, or the customer on an employee's.
function whoLines(v, subject) {
  if (subject === 'employee') return [v.customer] // live shows neither a shadow nor the other employee on a double-up
  if (v.carers.length === 0) return v.status === 'cancelled' ? [] : ['To be assigned'] // a cancelled visit shows no employee at all
  return v.carers.map(c => c.shadow ? `${c.name} (Shadowing)` : c.name)
}

for (const list of [VISITS, EMP_VISITS]) list.sort((a, b) => a.day - b.day || a.time.localeCompare(b.time))

function Card({ v, subject }) {
  return (
    <div className={`pdf-card pdf-card--${v.status}`}>
      <div className="pdf-card-time">{v.time}</div>
      {whoLines(v, subject).flatMap(line => line.endsWith(' (Shadowing)') ? [line.slice(0, -12), '(Shadowing)'] : [line]) /* narrow columns: the suffix goes on its own line rather than breaking mid-word */
        .map((line, n) => <div key={n} className={`pdf-card-name${v.carers && v.carers.length === 0 ? ' pdf-card-unassigned' : ''}`}>{line}</div>)}
      <div className="pdf-card-label">{v.label}</div>
    </div>
  )
}

function Cards({ days, visits, columns, subject }) {
  return (
    <div className="pdf-grid" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {days.map(i => (
        <div className="pdf-day" key={i}>
          <div className="pdf-day-head">{DAYS[i]}</div>
          {visits.filter(v => v.day === i).map((v, k) => <Card key={k} v={v} subject={subject} />)}
        </div>
      ))}
    </div>
  )
}

function List({ days, visits, subject }) {
  return (
    <table className="pdf-list">
      <tbody>
        {days.map(i => {
          const d = DAYS[i]
          const rows = visits.filter(v => v.day === i)
          if (rows.length === 0) {
            return (
              <tr key={d}>
                <td className="pdf-list-day">{d}</td>
                <td colSpan={3} className="pdf-list-none">No visits</td>
              </tr>
            )
          }
          return rows.map((v, k) => (
            <tr key={`${d}-${k}`} className={k === 0 ? 'pdf-list-first' : ''}>
              {k === 0 && <td className="pdf-list-day" rowSpan={rows.length}>{d}</td>}
              <td className={`pdf-list-time pdf-list-time--${v.status}`}>{v.time}</td>
              <td className={`pdf-list-visit${v.status === 'cancelled' ? ' pdf-list-cancelled' : ''}`}>{v.label}</td>
              <td className={v.status === 'cancelled' ? 'pdf-list-cancelled' : ''}>{whoLines(v, subject).map((line, n) => <div key={n}>{line}</div>)}</td>
            </tr>
          ))
        })}
      </tbody>
    </table>
  )
}

export const PAGE = { portrait: { w: 595, h: 842 }, landscape: { w: 842, h: 595 } }

// Splits the list's days across pages by estimated height (pt). A mock-up, not a layout
// engine: a day never splits between pages.
function paginateList(portrait, visits, size, subject) {
  const lineH = size * 1.35
  const KEY = 52 // room for the key on whichever page is last
  const rowLines = v => Math.max(whoLines(v, subject).length, Math.ceil(v.label.length / 28)) // the visit name wraps at about 28 characters
  const rowH = v => rowLines(v) * lineH + 10 // plus 4px padding top and bottom and the row border
  const avail = [(portrait ? 450 : 295) - KEY, (portrait ? 720 : 475) - KEY - 40] // later pages repeat the title and date range
  const pages = [[]]
  let used = 0
  ;[0, 1, 2, 3, 4, 5, 6].forEach(d => {
    const rows = visits.filter(v => v.day === d)
    const h = rows.length ? rows.reduce((sum, v) => sum + rowH(v), 0) : lineH + 10
    const cap = avail[pages.length === 1 ? 0 : 1]
    if (used + h > cap && pages[pages.length - 1].length) { pages.push([]); used = 0 }
    pages[pages.length - 1].push(d)
    used += h
  })
  return pages
}

export default function SchedulePdfPreview({ customer, weekLabel, orientation, textSize = '11', layout = 'cards', subject = 'customer', showPending, showCancelled }) {
  // The employee schedule has no visibility options and only shows booked visits (as on live), so pending and cancelled ones never appear on it.
  const employee = subject === 'employee'
  const visits = (employee ? EMP_VISITS : VISITS).filter(v => employee ? v.status === 'booked' : (v.status !== 'pending' || showPending) && (v.status !== 'cancelled' || showCancelled))
  const { w, h } = PAGE[orientation]
  const portrait = orientation === 'portrait'
  const list = layout === 'list'
  const pages = list ? paginateList(portrait, visits, textSize === '11' ? 11.2 : 9, subject) : [[0, 1, 2, 3, 4, 5, 6]] // the cards fit one page: all seven days

  return (
    <div className="pdf-pages">
      {pages.map((days, n) => (
        <div key={n} className={`pdf-page${textSize === '11' ? ' pdf-page--std11' : ''}`} style={{ width: w, height: h }}>
          {n === 0 ? (
            <>
              <div className={`pdf-head${portrait ? '' : ' pdf-head--row'}`}>
                <div className="pdf-agency">
                  <b>Bluebird Care Redbridge</b>
                  <div>137 George Lane</div><div>South Woodford, London</div><div>E18 1AN</div>
                  <div className="pdf-agency-contact">0208 989 8444</div>
                  <div>essexfinance@bluebirdcare.co.uk</div>
                </div>
                <div className="pdf-customer">
                  <b>{customer}</b>
                  <div>44B Chelmsford Road</div><div>South Woodford</div><div>London</div><div>E18 2PP</div>
                </div>
              </div>
              <div className="pdf-title">Visit schedule for {customer}</div>
              <div className="pdf-range">{weekLabel}</div>
              <div className="pdf-count">{visits.length} visits</div>
            </>
          ) : (
            <>
              <div className="pdf-title">Visit schedule for {customer}</div>
              <div className="pdf-range pdf-range--cont">{weekLabel}</div>
            </>
          )}
          {list ? <List days={days} visits={visits} subject={subject} /> : <Cards days={days} visits={visits} columns={7} subject={subject} />}
          {n === pages.length - 1 && !employee && ( // the employee schedule has no key
            <div className="pdf-key">
              <span className="pdf-key-label">Key</span>
              <span className="pdf-key-item pdf-key-item--booked">Booked with staff</span>
              {showPending && <span className="pdf-key-item pdf-key-item--pending">Pending booking</span>}
              {showCancelled && <span className="pdf-key-item pdf-key-item--cancelled">Cancelled visit</span>}
            </div>
          )}
          <div className="pdf-footer">Page {n + 1}/{pages.length} 18/11/26</div>
        </div>
      ))}
    </div>
  )
}
