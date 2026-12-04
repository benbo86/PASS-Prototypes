import { useEffect, useMemo, useRef, useState } from 'react'
import { loadMobileIconLibrary, loadPassIconLibrary, searchIconify, fetchIconifyIcons } from '../../../Components/iconLibrary'
import { sanitizeSvgMarkup } from '../../../Components/iconSwap'

// Popup from the toolbar's Icons button: the same libraries as Dev Edit's
// icon picker (PASS Icons, Mobile Icons, and an Iconify search once you
// type). Clicking one calls onPick(svgMarkup) and the caller places it.
const MAX_SHOWN = 120

function Grid({ icons, onPick }) {
  return (
    <div className="wf-icon-grid">
      {icons.map((icon, i) => (
        <button
          key={`${icon.hash || icon.name}-${i}`}
          className="wf-icon-cell"
          title={icon.name}
          onClick={() => onPick(icon.svg)}
          // Library markup is sanitised before it reaches the DOM.
          dangerouslySetInnerHTML={{ __html: sanitizeSvgMarkup(icon.svg) }}
        />
      ))}
    </div>
  )
}

export default function IconPicker({ onPick }) {
  const [search, setSearch] = useState('')
  const [pass, setPass] = useState([])
  const [mobile, setMobile] = useState([])
  const [iconify, setIconify] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const debounceRef = useRef(null)

  useEffect(() => {
    loadPassIconLibrary().then(setPass)
    loadMobileIconLibrary().then(setMobile)
  }, [])

  const q = search.trim().toLowerCase()
  const match = (list) => (q ? list.filter((i) => i.name.toLowerCase().includes(q)) : list)
  const passShown = useMemo(() => match(pass), [pass, q]) // eslint-disable-line react-hooks/exhaustive-deps
  const mobileShown = useMemo(() => match(mobile), [mobile, q]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (q.length < 2) { setIconify([]); setError(null); return }
    const controller = new AbortController()
    debounceRef.current = setTimeout(async () => {
      setLoading(true)
      setError(null)
      try {
        const names = await searchIconify(q, { signal: controller.signal })
        setIconify(await fetchIconifyIcons(names.slice(0, 60), { signal: controller.signal }))
      } catch (err) {
        if (err.name !== 'AbortError') setError('Iconify unavailable — PASS and Mobile icons still work')
      } finally {
        setLoading(false)
      }
    }, 300)
    return () => { clearTimeout(debounceRef.current); controller.abort() }
  }, [q])

  return (
    <div className="wf-popup wf-popup-icons">
      <input
        className="wf-icon-search"
        placeholder="Search icons"
        value={search}
        autoFocus
        onChange={(e) => setSearch(e.target.value)}
        onKeyDown={(e) => e.stopPropagation()}
      />
      <div className="wf-icon-scroll">
        {passShown.length > 0 && (
          <>
            <div className="wf-icon-heading">PASS Icons</div>
            <Grid icons={passShown.slice(0, MAX_SHOWN)} onPick={onPick} />
          </>
        )}
        {mobileShown.length > 0 && (
          <>
            <div className="wf-icon-heading">Mobile Icons</div>
            <Grid icons={mobileShown.slice(0, MAX_SHOWN)} onPick={onPick} />
          </>
        )}
        {q.length >= 2 && (
          <>
            <div className="wf-icon-heading">Iconify</div>
            {loading && <div className="wf-icon-note">Searching…</div>}
            {error && <div className="wf-icon-note">{error}</div>}
            {!loading && !error && iconify.length === 0 && <div className="wf-icon-note">No matches</div>}
            <Grid icons={iconify} onPick={onPick} />
          </>
        )}
        {q && passShown.length === 0 && mobileShown.length === 0 && q.length < 2 && <div className="wf-icon-note">Keep typing to search Iconify</div>}
      </div>
    </div>
  )
}
