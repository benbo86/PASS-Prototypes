import { createElement, useState, useRef, useEffect } from 'react'
import { doc, addDoc, updateDoc, onSnapshot, query, collection, where, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'
import { getStoredAuthor } from './authorIdentity'
import { registerDevEditExtra, notifyDevEditExtras } from './devEditExtras'
import { subscribeToState } from './devToolbarBus'
import ColResizeHandle from './ColResizeHandle'

// Resizable table columns, shared live. Originally extracted from the
// Invoices prototype; now the one way any `.data-table` gets resizable
// columns:
//
//   const { tableRef, colgroup, handle } = useSharedColumnWidths({
//     rawWidths: [20, 30, 50],              // starting proportions, one per resizable column
//     storageKey: 'my-proto-table-widths',   // unique per table
//     prototypeId: window.location.pathname, // scopes the shared save
//     fixedCols: [53, 60],                   // optional: px widths of fixed columns after those
//   })
//   <table className="data-table resizable-table" ref={tableRef}>
//     {colgroup}
//     <thead><tr>
//       <th>Name{handle(0)}</th>    // handle(i) trades width between column i and i+1
//       <th>Status</th>             // the last resizable column has no handle
//     ...
//
// Handles only show while Dev Edit is on. Dev Edit counts a changed width
// as an unsaved edit and its "Save as version" shares the widths with
// every visitor (Components/devEditExtras.js); "Close" puts them back.
// Everyone else sees the last saved widths straight away.
//
// See Styles/main.css's `.resizable-table` rules for the CSS half
// (table-layout:fixed, truncation, handle styling).
//
// The Firestore collection is still literally named `invoices_column_widths`
// — kept as-is rather than renamed, since it was already generically scoped
// by a `prototypeId` field (not a fixed doc id) from the start, and the
// published rules already allow any authenticated write.
const COLLECTION = 'invoices_column_widths'

function widthsEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false
  return a.every((w, i) => Math.abs(w - b[i]) < 0.01)
}

/**
 * @param {object} opts
 * @param {number[]} opts.rawWidths - starting proportions (any unit, e.g. px) for each resizable column, in order.
 * @param {string} opts.storageKey - localStorage key for this table's fast-paint cache (must be unique per table).
 * @param {string} opts.prototypeId - scopes the shared Firestore doc (window.location.pathname, or +search for a multi-view prototype).
 * @param {number} [opts.minColPx] - minimum column width in px.
 * @param {number} [opts.layoutVersion] - bump when the table's headings or buttons change enough that widths saved before no longer fit; older saved widths are then ignored until someone saves again.
 * @param {number[]} [opts.fixedCols] - px widths of fixed columns that follow the resizable ones (e.g. an edit icon and a checkbox column). Their widths stay put; the resizable columns share what's left.
 */
