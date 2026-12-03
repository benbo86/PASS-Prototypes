import { useEffect, useRef, useState } from 'react'
import Tooltip from './Tooltip'
import { IS_SPLIT_PANE, SPLIT_PANE_NAME } from './splitPane'

// Dev toolbar button: shows THIS page in a phone-sized window, so a web
// page's responsive (narrow-viewport) layout can be seen without resizing
// the browser. Unlike the mobile app prototypes' .phone-frame (a mockup of
// the native app), the page loads in an iframe, so its real @media rules
// apply at the phone's width. The iframe reuses splitPane.js's name, so
// inside it the dev toolbar and back-link are hidden (Styles/split-view.css).
// Dev Edit still works there: its toolbar button on this page drives the
// Dev Edit running inside the phone window (see Components/DevEdit.jsx).
//
//   <MobileViewToggle />        // after the other toolbar tools
//
// Needs Styles/mobile-view.css and Styles/split-view.css imported in main.jsx.

const PHONE_W = 393
const PHONE_H = 852
const BEZEL = 13

const PhoneIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
    <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
    <path d="M11 18.5h2" />
  </svg>
)
const CloseIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <polygon points="18 7.2 16.8 6 12 10.8 7.2 6 6 7.2 10.8 12 6 16.8 7.2 18 12 13.2 16.8 18 18 16.8 13.2 12" />
  </svg>
)

function useFitScale(open) {
  const [scale, setScale] = useState(1)
  useEffect(() => {
    if (!open) return
    const update = () => {
      const availH = window.innerHeight - 48 - 48 // toolbar + this window's own bar
      const availW = window.innerWidth - 48
      setScale(Math.min(1, availH / (PHONE_H + BEZEL * 2), availW / (PHONE_W + BEZEL * 2)))
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [open])
  return scale
}

export default function MobileViewToggle() {
  const [open, setOpen] = useState(false)
  const scale = useFitScale(open)

  // Which dev tools are switched on inside the phone (reported by
  // useMobileViewBridge). Escape then belongs to the tool, not this window.
  const activeTools = useRef(new Set())
  useEffect(() => {
    if (!open) return
    const onState = e => {
      if (e.origin !== window.location.origin || e.data?.type !== 'devtool:state') return
      if (e.data.active) activeTools.current.add(e.data.tool); else activeTools.current.delete(e.data.tool)
    }
    // Focus sits inside the phone after a tool button is used, so Escape
    // arrives as a message from there.
    const onEscape = e => {
      if (e.origin !== window.location.origin || e.data?.type !== 'mobileview:escape') return
      if (activeTools.current.size === 0) setOpen(false)
    }
    window.addEventListener('message', onState)
    window.addEventListener('message', onEscape)
    return () => { window.removeEventListener('message', onState); window.removeEventListener('message', onEscape); activeTools.current.clear() }
  }, [open])

  // Inside the phone window: tell the outer page Escape was pressed.
  useEffect(() => {
    if (!IS_SPLIT_PANE || window.parent === window) return
    const onKey = e => { if (e.key === 'Escape') window.parent.postMessage({ type: 'mobileview:escape' }, window.location.origin) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = e => {
      if (e.key !== 'Escape') return
      if (activeTools.current.size > 0) {
        // Pass it to the tool inside the phone instead of closing the view
        const doc = document.querySelector('.mobile-view-frame')?.contentDocument
        doc?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
        return
      }
      setOpen(false)
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [open])

  // Tells the Dev Edit button on this page the phone window has gone, so it
  // stops showing as on.
  useEffect(() => {
    if (!open) return
    return () => window.dispatchEvent(new Event('pass-mobileview-closed'))
  }, [open])

  if (IS_SPLIT_PANE) return null

  const src = (() => {
    const u = new URL(window.location.href)
    u.searchParams.set('splitpane', '1')
    return u.pathname + u.search
  })()

  return (
    <>
      <Tooltip text="Mobile view — see this page at phone width" placement="bottom">
        <button
          className={`dev-toolbar-icon-btn mobile-view-toggle${open ? ' active' : ''}`}
          aria-label="Mobile view"
          onClick={() => setOpen(o => !o)}
        >
          <PhoneIcon />
        </button>
      </Tooltip>

      {open && (
        <div className="mobile-view" data-devtoolbar-ui="true">
          <div className="mobile-view-bar">
            <span className="mobile-view-title">Mobile view · {PHONE_W}px wide</span>
            <button className="mobile-view-close" onClick={() => setOpen(false)}><CloseIcon /> Close</button>
          </div>
          <div className="mobile-view-stage">
            <div
              className="mobile-view-device"
              style={{ width: PHONE_W, height: PHONE_H, transform: `scale(${scale})` }}
            >
              <iframe className="mobile-view-frame" name={SPLIT_PANE_NAME} title="Mobile view" src={src} />
            </div>
          </div>
        </div>
      )}
    </>
  )
}
