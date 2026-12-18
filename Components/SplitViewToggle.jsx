import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import ToolbarAction from './ToolbarAction'
import { announceState } from './devToolbarBus'
import { IS_SPLIT_PANE, SPLIT_PANE_NAME } from './splitPane'

// Shows two linked prototypes side by side in one tab, e.g. the mobile
// Holidays app next to the web Leave Requests table (both read the same
// Components/leaveRequestsStore.js, so an action in one pane updates the
// other live). A dev toolbar button opens it; the divider drags to resize,
// the toolbar's "View options" dropdown picks Web, Mobile or both.
//
// Each pane is an iframe: this page itself and the linked page. Both are
// named SPLIT_PANE_NAME (see Components/splitPane.js), which hides each
// pane's own dev toolbar and back-link and scales the mobile phone mockup
// to fit, even after the pane navigates to another prototype.
//
//   <SplitViewToggle
//     otherUrl="../../mobile/holidays/?screen=holidays"
//     selfLabel="Leave Requests" otherLabel="Holidays app"
//     buttonLabel="View with mobile"
//     defaultSelfShare={0.65}
//     controls={<>...</>}   // optional: shown in a pill toolbar at the bottom centre
//   />
//
// defaultOpen: open the split the first time a viewer visits. After that the
// view they chose (Web / Mobile / Web and mobile), the divider position and
// the sides are remembered across refreshes and navigating away.
//
// controlsWhenClosed: also show the `controls` pill at the bottom of the page itself
// while the split is closed (for prototypes whose controls have no other home).
//
// floating: for mobile prototypes, whose toolbar is a floating pill — the
// split then covers the whole window (pill included) rather than sitting
// below a full-width bar, and is closed from its own Close button.

const SplitIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="4" width="14" height="10" rx="1.5" />
    <path d="M6 18h6M9 14v4" />
    <rect x="16.5" y="9" width="5.5" height="11" rx="1.5" />
    <path d="M18.5 17.8h1.5" />
  </svg>
)
const ChevronLeftIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z" />
  </svg>
)

const MIN_PANE_PX = 280
const STORAGE_PREFIX = 'split-view:'

function withSplitPaneFlag(url) {
  const u = new URL(url, window.location.href)
  u.searchParams.set('splitpane', '1')
  return u.pathname + u.search
}

// Per-viewer convenience only (open state, divider position, sides), so a
// blocked/empty storage just means the defaults.
function loadPrefs(key, fallback) {
  try { return { ...fallback, ...JSON.parse(localStorage.getItem(STORAGE_PREFIX + key) || '{}') } } catch { return fallback }
}
function savePrefs(key, prefs) {
  try { localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(prefs)) } catch { /* ignore */ }
}

