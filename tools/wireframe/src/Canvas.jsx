import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import ElementRenderer from './ElementRenderer'
import ArrowLayer from './ArrowLayer'
import SelectionOverlay from './SelectionOverlay'
import ContextMenu from './ContextMenu'
import FontToolbar from './FontToolbar'
import { useCanvasInteraction } from './useCanvasInteraction'
import { computeBoundingBox, groupMembersOf, clampZoom, getElementBox, ZOOM_STEP } from './geometry'

// A genuinely large fixed workspace (true infinite canvas is a much bigger
// architectural change, not warranted here) — combined with zoom below,
// this gives the "small elements in a big open space" feel of Figma/Miro
// without an unbounded-canvas rewrite.
export const CANVAS_WIDTH = 4000
export const CANVAS_HEIGHT = 2800

export default function Canvas({
  canvasRef,
  elements,
  setElements,
  activeTool,
  setActiveTool,
  selectedIds,
  setSelectedIds,
  onDragStart,
  onSendToBack,
  onBringToFront,
  onDelete,
  onToggleLock,
  contextMenu,
  setContextMenu,
  textDefaults,
  onTextPlaced,
  autoEditId,
  onAutoEditConsumed,
  typeEditTarget,
  onTypeEditConsumed,
  zoom,
  setZoom,
  fontToolbarBox,
  fontToolbarValue,
  onFontToolbarChange,
  fontToolbarShowFontControls,
  fontToolbarShowAlignment,
  fontToolbarIsMultiSelect,
  onAlignElements,
  canFill,
  currentFill,
  onFillChange,
  canBorderFill,
  currentStroke,
  onStrokeChange,
  currentStrokeWidth,
  onStrokeWidthChange,
  onDropFiles,
  elementLinkBase,
  focusElementId,
}) {
  const scrollRef = useRef(null)
  // "Copy link to this": elementLinkBase is the wireframe's view link (null
  // until it's been saved); the element id is appended as &el=<id>.
  const [linkNotice, setLinkNotice] = useState(false)
  // Box (canvas-space) of the element a ?el= link points at, outlined briefly.
  const [highlightBox, setHighlightBox] = useState(null)
  const focusedRef = useRef(null)
  // Set by the wheel-zoom handler right before setZoom — applied in the
  // useLayoutEffect below once the DOM has actually re-rendered at the new
  // scale (setting scrollLeft/Top synchronously in the wheel handler itself
  // would race the still-old-scale layout and get clamped incorrectly).
  const pendingScrollRef = useRef(null)

  const {
    onCanvasMouseDown,
    onElementMouseDown,
    onSelectionHandleMouseDown,
    onRotateHandleMouseDown,
    onArrowEndpointMouseDown,
    marqueeRect,
  } = useCanvasInteraction({
    elements, setElements, activeTool, setActiveTool, selectedIds, setSelectedIds, canvasRef, onDragStart,
    textDefaults, onTextPlaced, zoom,
  })

  // Right after a zoom change actually commits to the DOM (new transform
  // scale applied), restore whatever scroll position keeps the
  // zoomed-around point visually anchored — see handleWheel below for how
  // that target is computed.
  useLayoutEffect(() => {
    if (!pendingScrollRef.current || !scrollRef.current) return
    const { left, top } = pendingScrollRef.current
    pendingScrollRef.current = null
    scrollRef.current.scrollLeft = left
    scrollRef.current.scrollTop = top
  }, [zoom])

  // Ctrl/Cmd+scroll (and trackpad pinch, which browsers surface as a wheel
  // event with ctrlKey:true) zooms in/out centered on the cursor — a native
  // listener with { passive: false } is required to preventDefault() the
  // browser's own page-zoom; React's synthetic onWheel can't do that.
  useEffect(() => {
    const scrollEl = scrollRef.current
    if (!scrollEl) return
    function handleWheel(e) {
      if (!(e.ctrlKey || e.metaKey)) return
      e.preventDefault()
      const rect = scrollEl.getBoundingClientRect()
      const cursorOffsetX = e.clientX - rect.left
      const cursorOffsetY = e.clientY - rect.top
      // The canvas-space point currently under the cursor, at the OLD zoom.
      const canvasX = (scrollEl.scrollLeft + cursorOffsetX) / zoom
      const canvasY = (scrollEl.scrollTop + cursorOffsetY) / zoom
      // Proportional (not fixed-step) so a big scroll burst doesn't jump
      // too far — clamped per-tick so it never feels like it teleports.
      const rawDelta = Math.max(-0.2, Math.min(0.2, -e.deltaY * 0.01))
      const newZoom = clampZoom(zoom * (1 + rawDelta))
      if (newZoom === zoom) return
      pendingScrollRef.current = {
        left: canvasX * newZoom - cursorOffsetX,
        top: canvasY * newZoom - cursorOffsetY,
      }
      setZoom(newZoom)
    }
    scrollEl.addEventListener('wheel', handleWheel, { passive: false })
    return () => scrollEl.removeEventListener('wheel', handleWheel)
  }, [zoom, setZoom])

  // Deep link (?view=<id>&el=<elementId>): centre on that element (zooming out
  // if it's big, never in past 100%) and outline it for a few seconds.
  useEffect(() => {
    if (!focusElementId || focusedRef.current === focusElementId) return
    const target = elements.find((e) => e.id === focusElementId)
    const scrollEl = scrollRef.current
    if (!target || !scrollEl) return
    focusedRef.current = focusElementId
    const box = getElementBox(target)
    const cw = scrollEl.clientWidth
    const ch = scrollEl.clientHeight
    const newZoom = clampZoom(Math.min(1, (cw * 0.6) / Math.max(box.w, 1), (ch * 0.6) / Math.max(box.h, 1)))
    const left = (box.x + box.w / 2) * newZoom - cw / 2
    const top = (box.y + box.h / 2) * newZoom - ch / 2
    if (newZoom === zoom) {
      scrollEl.scrollLeft = left
      scrollEl.scrollTop = top
    } else {
      pendingScrollRef.current = { left, top }
      setZoom(newZoom)
    }
    setHighlightBox(box)
    setTimeout(() => setHighlightBox(null), 5000)
  }, [focusElementId, elements, zoom, setZoom])

  const copyElementLink = async (id) => {
    const url = `${elementLinkBase}&el=${encodeURIComponent(id)}`
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      window.prompt('Copy this link', url)
    }
    setLinkNotice(true)
    setTimeout(() => setLinkNotice(false), 2000)
  }

  // An *autoSize* text element (click-placed, no fixed box) committed
  // empty is deleted rather than left as an invisible ghost — covers both
  // "placed it, typed nothing, clicked away" and "cleared existing text
  // back to nothing." A *bound* text box (drawn via click-drag) is
  // deliberately exempt from this — the user explicitly sized a container
  // for text, which is a real, kept decision even before any copy has
  // been typed into it; auto-deleting it on an empty commit would
  // silently discard that placeholder area. `sizePatch` (optional) folds
  // in the real measured w/h for an autoSize text element's confirmed
  // commit — see ElementRenderer.jsx's commit() for why that's measured
  // there rather than here.
  const updateLabel = (id, label, sizePatch) => {
    const el = elements.find((e) => e.id === id)
    if (el?.type === 'text' && el.autoSize && label.trim() === '') {
      setElements((prev) => prev.filter((e) => e.id !== id))
      setSelectedIds((prev) => prev.filter((x) => x !== id))
      return
    }
    setElements((prev) => prev.map((e) => (e.id === id ? { ...e, label, ...(sizePatch || {}) } : e)))
  }

  const closeContextMenu = () => setContextMenu(null)

  const handleContextMenu = (e, el) => {
    e.preventDefault()
    const group = groupMembersOf(el, elements)
    const fullyContained = group.every((id) => selectedIds.includes(id))
    if (!fullyContained) setSelectedIds(group)
    setContextMenu({ x: e.clientX, y: e.clientY, targetId: el.id })
  }

  const handleOverlayContextMenu = (e) => {
    e.preventDefault()
    setContextMenu({ x: e.clientX, y: e.clientY, targetId: null })
  }

  // Double-click (label edit) narrows the selection down to just the one
  // element being edited, even if it was part of a bigger multi-select.
  const handleDoubleClick = (el) => setSelectedIds([el.id])

  const boxElements = elements.filter((el) => el.type !== 'arrow')
  const arrowElements = elements.filter((el) => el.type === 'arrow')

  const soleSelectedEl = selectedIds.length === 1 ? elements.find((el) => el.id === selectedIds[0]) : null
  const isLoneArrowSelected = soleSelectedEl?.type === 'arrow'
  // A freshly-click-placed (autoSize), not-yet-typed-into text element
  // (empty label) must show no bounding box at all until a character
  // lands — otherwise the shared SelectionOverlay's dashed outline +
  // handles would appear the instant it's placed, immediately
  // contradicting "no box until you type." A click-*dragged* text box
  // (autoSize: false) is excluded from this — the user explicitly drew a
  // box, so it shows its selection outline immediately like any other
  // shape, even before anything's typed into it.
  const isLoneEmptyTextSelected = soleSelectedEl?.type === 'text' && soleSelectedEl.autoSize && soleSelectedEl.label === ''
  const selectionBox = selectedIds.length > 0 && !isLoneArrowSelected && !isLoneEmptyTextSelected
    ? computeBoundingBox(elements, selectedIds)
    : null
  // Rotation (and its 4 corner-adjacent handles) is scoped to exactly one
  // selected non-arrow element — arrows already achieve any orientation via
  // their two independent endpoints, and rotating a whole multi-select's
  // bounding box isn't supported (would need to rotate each member about
  // the group's own center, real added complexity with no stated need yet).
  // The element a "Copy link" acts on: the right-clicked one, or the sole selection.
  const linkTargetId = contextMenu ? (contextMenu.targetId || (selectedIds.length === 1 ? selectedIds[0] : null)) : null
  const anySelectedLocked = elements.some((el) => selectedIds.includes(el.id) && el.locked)
  const allSelectedLocked = selectedIds.length > 0 && elements.filter((el) => selectedIds.includes(el.id)).every((el) => el.locked)
  const isSoleRotatableSelected = !!soleSelectedEl && soleSelectedEl.type !== 'arrow' && !isLoneEmptyTextSelected

  return (
    <div
      className="wf-canvas-scroll"
      ref={scrollRef}
      // Image files dragged in from Finder/the desktop. Only claims the drag
      // when it actually carries files, so nothing else is affected.
      onDragOver={(e) => {
        if (!e.dataTransfer?.types?.includes('Files')) return
        e.preventDefault()
        e.dataTransfer.dropEffect = 'copy'
      }}
      onDrop={(e) => {
        const files = [...(e.dataTransfer?.files || [])]
        if (files.length === 0) return
        e.preventDefault()
        const rect = canvasRef.current?.getBoundingClientRect()
        if (!rect) return
        onDropFiles?.(files, { x: (e.clientX - rect.left) / zoom, y: (e.clientY - rect.top) / zoom })
      }}
    >
    <div
      ref={canvasRef}
      className={`wf-canvas wf-tool-${activeTool}`}
      // The layout box stays the true (unscaled) CANVAS_WIDTH/HEIGHT —
      // transform is purely visual, applied on top. Every child below is
      // already absolutely positioned in canvas-space pixels, so they all
      // inherit this same visual scale for free with no per-child changes.
      // transform-origin 0 0 keeps canvas-space (0,0) fixed regardless of
      // zoom level, matching getCanvasPoint's own coordinate conversion.
      style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT, transform: `scale(${zoom})`, transformOrigin: '0 0' }}
      onMouseDown={onCanvasMouseDown}
    >
      {boxElements.map((el) => (
        <ElementRenderer
          key={el.id}
          el={el}
          // .wf-el-selected's own outline is only actually needed to mark
          // an individual member of a MULTI-select — SelectionOverlay below
          // already draws its own identical-looking outline around a SOLE
          // selection's exact box, so showing both there is pure
          // redundancy. For a fixed-size element (rect/ellipse/frame/
          // triangle, or bound text) the two boxes are pixel-identical, so
          // the duplication was invisible; for autoSize text specifically
          // the stored el.w/h (measured from the editing input's own ch-
          // based width approximation, not the true rendered content
          // width — see the "not pixel-perfect" note in FontToolbar/v3.1
          // history) can differ from the live box by a couple of pixels,
          // making the redundant second outline visibly offset from the
          // first — reported as "two bounding boxes."
          isSelected={selectedIds.length > 1 && selectedIds.includes(el.id)}
          // Whether this element has real group siblings (not just a
          // lone/"group of one") — see the onDoubleClick prop below for
          // why this changes what a double-click does.
          isGrouped={!!el.groupId && elements.some((other) => other.id !== el.id && other.groupId === el.groupId)}
          activeTool={activeTool}
          onMouseDown={onElementMouseDown}
          onContextMenu={handleContextMenu}
          onLabelChange={updateLabel}
          onDoubleClick={handleDoubleClick}
          autoEdit={el.id === autoEditId}
          onAutoEditConsumed={onAutoEditConsumed}
          typeEditChar={el.id === typeEditTarget?.id ? typeEditTarget.char : null}
          onTypeEditConsumed={onTypeEditConsumed}
        />
      ))}
      {/* Arrows render as one shared SVG overlay on top of every box
          element — a deliberate simplification over strict cross-type
          DOM interleaving, and the more useful default anyway: arrows
          indicate flow/connections between shapes and should stay visible
          rather than risk being hidden behind whatever they're pointing
          at. Z-order *among* arrows themselves, and *among* box elements
          themselves, still follows array order. */}
      <ArrowLayer
        arrows={arrowElements}
        selectedIds={selectedIds}
        activeTool={activeTool}
        onMouseDown={onElementMouseDown}
        onEndpointMouseDown={onArrowEndpointMouseDown}
        onContextMenu={handleContextMenu}
        onLabelChange={updateLabel}
        onDoubleClick={handleDoubleClick}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        typeEditTarget={typeEditTarget}
        onTypeEditConsumed={onTypeEditConsumed}
      />

      {selectionBox && (
        <SelectionOverlay
          box={selectionBox}
          onHandleMouseDown={onSelectionHandleMouseDown}
          onContextMenu={handleOverlayContextMenu}
          rotation={isSoleRotatableSelected ? (soleSelectedEl.rotation || 0) : 0}
          showRotateHandles={isSoleRotatableSelected}
          locked={anySelectedLocked}
          cornersOnly={elements.filter((el) => selectedIds.includes(el.id)).every((el) => el.type === 'icon')}
          onRotateHandleMouseDown={onRotateHandleMouseDown}
        />
      )}

      {/* Positioned in the same canvas-space coordinates as SelectionOverlay
          above, as a plain child of the already-zoom-scaled .wf-canvas — it
          inherits the current zoom automatically with zero extra math, same
          reasoning as every other overlay here. */}
      {fontToolbarBox && (
        <FontToolbar
          box={fontToolbarBox}
          value={fontToolbarValue}
          onChange={onFontToolbarChange}
          showFontControls={fontToolbarShowFontControls}
          showAlignment={fontToolbarShowAlignment}
          isMultiSelect={fontToolbarIsMultiSelect}
          onAlignElements={onAlignElements}
          canFill={canFill}
          currentFill={currentFill}
          onFillChange={onFillChange}
          canBorderFill={canBorderFill}
          currentStroke={currentStroke}
          onStrokeChange={onStrokeChange}
          currentStrokeWidth={currentStrokeWidth}
          onStrokeWidthChange={onStrokeWidthChange}
        />
      )}

      {highlightBox && (
        <div className="wf-link-highlight" style={{ left: highlightBox.x - 8, top: highlightBox.y - 8, width: highlightBox.w + 16, height: highlightBox.h + 16 }} />
      )}

      {marqueeRect && (
        <div className="wf-marquee" style={{ left: marqueeRect.x, top: marqueeRect.y, width: marqueeRect.w, height: marqueeRect.h }} />
      )}

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          onSendToBack={onSendToBack}
          onBringToFront={onBringToFront}
          onDelete={onDelete}
          onToggleLock={onToggleLock}
          allLocked={allSelectedLocked}
          onCopyLink={linkTargetId ? () => copyElementLink(linkTargetId) : null}
          copyLinkDisabled={!elementLinkBase}
          onClose={closeContextMenu}
        />
      )}
    </div>

      {/* Fixed to the viewport (not the scrolled/scaled canvas), bottom-
          right — clear of the bottom-center Toolbar and top-left
          WireframeMenu. Clicking the percentage resets to 100%. */}
      {linkNotice && <div className="wf-link-notice" role="status">Link copied</div>}
      <div className="wf-zoom-control">
        <button className="wf-zoom-btn" onClick={() => setZoom((z) => clampZoom(z - ZOOM_STEP))} aria-label="Zoom out">−</button>
        <button className="wf-zoom-percent" onClick={() => setZoom(1)} title="Reset to 100%">{Math.round(zoom * 100)}%</button>
        <button className="wf-zoom-btn" onClick={() => setZoom((z) => clampZoom(z + ZOOM_STEP))} aria-label="Zoom in">+</button>
      </div>
    </div>
  )
}
