import { useContext, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ToolbarActionsSlot } from './devToolbarMenuContext'

const ChevronDownIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z" /></svg>
)

// A labelled button in the dev toolbar, beside the Tools dropdown rather
// than inside it. For things about THIS prototype (e.g. "View with mobile")
// instead of a tool you switch on and off. Render it from any component
// that is a child of DevToolbar; it portals itself into the toolbar's
// actions slot.
//
// With `menu` ([{ label, onClick }]) it becomes a dropdown instead of a
// plain button: the button opens the list and `onClick` is ignored.
export default function ToolbarAction({ icon, label, active = false, onClick, title, menu }) {
  const slot = useContext(ToolbarActionsSlot)
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    // A click inside an iframe (split-view pane) never reaches this document,
    // but it does blur the window.
    const onBlur = () => setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('blur', onBlur)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); window.removeEventListener('blur', onBlur) }
  }, [open])

  if (!slot) return null
  return createPortal(
    <div className="dev-toolbar-action-wrap" ref={wrapRef}>
      <button
        className={`dev-toolbar-action${active ? ' active' : ''}`}
        onClick={menu ? () => setOpen((o) => !o) : onClick}
        title={title}
        aria-haspopup={menu ? 'true' : undefined}
        aria-expanded={menu ? open : undefined}
      >
        {icon}
        <span>{label}</span>
        {menu && <ChevronDownIcon />}
      </button>
      {menu && open && (
        <div className="dev-toolbar-menu open dev-toolbar-action-menu">
          {menu.map((item) => (
            <button key={item.label} className={`dev-toolbar-action-menu-item${item.checked ? ' checked' : ''}`} aria-checked={item.checked} onClick={() => { item.onClick(); setOpen(false) }}>
              {item.label}
              {item.checked && <span className="dev-toolbar-action-menu-tick">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>,
    slot
  )
}
