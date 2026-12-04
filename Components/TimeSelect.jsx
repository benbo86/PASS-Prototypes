import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { isDevToolUi } from './devEditHoverSticky'

// Time field you can type into or pick from: click it to open a dropdown of
// times (scrolled to the current one), or type and the list narrows to the
// times that match what's been typed so far. Enter or a click picks one; a
// typed time that isn't in the list (e.g. 23:59) is still accepted when you
// leave the field. Built for the Start/End time fields in
// Components/HolidayAbsenceDialog.jsx.
//
// The dropdown is portaled and fixed-positioned from the field's rect, like
// SearchSelect, so the modal's own scrolling can't clip it. It reuses the
// .ss-dropdown / .ss-option styles (already exempt from Dev Mode's inspector).

// Same clock icon as the dialog's date/time fields used before.
const ClockIcon = () => (
  <svg width="24" height="24" viewBox="0 0 25 25" xmlns="http://www.w3.org/2000/svg">
    <g transform="translate(0.0374, 0.7143)" fillRule="nonzero">
      <path fill="currentColor" d="M12,0.375 C5.578125,0.375 0.375,5.578125 0.375,12
        C0.375,18.421875 5.578125,23.625 12,23.625 C18.421875,23.625 23.625,18.421875 23.625,12
        C23.625,5.578125 18.421875,0.375 12,0.375 Z M12,21.375 C6.8203125,21.375 2.625,17.1796875
        2.625,12 C2.625,6.8203125 6.8203125,2.625 12,2.625 C17.1796875,2.625 21.375,6.8203125
        21.375,12 C21.375,17.1796875 17.1796875,21.375 12,21.375 Z M14.896875,16.48125
        L10.9171875,13.5890625 C10.771875,13.48125 10.6875,13.3125 10.6875,13.134375
        L10.6875,5.4375 C10.6875,5.128125 10.940625,4.875 11.25,4.875 L12.75,4.875
        C13.059375,4.875 13.3125,5.128125 13.3125,5.4375 L13.3125,12.0796875
        L16.44375,14.3578125 C16.696875,14.540625 16.7484375,14.8921875 16.565625,15.1453125
        L15.684375,16.359375 C15.5015625,16.6078125 15.15,16.6640625 14.896875,16.48125 Z" />
    </g>
  </svg>
)

const pad = (n) => String(n).padStart(2, '0')

export const timeLabel = (d) => (d ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : '')
export const timeFromLabel = (label) => {
  const [h, m] = label.split(':').map(Number)
  return new Date(2026, 0, 1, h, m)
}

// Every `step` minutes through the day, from 00:00.
export function makeTimeOptions(step = 5) {
  const out = []
  for (let mins = 0; mins < 24 * 60; mins += step) out.push(`${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`)
  return out
}

// "9", "930", "0930", "9:30", "09:30" -> "09:30"; anything else -> null.
export function parseTime(text) {
  const t = text.trim()
  let h, m
  let match = t.match(/^(\d{1,2}):(\d{2})$/)
  if (match) { h = +match[1]; m = +match[2] }
  else if ((match = t.match(/^(\d{1,2})$/))) { h = +match[1]; m = 0 }
  else if ((match = t.match(/^(\d{3,4})$/))) { h = +match[1].slice(0, -2); m = +match[1].slice(-2) }
  else return null
  if (h > 23 || m > 59) return null
  return `${pad(h)}:${pad(m)}`
}

// Does the option still fit what's been typed? "9" and "09" both match
// 09:xx, "1" matches 10:xx to 19:xx and 01:xx, "93" matches 09:3x...
function matchesTyped(label, typed) {
  const t = typed.trim()
  if (!t) return true
  if (t.includes(':')) {
    const [hPart, mPart = ''] = t.split(':')
    return label.slice(0, 2) === hPart.padStart(2, '0') && label.slice(3).startsWith(mPart)
  }
  const compact = label.replace(':', '')
  return compact.startsWith(t) || compact.startsWith('0' + t)
}

export default function TimeSelect({ value, onChange, options, portalContainer }) {
  const [text, setText] = useState(timeLabel(value))
  const [typing, setTyping] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [rect, setRect] = useState(null)
  const fieldRef = useRef(null)
  const listRef = useRef(null)

  const current = timeLabel(value)
  useEffect(() => { setText(current) }, [current])

  // Opening shows the whole list; only typing narrows it.
  const results = options.filter((o) => !typing || matchesTyped(o, text))

  useLayoutEffect(() => {
    if (!open) return undefined
    const update = () => fieldRef.current && setRect(fieldRef.current.getBoundingClientRect())
    update()
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    return () => { window.removeEventListener('scroll', update, true); window.removeEventListener('resize', update) }
  }, [open])

  // Land on the current time when the list opens.
  useLayoutEffect(() => {
    if (!open || typing || !listRef.current) return
    const i = Math.max(0, results.indexOf(current))
    setActive(i)
    const el = listRef.current.children[i]
    if (el) listRef.current.scrollTop = el.offsetTop - listRef.current.clientHeight / 2 + el.offsetHeight / 2
  }, [open, rect === null]) // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the highlighted row visible while arrowing through.
  useEffect(() => {
    if (!open || !listRef.current) return
    const el = listRef.current.children[active]
    el?.scrollIntoView?.({ block: 'nearest' })
  }, [active, open])

  function pick(label) {
    setText(label)
    setTyping(false)
    setOpen(false)
    onChange(timeFromLabel(label))
  }

  // Leaving the field keeps a valid typed time and puts the old one back
  // if what's typed isn't a time.
  function commitAndClose() {
    const parsed = parseTime(text)
    if (parsed && parsed !== current) onChange(timeFromLabel(parsed))
    setText(parsed || current)
    setTyping(false)
    setOpen(false)
  }

  function handleKeyDown(e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, results.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
    else if (e.key === 'Enter') {
      e.preventDefault()
      if (open && results[active]) pick(results[active])
      else commitAndClose()
    } else if (e.key === 'Escape' && open) {
      e.stopPropagation()
      setText(current)
      setTyping(false)
      setOpen(false)
    }
  }

  const flip = rect && rect.bottom + 4 + 240 > window.innerHeight && rect.top > 244
  const dropdownStyle = rect && (flip
    ? { bottom: window.innerHeight - rect.top + 4, left: rect.left, width: rect.width }
    : { top: rect.bottom + 4, left: rect.left, width: rect.width })

  return (
    <>
      <div className="input-wrap ts-field" ref={fieldRef}>
        <input
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          inputMode="numeric"
          placeholder="HH:mm"
          value={text}
          onFocus={(e) => { setTyping(false); setOpen(true); e.target.select() }}
          onClick={(e) => { if (!open) { setOpen(true); e.target.select() } }}
          onBlur={commitAndClose}
          onChange={(e) => { setText(e.target.value); setTyping(true); setActive(0); setOpen(true) }}
          onKeyDown={handleKeyDown}
        />
        <span className="input-icon"><ClockIcon /></span>
      </div>
      {open && rect && createPortal(
        <div ref={listRef} className="ss-dropdown" role="listbox" style={dropdownStyle}>
          {results.map((label, i) => (
            <div
              key={label}
              role="option"
              aria-selected={label === current}
              className={`ss-option${i === active ? ' active' : ''}${label === current ? ' selected' : ''}`}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(label)}
            >
              {label}
            </div>
          ))}
          {results.length === 0 && <div className="ss-empty">No matching times</div>}
        </div>,
        portalContainer || document.body
      )}
    </>
  )
}
