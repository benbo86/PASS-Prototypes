import { useCallback, useEffect, useRef, useState } from 'react'
import { IS_SPLIT_PANE } from './splitPane'

// Mobile view (Components/MobileViewToggle.jsx) shows the page in an iframe
// at phone width. A dev tool (Dev Edit, Dev Mode) has to run INSIDE that
// iframe to see its elements and CSS, so its toolbar button on the outer
// page forwards the click there by message, and the inner copy reports its
// on/off state back so the outer button lights up.
//
//   const { remoteActive, handleClick } = useMobileViewBridge('devmode', isActive, toggleActive)
//   <button className={isActive || remoteActive ? ' active' : ''} onClick={handleClick}>
//
// Outside the mobile view (no frame open) handleClick just calls `toggle`.
const FRAME_SELECTOR = '.mobile-view-frame'

export function useMobileViewBridge(tool, active, toggle) {
  const [remoteActive, setRemoteActive] = useState(false)
  const toggleRef = useRef(toggle)
  useEffect(() => { toggleRef.current = toggle })

  // Outer page: mirror the inner tool's state; reset when the phone closes.
  useEffect(() => {
    if (IS_SPLIT_PANE) return
    const onMessage = e => {
      if (e.origin !== window.location.origin) return
      if (e.data?.type === 'devtool:state' && e.data.tool === tool && e.source === document.querySelector(FRAME_SELECTOR)?.contentWindow) {
        setRemoteActive(!!e.data.active)
      }
    }
    const onClosed = () => setRemoteActive(false)
    window.addEventListener('message', onMessage)
    window.addEventListener('pass-mobileview-closed', onClosed)
    return () => { window.removeEventListener('message', onMessage); window.removeEventListener('pass-mobileview-closed', onClosed) }
  }, [tool])

  // Inner page: obey the outer button, and report our own state.
  useEffect(() => {
    if (!IS_SPLIT_PANE || window.parent === window) return
    const onMessage = e => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return
      if (e.data?.type === 'devtool:toggle' && e.data.tool === tool) toggleRef.current?.()
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [tool])
  useEffect(() => {
    if (IS_SPLIT_PANE && window.parent !== window) window.parent.postMessage({ type: 'devtool:state', tool, active }, window.location.origin)
  }, [tool, active])

  const handleClick = useCallback(() => {
    const frame = document.querySelector(FRAME_SELECTOR)
    if (!IS_SPLIT_PANE && frame?.contentWindow) {
      frame.contentWindow.postMessage({ type: 'devtool:toggle', tool }, window.location.origin)
      // Keys (e.g. Escape to leave the tool) should go to the page inside the phone, not this one.
      frame.contentWindow.focus()
    }
    else toggleRef.current?.()
  }, [tool])

  return { remoteActive, handleClick }
}