export default function useSharedColumnWidths({ rawWidths, storageKey, prototypeId, minColPx = 48, fixedCols = [], layoutVersion = 1 }) {
  const colCount = rawWidths.length
  const fixedExtraPx = fixedCols.reduce((a, b) => a + b, 0)

  function defaultColWidths() {
    const total = rawWidths.reduce((a, b) => a + b, 0)
    return rawWidths.map(w => (w / total) * 100)
  }

  function loadColWidths() {
    try {
      if ((Number(localStorage.getItem(`${storageKey}:v`)) || 1) !== layoutVersion) return null
      const raw = localStorage.getItem(storageKey)
      if (!raw) return null
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length === colCount && parsed.every(n => typeof n === 'number' && n > 0)) {
        return parsed
      }
    } catch { /* ignore malformed/unavailable storage */ }
    return null
  }

  const tableRef = useRef(null)
  const [colWidths, setColWidths] = useState(() => loadColWidths() || defaultColWidths())

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(colWidths)); localStorage.setItem(`${storageKey}:v`, String(layoutVersion)) } catch { /* ignore unavailable storage */ }
  }, [colWidths]) // eslint-disable-line react-hooks/exhaustive-deps

  // Set true the moment the user drags any handle this session — once true,
  // incoming shared updates (below) stop auto-applying, so an in-progress
  // local resize is never silently overwritten by someone else's save.
  const hasUserResizedRef = useRef(false)

  const resizeColumn = (index, dxPx) => {
    hasUserResizedRef.current = true
    const tableWidth = (tableRef.current?.getBoundingClientRect().width ?? 0) - fixedExtraPx
    if (!tableWidth) return
    const deltaPct = (dxPx / tableWidth) * 100
    const minPct = (minColPx / tableWidth) * 100
    setColWidths(prev => {
      const next = [...prev]
      let a = next[index] + deltaPct
      let b = next[index + 1] - deltaPct
      if (a < minPct) { b -= (minPct - a); a = minPct }
      if (b < minPct) { a -= (minPct - b); b = minPct }
      next[index] = Math.max(minPct, a)
      next[index + 1] = Math.max(minPct, b)
      return next
    })
  }

  // ── Shared widths (live for every visitor) ──
  const [activeColWidths, setActiveColWidths] = useState(null)
  const activeDocIdRef = useRef(null)

  // Gated on hasUserResizedRef, not merely "no shared value exists yet" —
  // only what *this session* actually changed counts as unsaved.
  const widthsDirty = hasUserResizedRef.current && (!activeColWidths || !widthsEqual(colWidths, activeColWidths))

  useEffect(() => {
    const q = query(collection(db, COLLECTION), where('prototypeId', '==', prototypeId))
    return onSnapshot(q, snapshot => {
      const d = snapshot.docs[0]
      if (!d) return
      const data = d.data()
      activeDocIdRef.current = d.id
      if ((data.layoutVersion ?? 1) !== layoutVersion) return // saved for an older layout
      if (Array.isArray(data.widths) && data.widths.length === colCount) {
        setActiveColWidths(data.widths)
      }
    }, err => console.error(`useSharedColumnWidths(${prototypeId}): subscription failed`, err))
  }, [prototypeId]) // eslint-disable-line react-hooks/exhaustive-deps

  // The actual "live for everyone" behaviour: whenever a new shared value
  // arrives and the user hasn't touched a resize handle this session, adopt
  // it immediately — including the very first load.
  useEffect(() => {
    if (activeColWidths && !hasUserResizedRef.current) {
      setColWidths(activeColWidths)
    }
  }, [activeColWidths]) // eslint-disable-line react-hooks/exhaustive-deps

  const performSaveWidths = async () => {
    try {
      const payload = { prototypeId, widths: colWidths, authorName: (getStoredAuthor() || '').trim(), layoutVersion, updatedAt: serverTimestamp() }
      if (activeDocIdRef.current) {
        await updateDoc(doc(db, COLLECTION, activeDocIdRef.current), payload)
      } else {
        const ref = await addDoc(collection(db, COLLECTION), payload)
        activeDocIdRef.current = ref.id
      }
      hasUserResizedRef.current = false
      setActiveColWidths(colWidths)
      notifyDevEditExtras()
      return true
    } catch (err) {
      console.error('useSharedColumnWidths: save failed', err)
      return false
    }
  }

  // Dev Edit owns saving: it counts a changed width as an unsaved edit,
  // "Save as version" saves it, "Close" puts it back.
  const devEditRef = useRef({})
  devEditRef.current = {
    getCount: () => (widthsDirty ? 1 : 0),
    save: () => performSaveWidths(),
    discard: () => { hasUserResizedRef.current = false; setColWidths(activeColWidths || defaultColWidths()) },
  }
  useEffect(() => registerDevEditExtra(storageKey, {
    getCount: () => devEditRef.current.getCount(),
    save: () => devEditRef.current.save(),
    discard: () => devEditRef.current.discard(),
  }), [storageKey])
  useEffect(() => { notifyDevEditExtras() }, [widthsDirty])

  // Handles only while Dev Edit is on.
  const [devEditOn, setDevEditOn] = useState(false)
  useEffect(() => subscribeToState((feature, on) => { if (feature === 'devedit') setDevEditOn(on) }), [])
  const handle = col => (devEditOn ? createElement(ColResizeHandle, { onDrag: dx => resizeColumn(col, dx) }) : null)

  // <col> can't take calc() with percentages, so with fixed columns beside
  // them the resizable ones are sized in px from the table's measured width.
  const [tableW, setTableW] = useState(0)
  useEffect(() => {
    if (!fixedExtraPx) return
    const el = tableRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setTableW(el.getBoundingClientRect().width))
    ro.observe(el.parentElement)
    return () => ro.disconnect()
  }, [fixedExtraPx])
  const colgroup = createElement('colgroup', null,
    ...colWidths.map((w, i) => createElement('col', { key: i, style: { width: fixedExtraPx && tableW ? `${(w / 100) * (tableW - fixedExtraPx)}px` : `${w}%` } })),
    ...fixedCols.map((px, i) => createElement('col', { key: `f${i}`, style: { width: px } })),
  )

  return { tableRef, colWidths, resizeColumn, colgroup, handle }
}