export default function SplitViewToggle({ otherUrl, selfLabel, otherLabel, defaultSelfShare = 0.5, controls = null, floating = false, defaultOpen = false, controlsWhenClosed = false, buttonLabel = 'View options', selfKind = floating ? 'mobile' : 'web' }) {
  const prefsKey = window.location.pathname
  const otherKind = selfKind === 'mobile' ? 'web' : 'mobile'
  const [prefs, setPrefs] = useState(() => {
    const saved = loadPrefs(prefsKey, { open: false, selfShare: defaultSelfShare, selfOnLeft: true })
    return { ...saved, view: saved.view || (saved.open ? 'both' : defaultOpen ? 'both' : 'self') }
  })
  const isOpen = prefs.view !== 'self'
  const [dragging, setDragging] = useState(false)
  const bodyRef = useRef(null)

  // Inside a pane this page reads the same saved prefs as the page hosting
  // the split, so both effects must skip there — otherwise the pane locks
  // its own scrolling (it sees "open") and rewrites the host's prefs.
  useEffect(() => { if (!IS_SPLIT_PANE) savePrefs(prefsKey, prefs) }, [prefsKey, prefs])

  // Dev Mode, Dev Edit and the other tools only work on one page, so the
  // toolbar's Tools menu shows them disabled (Styles/dev-toolbar.css) while
  // both prototypes are side by side.
  useEffect(() => {
    if (IS_SPLIT_PANE || prefs.view !== 'both') return
    document.documentElement.classList.add('split-view-open')
    // Switches off whichever tool is on (each tool turns itself off when another
    // announces it's active), so none shows as active while it's disabled.
    announceState('splitview', true)
    return () => document.documentElement.classList.remove('split-view-open')
  }, [prefs.view])

  // The page underneath doesn't scroll while the split covers it.
  useEffect(() => {
    if (!isOpen || IS_SPLIT_PANE) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [isOpen])

  // A drag blocks pointer input to both panes (split-view.css), so if its
  // end is missed the panes stop scrolling. Embedded browsers such as VS
  // Code's can drop the pointerup, so also end it when the window loses
  // focus or any pointerup reaches the page.
  useEffect(() => {
    if (!dragging) return
    const stop = () => setDragging(false)
    window.addEventListener('pointerup', stop)
    window.addEventListener('blur', stop)
    return () => {
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('blur', stop)
    }
  }, [dragging])

  if (IS_SPLIT_PANE) return null

  const update = patch => setPrefs(p => ({ ...p, ...patch }))
  const leftShare = prefs.selfOnLeft ? prefs.selfShare : 1 - prefs.selfShare

  function setLeftShare(share) {
    const width = bodyRef.current?.clientWidth || window.innerWidth
    const min = Math.min(0.45, MIN_PANE_PX / width)
    const clamped = Math.min(1 - min, Math.max(min, share))
    update({ selfShare: prefs.selfOnLeft ? clamped : 1 - clamped })
  }

  function onDividerPointerDown(e) {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    setDragging(true)
  }
  function onDividerPointerMove(e) {
    if (!dragging) return
    // No button held: the release was missed (see the effect below).
    if (e.pointerType === 'mouse' && e.buttons === 0) { setDragging(false); return }
    const rect = bodyRef.current.getBoundingClientRect()
    setLeftShare((e.clientX - rect.left) / rect.width)
  }
  function onDividerKeyDown(e) {
    const step = e.shiftKey ? 0.1 : 0.02
    if (e.key === 'ArrowLeft') { e.preventDefault(); setLeftShare(leftShare - step) }
    if (e.key === 'ArrowRight') { e.preventDefault(); setLeftShare(leftShare + step) }
  }

  // Panes keep their DOM order and swap visually via CSS `order` — moving
  // an iframe in the DOM would reload it.
  const selfOrder = prefs.selfOnLeft ? 0 : 2
  const otherOrder = prefs.selfOnLeft ? 2 : 0

  return (
    <>
      <ToolbarAction
        icon={<SplitIcon />}
        label={buttonLabel}
        title="Choose which prototypes to show"
        active={isOpen}
        menu={[
          { label: 'Web', checked: prefs.view === (selfKind === 'web' ? 'self' : 'other'), onClick: () => update({ view: selfKind === 'web' ? 'self' : 'other' }) },
          { label: 'Mobile', checked: prefs.view === (selfKind === 'mobile' ? 'self' : 'other'), onClick: () => update({ view: selfKind === 'mobile' ? 'self' : 'other' }) },
          { label: 'Web and mobile', checked: prefs.view === 'both', onClick: () => update({ view: 'both' }) },
        ]}
      />

      {/* controlsWhenClosed: keep the controls pill on the page itself while the split is closed. */}
      {controlsWhenClosed && controls && !isOpen && !IS_SPLIT_PANE && createPortal(
        <div className="split-view-toolbar split-view-toolbar--page" data-devtoolbar-ui="true">{controls}</div>,
        document.body
      )}

      {isOpen && createPortal(
        <div className={`split-view${floating ? ' split-view--floating' : ''}${dragging ? ' split-view--dragging' : ''}`} data-devtoolbar-ui="true">
          <div className="split-view-footer">
            {/* The split covers the page's own back link (and each pane hides
                its own, which would only navigate that half), so the way back
                to the index lives here. Every prototype sits two levels deep. */}
            <a href="../../" className="split-view-back"><ChevronLeftIcon /> Prototypes</a>
          </div>
          {controls && <div className="split-view-toolbar">{controls}</div>}
          <div className="split-view-body" ref={bodyRef}>
            {prefs.view === 'both' && <iframe
              className="split-view-pane"
              name={SPLIT_PANE_NAME}
              title={selfLabel}
              src={withSplitPaneFlag(window.location.href)}
              style={{ order: selfOrder, flexBasis: `${prefs.selfShare * 100}%` }}
            />}
            {prefs.view === 'both' && <div
              className="split-view-divider"
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize panes"
              tabIndex={0}
              style={{ order: 1 }}
              onPointerDown={onDividerPointerDown}
              onPointerMove={onDividerPointerMove}
              onPointerUp={() => setDragging(false)}
              onPointerCancel={() => setDragging(false)}
              onLostPointerCapture={() => setDragging(false)}
              onKeyDown={onDividerKeyDown}
            >
              <span className="split-view-grip" />
            </div>}
            <iframe
              className="split-view-pane"
              name={SPLIT_PANE_NAME}
              title={otherLabel}
              src={withSplitPaneFlag(otherUrl)}
              style={{ order: otherOrder, flexBasis: prefs.view === 'both' ? `${(1 - prefs.selfShare) * 100}%` : '100%' }}
            />
          </div>
        </div>
        , document.body)}
    </>
  )
}
