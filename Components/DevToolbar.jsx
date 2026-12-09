import { useEffect, useRef, useState } from 'react'
import passEmblemUrl from '../Images/PASS Emblem.png'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from './firebase'
import { announceSignOutRequest, subscribeToState } from './devToolbarBus'
import { InToolMenu, ToolbarActionsSlot } from './devToolbarMenuContext'
import ResearchLink from './ResearchLink'

const SignOutIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
    <path d="M16 17l5-5-5-5" />
    <path d="M21 12H9" />
  </svg>
)

// Pencil crossed with a ruler (Lucide "pencil-ruler", ISC licence).
const ToolsIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M13 7 8.7 2.7a2.41 2.41 0 0 0-3.4 0L2.7 5.3a2.41 2.41 0 0 0 0 3.4L7 13" />
    <path d="m8 6 2-2" />
    <path d="m18 16 2-2" />
    <path d="m17 11 4.3 4.3c.94.94.94 2.46 0 3.4l-2.6 2.6c-.94.94-2.46.94-3.4 0L11 17" />
    <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />
    <path d="m15 5 4 4" />
  </svg>
)
const ChevronDownIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z" /></svg>
)

// What each tool announces on the bus (announceState) -> the name shown on
// the Tools button while it's on.
const TOOL_NAMES = { devedit: 'Dev Edit', devmode: 'Dev Mode', devcomments: 'Comments' }

// Full-width dev toolbar — hosts Dev Mode/Dev Comments/Dev Edit/Wireframe
// access as one real, normal-flow bar (position:sticky, not fixed — see
// Styles/dev-toolbar.css for why) rather than 4 independently floating
// circular buttons, so it genuinely reserves space at the top of every
// prototype and pushes that prototype's own content below it, instead of
// floating over whatever the prototype renders in its own top-right
// corner. Wire this in wherever the previous four <DevMode>/<DevComments>/
// <DevEdit>/<WireframeToggle> calls used to sit, now as children, and as a
// new *sibling before* the prototype's own root element (not inside it —
// see CLAUDE.md's Prototype conventions for why):
//
//   <>
//     <DevToolbar>
//       <DevEdit containerRef={pageRef} prototypeId={window.location.pathname} />
//       <WireframeToggle />
//       <DevComments containerRef={pageRef} prototypeId={window.location.pathname} />
//       <DevMode containerRef={pageRef} />
//     </DevToolbar>
//     <div className="page" ref={pageRef}>...</div>
//   </>
//
// containerRef/prototypeId still go directly on each tool exactly as
// before — this component only provides the bar's chrome, it doesn't own
// any of their logic. Each tool's own portaled overlays/panels/gates are
// unaffected by being nested here, since portals render to document.body
// regardless of where in the tree they're mounted.
//
// floating={true} (mobile prototypes only): renders as a compact, fixed
// top-right pill instead of a full-width sticky bar — the mobile phone
// mockup is narrow and horizontally centered with the toolbar occupying
// otherwise-empty page background to its right, so pushing it down a
// prototype's own content the way the full-width bar does for web
// prototypes isn't needed here, and would just waste vertical space above
// a mockup that's already much shorter than the viewport. Because it's
// position:fixed (out of document flow), it never actually overlaps the
// centered phone frame either. See Styles/mobile.css's .phone-wrap — it
// does NOT subtract --dev-toolbar-height, unlike every full-width-bar
// consumer, precisely because this variant reserves no flow space.
export default function DevToolbar({ children, floating = false }) {
  const [authUser, setAuthUser] = useState(null)
  // The tools live in a "Tools" dropdown, always mounted (just hidden while
  // closed) so each one's own effects, pins and portaled panels keep
  // running. Labelled page actions (ToolbarAction) sit beside it.
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeTool, setActiveTool] = useState(null)
  const [actionsEl, setActionsEl] = useState(null)
  const menuWrapRef = useRef(null)

  useEffect(() => subscribeToState((feature, isActive) => {
    if (feature === 'splitview') return // only tells the tools to switch off
    setActiveTool((cur) => (isActive ? feature : (cur === feature ? null : cur)))
  }), [])

  // Keyboard shortcuts: press a tool's letter to switch it on or off.
  useEffect(() => {
    const SHORTCUTS = { e: '.devedit-toggle', m: '.devmode-toggle', c: '.devcomments-toggle', w: '.wireframeaccess-toggle', a: '.audit-toggle' }
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.repeat) return
      const sel = SHORTCUTS[e.key.toLowerCase()]
      if (!sel) return
      const t = e.target
      if (t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) return
      const btn = document.querySelector(`.dev-toolbar ${sel}`)
      if (!btn) return
      e.preventDefault()
      btn.click()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e) => { if (menuWrapRef.current && !menuWrapRef.current.contains(e.target)) setMenuOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false) }
    // A click inside an iframe (split-view pane) never reaches this document,
    // but it does blur the window.
    const onBlur = () => setMenuOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('blur', onBlur)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); window.removeEventListener('blur', onBlur) }
  }, [menuOpen])

  // Independent of whether Dev Edit happens to be open right now — Sign
  // Out should be reachable any time the shared session is active, not
  // just while actively editing. See devToolbarBus.js's
  // announceSignOutRequest for why this doesn't call signOut(auth)
  // directly.
  useEffect(() => {
    return onAuthStateChanged(auth, setAuthUser)
  }, [])

  return (
    <div className={`dev-toolbar${floating ? ' dev-toolbar-floating' : ''}`} data-devtoolbar-ui="true">
      <div className="dev-toolbar-brand">
        <img className="dev-toolbar-emblem" src={passEmblemUrl} alt="" />
        <span>PASS Design</span>
      </div>
      <div className="dev-toolbar-items">
        {/* Not wired per prototype: shows itself only where researchLinks.js
            lists research for this page. Sits left of the page actions. */}
        <ResearchLink />
        <div className="dev-toolbar-actions" ref={setActionsEl} />
        <div className="dev-toolbar-menu-wrap" ref={menuWrapRef}>
          <button
            className={`dev-toolbar-menu-trigger${activeTool ? ' active' : ''}`}
            onClick={() => setMenuOpen((o) => !o)}
            aria-haspopup="true"
            aria-expanded={menuOpen}
          >
            <ToolsIcon />
            <span>{TOOL_NAMES[activeTool] || 'Tools'}</span>
            <ChevronDownIcon />
          </button>
          {/* Clicking a tool closes the menu; the tool's own toggle still runs. */}
          <div className={`dev-toolbar-menu${menuOpen ? ' open' : ''}`} onClick={() => setMenuOpen(false)}>
            <InToolMenu.Provider value={true}>
              <ToolbarActionsSlot.Provider value={actionsEl}>
                {children}
              </ToolbarActionsSlot.Provider>
            </InToolMenu.Provider>
          </div>
        </div>
      </div>
      {authUser && (
        <button className="dev-toolbar-signout" onClick={() => announceSignOutRequest()}>
          <SignOutIcon />
          Sign out
        </button>
      )}
    </div>
  )
}
