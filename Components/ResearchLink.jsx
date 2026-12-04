import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { researchForCurrentPage, researchHref } from './researchLinks'

const ResearchIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
    <path d="M9 7h7" />
    <path d="M9 11h5" />
  </svg>
)

const ChevronDownIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 9l6 6 6-6" />
  </svg>
)

const CloseIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)

const ExternalIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 4h6v6" />
    <path d="M20 4l-9 9" />
    <path d="M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" />
  </svg>
)

// The research page in a modal (iframe), so it can be read without leaving
// the prototype. Same-origin, so on load we hide the page's own fixed
// "Prototypes" back-link, which makes no sense inside the modal.
function ResearchModal({ link, onClose }) {
  const href = researchHref(link)

  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  function onLoad(e) {
    try {
      const doc = e.target.contentDocument
      const style = doc.createElement('style')
      style.textContent = '.back-link { display: none !important; }'
      doc.head.appendChild(style)
    } catch { /* cross-origin: leave the page as is */ }
  }

  return createPortal(
    <div className="research-modal-overlay" data-devtoolbar-ui="true" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="research-modal" role="dialog" aria-label={link.title}>
        <div className="research-modal-header">
          <span className="research-modal-title">{link.title}</span>
          <a className="research-modal-open" href={href} target="_blank" rel="noreferrer">
            Open in new tab <ExternalIcon />
          </a>
          <button type="button" className="research-modal-close" onClick={onClose} aria-label="Close research">
            <CloseIcon />
          </button>
        </div>
        <iframe className="research-modal-frame" src={href} title={link.title} onLoad={onLoad} />
      </div>
    </div>,
    document.body
  )
}

// Dev toolbar link to this prototype's research pages (see
// researchLinks.js). Rendered by DevToolbar itself, so prototypes don't
// wire it: at the far left of the web bar, kept apart from the tools as
// it's something to read rather than a mode, and labelled, since an icon
// alone was easy to miss. Hidden when the page has no research. One page
// opens straight into a modal; several open a small menu first. The modal
// has an "Open in new tab" link.
export default function ResearchLink() {
  const links = researchForCurrentPage()
  const [open, setOpen] = useState(false)
  const [modalLink, setModalLink] = useState(null)
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return
    function onDown(e) { if (!wrapRef.current?.contains(e.target)) setOpen(false) }
    function onKey(e) { if (e.key === 'Escape') setOpen(false) }
    // A click inside an iframe (split-view pane) never reaches this document,
    // but it does blur the window.
    const onBlur = () => setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('blur', onBlur)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('blur', onBlur)
    }
  }, [open])

  if (links.length === 0) return null

  const modal = modalLink && <ResearchModal link={modalLink} onClose={() => setModalLink(null)} />

  if (links.length === 1) {
    return (
      <>
        <button type="button" className="dev-toolbar-text-btn research-link" onClick={() => setModalLink(links[0])}>
          <ResearchIcon />
          Research
        </button>
        <span className="dev-toolbar-divider" aria-hidden="true" />
        {modal}
      </>
    )
  }

  return (
    <>
    <div className="research-link-wrap" ref={wrapRef}>
      <button type="button" className={`dev-toolbar-text-btn research-link${open ? ' active' : ''}`} onClick={() => setOpen(o => !o)} aria-expanded={open}>
        <ResearchIcon />
        Research
        <ChevronDownIcon />
      </button>
      {open && (
        <div className="research-menu">
          {links.map(link => (
            <button key={link.href} type="button" className="research-menu-item" onClick={() => { setOpen(false); setModalLink(link) }}>
              {link.title}
            </button>
          ))}
        </div>
      )}
    </div>
    <span className="dev-toolbar-divider" aria-hidden="true" />
    {modal}
    </>
  )
}
