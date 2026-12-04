import { useCallback, useEffect, useRef, useState } from 'react'
import Toolbar from './Toolbar'
import WireframeMenu from './WireframeMenu'
import FontToolbar from './FontToolbar'
import Canvas from './Canvas'
import { cloneElements, clampZoom, ZOOM_STEP, computeBoundingBox, alignElements, nudgeElements, GRID, makeId, snap, DEFAULT_SIZE } from './geometry'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { collection, query, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore'
import DevComments from '../../../Components/DevComments'
import { prepareIconSvg } from './iconElement'
import { compressImage, placedSize, stripImageSrc, collectImageData, uploadImages, hydrateImages, deleteUnusedImages } from './imageStore'
import { auth, db, SHARED_EMAIL } from '../../../Components/firebase'
import { getStoredAuthor, storeAuthor } from '../../../Components/authorIdentity'
import { getSignInAt, setSignInAt, clearSignInAt, isSessionExpired } from '../../../Components/sharedAuthSession'

const FILLABLE_TYPES = new Set(['frame', 'rect', 'ellipse', 'triangle', 'text', 'icon'])
// Every real element type except Frame — used to gate the floating
// toolbar's font/alignment/text-colour section (Frame's `label` is a
// name badge above the box, not styleable body text).
const FONT_CAPABLE_TYPES = new Set(['text', 'rect', 'ellipse', 'triangle', 'arrow'])
// Types that render a stroke/border. Text used to be excluded here
// (created with stroke:null/strokeWidth:0) since Border Fill only ever
// lived in the bottom toolbar and wasn't offered for text — Ben's own
// "these options should also apply to text objects" ask (moving Fill/
// Border into the floating toolbar) removes that exclusion; ElementRenderer
// already draws a border for any type generically off el.stroke/
// strokeWidth, so no rendering change was needed, only this set.
const STROKEABLE_TYPES = new Set(['frame', 'rect', 'ellipse', 'triangle', 'arrow', 'text', 'image'])
const HISTORY_LIMIT = 50
const DEFAULT_TEXT_STYLE = { fontFamily: 'Barlow', fontWeight: 400, fontStyle: 'normal', fontSize: 16, textAlign: 'left', verticalAlign: 'top', textColor: '#333333' }
// Bare-letter tool shortcuts (no modifier) — Ellipse uses O (circle/oval)
// rather than its own first letter, since Rect/Frame/Text/Arrow already
// claim R/F/T/A and "O" reads more intuitively for a circular shape.
const TOOL_SHORTCUT_KEYS = { r: 'rect', o: 'ellipse', f: 'frame', t: 'text', a: 'arrow' }

function slugify(name) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'untitled'
}

async function postJson(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  })
  return res.json()
}

export default function App() {
  const [elements, setElements] = useState([])
  const [selectedIds, setSelectedIds] = useState([])
  const [activeTool, setActiveTool] = useState('pointer')
  const [contextMenu, setContextMenu] = useState(null) // {x, y} | null
  const [autoEditId, setAutoEditId] = useState(null)
  // { id, char } | null — set by the keydown handler below when a single
  // styleable element is selected and the user just starts typing, without
  // double-clicking first. Consumed the same way autoEditId is (the target
  // element opens editing and seeds its draft with `char`), just triggered
  // by a keystroke instead of the drop/placement moment.
  const [typeEditTarget, setTypeEditTarget] = useState(null)
  const [pendingTextStyle, setPendingTextStyle] = useState(DEFAULT_TEXT_STYLE)
  // View state only — not part of a saved wireframe's JSON, resets to 100%
  // on reload. Lives here (not Canvas.jsx) so this file's own keydown
  // handler can drive the Cmd/Ctrl+=/-/0 shortcuts below with the same
  // single source of truth Canvas.jsx's zoom control/wheel-zoom use.
  const [zoom, setZoom] = useState(1)

  const [wireframeName, setWireframeName] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)
  // Brief post-save confirmation on the Save button itself ("Saved", with a
  // checkmark) — previously a successful save gave no visible feedback at
  // all beyond the button reverting from "Saving…" back to "Save", which
  // looked identical to nothing having happened. justSavedTimeoutRef clears
  // any still-pending revert before starting a new one, so saving twice in
  // quick succession doesn't cut the confirmation short or leave two
  // competing timeouts racing to reset it.
  const [justSaved, setJustSaved] = useState(false)
  const justSavedTimeoutRef = useRef(null)
  const [showExitPrompt, setShowExitPrompt] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  // ── Shared save (Firestore) ── same shared password/Firebase Auth
  // session Components/DevEdit.jsx uses (Components/firebase.js's `auth`,
  // Components/sharedAuthSession.js's expiry helpers) — someone already
  // signed in via Dev Edit on another prototype in the same browser is
  // already signed in here too, no second prompt needed.
  const [authUser, setAuthUser] = useState(null)
  const [authReady, setAuthReady] = useState(false)
  const [authorName, setAuthorName] = useState(getStoredAuthor)
  const [gateStep, setGateStep] = useState(null) // null | 'password' | 'name'
  const [passwordInput, setPasswordInput] = useState('')
  const [passwordError, setPasswordError] = useState(null)
  const [signingIn, setSigningIn] = useState(false)
  const [nameInput, setNameInput] = useState('')
  const isAuthed = !!authUser

  // The open wireframe's shared (Firestore) doc, so a repeated save updates
  // it rather than creating a duplicate. Shared copies are the only
  // wireframes the tool lists and opens (2026-10-09 — previously there were
  // separate local and shared copies, which got confusing). Running
  // locally, each save is also mirrored to wireframes/<name>.json as a
  // silent backup Claude can read, but those files are never listed.
  const [currentFirestoreId, setCurrentFirestoreId] = useState(null)
  const [firestoreFiles, setFirestoreFiles] = useState([])

  const elementsRef = useRef(elements)
  elementsRef.current = elements
  const selectedIdsRef = useRef(selectedIds)
  selectedIdsRef.current = selectedIds
  const activeToolRef = useRef(activeTool)
  activeToolRef.current = activeTool

  // Lifted up from Canvas.jsx (which used to create its own) specifically so
  // the keyboard-paste handler below can convert a screen point (the
  // current viewport's own center, since a keyboard paste has no cursor
  // position of its own to anchor to) into canvas-space coordinates —
  // otherwise identical to how useCanvasInteraction's own getCanvasPoint
  // already does this for every mouse-driven interaction.
  const canvasRef = useRef(null)

  // Plain ref, not state — clipboard contents don't need to trigger a
  // render, only to be read back on the next ⌘V.
  const clipboardRef = useRef(null)
  // How many times ⌘V has been pressed since the last ⌘C — every paste
  // used to clone at the exact same fixed +16/+16 offset from the
  // clipboard's original position, so a 2nd/3rd paste landed exactly on
  // top of the 1st and looked like nothing had happened. Reset on every
  // fresh ⌘C so a new copy always starts its own cascade from scratch.
  const pasteCountRef = useRef(0)
  // An internal ⌘C also writes this marker to the OS clipboard, so ⌘V can
  // tell whether the OS clipboard still holds our own copy or something
  // newer from outside (a screenshot, copied text). Without it, an earlier
  // shape copy would always win over a screenshot taken afterwards. Null
  // when the write failed (no clipboard permission): ⌘V then keeps the
  // old "internal copy wins" behaviour.
  const copyMarkerRef = useRef(null)
  // imageIds already in Firestore's wireframe_images, so a save only
  // uploads new images. Reset whenever a different wireframe is opened.
  const uploadedImagesRef = useRef(new Set())

  // What to do once the dirty-check (showExitPrompt) resolves — set by
  // requestSwitch() before showing the prompt, read by handleExitDiscard/
  // handleExitSave (via saveAndMaybeContinue) once the user decides.
  // { type: 'exit' } | { type: 'load', id } | { type: 'new' } | null.
  // Generalizes what used to be a single boolean (pendingExitAfterSaveRef)
  // only ever meaning "exit" — now the same gate also covers switching to a
  // different saved wireframe or starting a new one.
  const pendingActionRef = useRef(null)

  // What to do once the *auth* gate (gateStep) resolves — separate from the
  // dirty-check above, since it can now be reached from two different
  // places: Save (needs password + a stored author name) and a cloud
  // delete (needs only the password, no name/attribution required to
  // remove something). { type: 'save' } | { type: 'delete', id, name } | null.
  const pendingAuthActionRef = useRef(null)

  // ── Dirty tracking for the exit-confirmation prompt ── captures the
  // mount-time elements reference once, then compares by reference — every
  // real mutation already produces a fresh array via setElements, so this
  // needs no deep-equality. Reset (by re-pointing this ref at the same
  // array just handed to setElements) right after a successful Save, Load,
  // or New.
  const savedSnapshotRef = useRef(elements)
  const isDirty = elements !== savedSnapshotRef.current

  // ── Autosave + remote changes ──
  // The name as last saved, so a rename alone also counts as unsaved.
  const savedNameRef = useRef('')
  const wireframeNameRef = useRef(wireframeName)
  wireframeNameRef.current = wireframeName
  const nameDirty = wireframeName !== savedNameRef.current
  // Identifies this tab's own writes in the live wireframe_saves list, so
  // a snapshot of our own save isn't mistaken for someone else's.
  const sessionIdRef = useRef(makeId())
  // updatedAt (ms) of the newest version of the open wireframe we know of.
  const lastRemoteMsRef = useRef(0)
  // Whether the open wireframe has appeared in the live list yet — so a
  // just-created one isn't mistaken for "deleted by someone else".
  const seenInListRef = useRef(false)
  // Set while this tab is deleting a wireframe, so its own delete isn't
  // reported as someone else's.
  const deletingIdRef = useRef(null)
  // imageIds already written to the local backup, so autosave doesn't
  // resend every image's data each time.
  const localImagesWrittenRef = useRef(new Set())
  // null | { kind: 'changed', authorName } | { kind: 'deleted' }. While
  // set, autosave is paused until the user decides.
  const [remoteConflict, setRemoteConflict] = useState(null)

  // Reached via a prototype's own Wireframe toggle (Components/
  // WireframeToggle.jsx), which opens this page inside an iframe within a
  // modal rather than navigating — ?embedded=1 marks that case. The
  // back-link/exit-flow behave completely differently then (see below):
  // there's no "navigate back," closing means asking the parent page to
  // remove the iframe, via postMessage.
  const isEmbedded = new URLSearchParams(window.location.search).get('embedded') === '1'
  // ?view=<id> opens one shared wireframe read-only (the public share link).
  const viewId = new URLSearchParams(window.location.search).get('view')
  const viewOnly = !!viewId
  const [viewStatus, setViewStatus] = useState(viewOnly ? 'loading' : null) // 'loading' | 'missing' | null
  const viewLoadedRef = useRef(0)
  const viewTokenRef = useRef(0)

  // The one place "leaving this tool" actually happens, however it was
  // reached — every exit call-site (Discard, a save the exit flow
  // triggered, a parent's close request once nothing's unsaved) funnels
  // through this instead of duplicating the isEmbedded branch each time.
  const exitTool = () => {
    if (isEmbedded) {
      window.parent.postMessage({ type: 'wireframe:close' }, window.location.origin)
    } else {
      window.location.href = '../../'
    }
  }

  const selectedFillable = elements.filter((el) => selectedIds.includes(el.id) && FILLABLE_TYPES.has(el.type))
  const canFill = selectedFillable.length > 0
  const currentFill = selectedFillable[0]?.fill || null

  const selectedStrokeable = elements.filter((el) => selectedIds.includes(el.id) && STROKEABLE_TYPES.has(el.type))
  const canBorderFill = selectedStrokeable.length > 0
  const currentStroke = selectedStrokeable[0]?.stroke || null
  const currentStrokeWidth = selectedStrokeable[0]?.strokeWidth ?? 1

  // The one selected element, regardless of type, whenever exactly one is
  // selected — this is what the floating toolbar anchors its box to when
  // nothing else is selected alongside it. Not gated on already having
  // text, so the toolbar doubles as a way to preset style *before* typing
  // (double-click/type-to-edit still opens the actual text edit).
  const selectedSoleEl = selectedIds.length === 1 ? elements.find((el) => el.id === selectedIds[0]) : null
  const isMultiSelect = selectedIds.length > 1
  // Font/alignment/text-colour section — Ben: "have the same options when
  // multiple elements" — now shows for a multi-select too, as long as at
  // least one member is font-capable (mirrors how Fill/Border already
  // bulk-apply across a multi-select below). Frame is still excluded
  // regardless of selection count — its own `label` is a name badge
  // above the box, not styleable body text, so it only ever gets Fill/
  // Border.
  const selectedFontCapable = elements.filter((el) => selectedIds.includes(el.id) && FONT_CAPABLE_TYPES.has(el.type))
  const fontToolbarShowFontControls = selectedFontCapable.length > 0
  // Alignment: hidden only for a *lone* selected arrow (no meaningful
  // "align this text" for a single floating line label) — a multi-select
  // that happens to include an arrow still shows it, since "align these
  // elements to each other" is a perfectly sensible geometric operation
  // regardless of type (see alignElements in geometry.js).
  const fontToolbarShowAlignment = fontToolbarShowFontControls && !(selectedSoleEl?.type === 'arrow')
  // The toolbar itself shows for any single selection (Fill/Border always
  // apply per that one element's own type; Frame gets Fill/Border only),
  // AND for a multi-select where at least one member is fillable/
  // strokeable/font-capable. This is what makes moving Fill/Border out of
  // the bottom Toolbar (Ben: "so I don't have to go to the menu at the
  // bottom of the screen") not a regression for the bulk-apply-to-a-
  // multi-select case that toolbar used to also cover.
  const showContextToolbar = selectedSoleEl != null || (isMultiSelect && (canFill || canBorderFill || fontToolbarShowFontControls))
  // The toolbar floats above the real selection box, so — unlike the old
  // docked panel — it has nothing to anchor to before something is
  // actually selected. Dropped the old "customize defaults for the next
  // placed text" case (armed Text tool, nothing selected yet): a freshly
  // placed element auto-selects immediately, so this only costs one beat,
  // not a real capability, and pendingTextStyle still supplies its fixed
  // defaults.
  const fontToolbarBox = showContextToolbar ? computeBoundingBox(elements, selectedIds) : null
  // For a multi-select, the displayed "current" value is just the first
  // font-capable member's own — same convention selectedFillable[0]/
  // selectedStrokeable[0] already use above for Fill/Border, rather than
  // a genuine mixed-value indicator (not worth the extra complexity for
  // this tool). For font/weight/size/text-colour this is a real (if
  // approximate) preview; for alignment specifically it's not shown at
  // all in multi-select mode — see FontToolbar.jsx's own `isMultiSelect`
  // branch, since clicking an alignment option there triggers an
  // immediate align action instead of reflecting/setting a shared value.
  const fontToolbarValue = fontToolbarShowFontControls
    ? {
        fontFamily: selectedFontCapable[0].fontFamily,
        fontWeight: selectedFontCapable[0].fontWeight,
        fontSize: selectedFontCapable[0].fontSize,
        textAlign: selectedFontCapable[0].textAlign,
        verticalAlign: selectedFontCapable[0].verticalAlign || (selectedFontCapable[0].type === 'text' ? 'top' : 'middle'),
        textColor: selectedFontCapable[0].textColor,
      }
    : null

  // Only ever called while fontToolbarShowFontControls is true (the
  // toolbar section that calls this doesn't render otherwise) — bulk-
  // applies to every selected font-capable element, same "single and
  // multi are the same operation" pattern handleFillChange/
  // handleStrokeChange already use (a single selection is just the N=1
  // case of the same map, no special-casing needed).
  const handleFontChange = (patch) => {
    if (selectedFontCapable.length === 0) return
    pushHistory()
    setElements((prev) => prev.map((el) => (selectedIds.includes(el.id) && FONT_CAPABLE_TYPES.has(el.type) ? { ...el, ...patch } : el)))
  }

  // Ben: "when a vertical alignment option is selected then it should
  // align the elements" — for 2+ selected elements, the same Alignment
  // popup's buttons reposition the elements relative to each other
  // (Figma-style) instead of setting each one's own text/vertical-align
  // field (that meaning stays exactly as before for a single selection —
  // see FontToolbar.jsx's own `isMultiSelect` branch, which decides which
  // of the two this actually calls). Only ever invoked with 2+ selected;
  // a lone element aligning to its own bounding box would be a no-op.
  const handleAlignElements = (axis, mode) => {
    if (selectedIds.length < 2) return
    pushHistory()
    setElements((prev) => alignElements(prev, selectedIds, axis, mode))
  }

  // Ben: "I'd like the ability to paste into a group, so double clicking
  // into the group, pasting and the new element being part of the group."
  // Double-clicking an already-grouped element isolates it as the sole
  // selection (Canvas.jsx's handleDoubleClick — a pre-existing mechanism,
  // not something new added for this) while its own `groupId` stays set —
  // that's the "inside the group" signal this hooks into: whenever the
  // CURRENT selection is exactly one element that already belongs to a
  // group, a paste right after should join that same group rather than
  // landing as an ungrouped sibling on top of it. Read via refs (not the
  // closured selectedIds/elements state) since both paste paths that call
  // this run from the keydown handler, same reasoning as everything else
  // in that handler.
  const contextGroupId = () => {
    const ids = selectedIdsRef.current
    if (ids.length !== 1) return null
    return elementsRef.current.find((el) => el.id === ids[0])?.groupId || null
  }

  // The internal element-clipboard paste (⌘C a shape, ⌘V it back) — pulled
  // out of the keydown handler into its own function specifically so the
  // group-context logic below exists in exactly one place, not duplicated
  // across this handler's two separate ⌘V call sites (the general one and
  // the narrower one that also fires while mid-rename-edit).
  const pasteInternalClipboard = () => {
    pushHistory()
    pasteCountRef.current += 1
    const step = pasteCountRef.current * 16
    const { elements: pasted } = cloneElements(clipboardRef.current, { x: step, y: step })
    // Only join the current context group when the copied elements had none
    // of their own — cloneElements (geometry.js) already remaps a COPIED
    // group's own shared groupId to a fresh one, so pasting a group you
    // copied correctly keeps forming its own distinct new group, unchanged
    // by this. Forcing that case into the current context group too would
    // silently merge two unrelated groups together — a bigger, more
    // surprising change than what was actually asked for.
    const groupId = contextGroupId()
    const finalPasted = groupId && !clipboardRef.current.some((el) => el.groupId)
      ? pasted.map((el) => ({ ...el, groupId }))
      : pasted
    setElements((prev) => [...prev, ...finalPasted])
    setSelectedIds(finalPasted.map((el) => el.id))
  }

  // Ben: "add the ability to paste text straight onto canvas" — ⌘V with
  // nothing internally copied (clipboardRef empty, see the keydown handler
  // below) now falls through to the real OS clipboard instead of being a
  // no-op. `navigator.clipboard.readText()` is async and only reliably
  // resolves without a permission prompt when called directly from a user
  // gesture — the keydown handler calling this synchronously (not awaited)
  // is exactly that gesture.
  //
  // Placed at the current viewport's own center (converted to canvas-space
  // via canvasRef + zoom, the same conversion useCanvasInteraction's own
  // getCanvasPoint does for a mouse position) — a keyboard paste has no
  // cursor position of its own to anchor to, so "wherever you're currently
  // looking" is the only sensible default, same reasoning any design tool
  // uses for a paste with no prior copy on the same canvas.
  //
  // Single-line text becomes an autoSize element (matches a plain click
  // with the Text tool exactly — sized to content, no visible box) with a
  // placeholder w/h from DEFAULT_SIZE.text, corrected the first time it's
  // actually re-edited (ElementRenderer's own commit-time measurement) —
  // the same "wrong until first edit" tolerance a freshly click-placed
  // empty text element already has, not a new gap this introduces.
  // Multi-line text becomes a bound (non-autoSize) box instead, since an
  // autoSize text element's editor is always a single-line <input> (v5) —
  // pasting a paragraph into that would silently collapse every line
  // break; a bound box's <textarea> editor preserves them.
  const viewportCenter = () => {
    const rect = canvasRef.current?.getBoundingClientRect()
    return rect
      ? { x: (window.innerWidth / 2 - rect.left) / zoom, y: (window.innerHeight / 2 - rect.top) / zoom }
      : { x: 200, y: 200 }
  }

  const pasteTextFromClipboard = () => {
    if (!navigator.clipboard?.readText) return
    // Captured synchronously, before the async readText() resolves — the
    // selection at the moment ⌘V was actually pressed is what "pasting
    // into this group" should mean, not whatever it might be by the time
    // the promise settles (nothing else can change it in between in
    // practice, but reading it now is the correct thing regardless).
    const groupId = contextGroupId()
    navigator.clipboard.readText().then((text) => pasteText(text, groupId)).catch(() => {})
  }

  const pasteText = (text, groupId) => {
    const trimmed = text?.trim()
    if (!trimmed) return
    const center = viewportCenter()
    const isMultiline = trimmed.includes('\n')
    const w = isMultiline ? 320 : DEFAULT_SIZE.text.w
    const h = isMultiline ? Math.min(400, Math.max(80, trimmed.split('\n').length * 24 + 16)) : DEFAULT_SIZE.text.h
    const newEl = {
      id: makeId(),
      type: 'text',
      x: snap(center.x - w / 2),
      y: snap(center.y - h / 2),
      w,
      h,
      autoSize: !isMultiline,
      label: trimmed,
      fill: null,
      stroke: null,
      strokeWidth: 0,
      // Same fields (and the same source — pendingTextStyle, whatever the
      // user currently has the Text tool's own defaults set to) a
      // click/drag-placed text element gets in useCanvasInteraction.js —
      // pasting stays consistent with placing text any other way rather
      // than reverting to a fixed, ask-agnostic style.
      fontFamily: pendingTextStyle.fontFamily,
      fontWeight: pendingTextStyle.fontWeight,
      fontStyle: pendingTextStyle.fontStyle,
      fontSize: pendingTextStyle.fontSize,
      textAlign: pendingTextStyle.textAlign,
      textColor: pendingTextStyle.textColor,
      groupId,
      rotation: 0,
      flipX: false,
      flipY: false,
    }
    pushHistory()
    setElements((prev) => [...prev, newEl])
    setSelectedIds([newEl.id])
  }

  // Pasted or dropped image → a new 'image' element, centred on `point`
  // (canvas-space) or on the current viewport. Compressed up front (see
  // imageStore.js) so what's on the canvas is exactly what gets saved.
  const addImageFromBlob = async (blob, point, groupId = null) => {
    try {
      const { dataUrl, width, height } = await compressImage(blob)
      const { w, h } = placedSize(width, height)
      const at = point || viewportCenter()
      const newEl = {
        id: makeId(),
        type: 'image',
        imageId: makeId().replace(/^el_/, 'img_'),
        src: dataUrl,
        x: snap(at.x - w / 2),
        y: snap(at.y - h / 2),
        w,
        h,
        label: '',
        fill: null,
        stroke: null,
        strokeWidth: 0,
        groupId,
        rotation: 0,
        flipX: false,
        flipY: false,
      }
      pushHistory()
      setElements((prev) => [...prev, newEl])
      setSelectedIds([newEl.id])
      setActiveTool('pointer')
    } catch (err) {
      setSaveError(err.message || "Couldn't add that image")
    }
  }

  // Library icon picked from the toolbar → an 'icon' element at the centre
  // of the viewport. Holds its own (sanitised) svg markup, so the saved
  // wireframe never depends on the library or Iconify being reachable.
  const addIcon = (svgString) => {
    const svg = prepareIconSvg(svgString)
    if (!svg) { setSaveError("Couldn't add that icon"); return }
    const size = 48
    const at = viewportCenter()
    const newEl = {
      id: makeId(),
      type: 'icon',
      svg,
      x: snap(at.x - size / 2),
      y: snap(at.y - size / 2),
      w: size,
      h: size,
      label: '',
      fill: null,
      stroke: null,
      strokeWidth: 0,
      groupId: null,
      rotation: 0,
      flipX: false,
      flipY: false,
    }
    pushHistory()
    setElements((prev) => [...prev, newEl])
    setSelectedIds([newEl.id])
    setActiveTool('pointer')
  }

  // Dropped files: images only, stacked slightly so several don't land
  // exactly on top of each other.
  const handleDropFiles = (files, point) => {
    files.filter((f) => f.type.startsWith('image/')).forEach((file, i) => {
      addImageFromBlob(file, { x: point.x + i * 24, y: point.y + i * 24 })
    })
  }

  // Internal ⌘C: remember the elements, and mark the OS clipboard as ours
  // (see copyMarkerRef).
  const copySelection = () => {
    const ids = selectedIdsRef.current
    if (ids.length === 0) return false
    clipboardRef.current = elementsRef.current.filter((el) => ids.includes(el.id))
    pasteCountRef.current = 0
    const marker = `pass-wireframe-copy:${makeId()}`
    copyMarkerRef.current = null
    navigator.clipboard?.writeText?.(marker)
      .then(() => { copyMarkerRef.current = marker })
      .catch(() => {})
    return true
  }

  // ⌘V outside a text field. Order: an image on the OS clipboard, then our
  // own copied elements (if the OS clipboard still holds our marker), then
  // plain text. Falls back to the old behaviour when the clipboard can't
  // be read.
  const pasteFromClipboard = () => {
    const hasInternal = !!clipboardRef.current && clipboardRef.current.length > 0
    if (hasInternal && copyMarkerRef.current === null) { pasteInternalClipboard(); return }
    if (!navigator.clipboard?.read) {
      if (hasInternal) pasteInternalClipboard()
      else pasteTextFromClipboard()
      return
    }
    const groupId = contextGroupId()
    navigator.clipboard.read().then(async (items) => {
      for (const item of items) {
        const imageType = item.types.find((t) => t.startsWith('image/'))
        if (imageType) { addImageFromBlob(await item.getType(imageType), null, groupId); return }
      }
      const textItem = items.find((item) => item.types.includes('text/plain'))
      const text = textItem ? await (await textItem.getType('text/plain')).text() : ''
      if (hasInternal && (text === copyMarkerRef.current || !text.trim())) { pasteInternalClipboard(); return }
      pasteText(text, groupId)
    }).catch(() => {
      if (hasInternal) pasteInternalClipboard()
      else pasteTextFromClipboard()
    })
  }

  // ── Undo: snapshot-based. pushHistory captures a pre-mutation elements
  // snapshot — called once per logical action (once per drag gesture, not
  // per mousemove tick), so an entire drag undoes in a single ⌘Z rather
  // than needing to be repeated per pixel of movement. Takes an optional
  // explicit snapshot (used by useCanvasInteraction's drag handlers, which
  // only decide *whether* to push at drag-END — see the comment on
  // onDragStart below for why) and defaults to the current elements for
  // App.jsx's own instant, non-drag actions (fill/delete/group/ungroup),
  // which push synchronously right before mutating.
  const historyRef = useRef([])
  // Redo — a mirror-image stack, populated only by undo() itself (each undo
  // pushes the state it's moving AWAY from, so redo can come back to it).
  // Any genuinely new action invalidates whatever "future" was there to
  // redo into, so pushHistory (called only by real user actions, never by
  // undo/redo themselves) clears it — same convention every other design
  // tool uses (e.g. Figma: undo, do something new, and the old redo branch
  // is simply gone).
  const redoRef = useRef([])
  const pushHistory = useCallback((snapshot) => {
    historyRef.current.push(snapshot || elementsRef.current)
    if (historyRef.current.length > HISTORY_LIMIT) historyRef.current.shift()
    redoRef.current = []
  }, [])
  const undo = useCallback(() => {
    if (historyRef.current.length === 0) return
    redoRef.current.push(elementsRef.current)
    if (redoRef.current.length > HISTORY_LIMIT) redoRef.current.shift()
    const prev = historyRef.current.pop()
    setElements(prev)
    setSelectedIds([])
  }, [])
  const redo = useCallback(() => {
    if (redoRef.current.length === 0) return
    // Pushed directly onto historyRef, not via pushHistory — going through
    // pushHistory would immediately clear the very redoRef entry this call
    // is in the middle of consuming.
    historyRef.current.push(elementsRef.current)
    if (historyRef.current.length > HISTORY_LIMIT) historyRef.current.shift()
    const next = redoRef.current.pop()
    setElements(next)
    setSelectedIds([])
  }, [])

  // Mirrors Components/DevEdit.jsx's own auth effect exactly — same
  // Firebase project, same self-enforced one-week expiry timestamp, so a
  // session started in either tool is already correctly subject to the
  // other's expiry check.
  useEffect(() => {
    return onAuthStateChanged(auth, (user) => {
      if (user) {
        if (isSessionExpired()) {
          clearSignInAt()
          signOut(auth)
          return
        }
        if (getSignInAt() === null) setSignInAt(Date.now())
      } else {
        clearSignInAt()
      }
      setAuthUser(user)
      setAuthReady(true)
    })
  }, [])

  // Live list of shared (Firestore) saves for this tool, merged into the
  // Load dropdown alongside the local dev-only files.
  useEffect(() => {
    const q = query(collection(db, 'wireframe_saves'))
    const unsub = onSnapshot(q, (snapshot) => {
      const files = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
      files.sort((a, b) => (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0))
      setFirestoreFiles(files)
    }, (err) => console.error('Wireframe tool: shared-save subscription failed', err))
    return unsub
  }, [])

  // View-only link: once the shared list arrives, load the one wireframe.
  // performLoad is defined further down, so call it through a ref-free
  // inline version here (no dirty-check needed — nothing can be unsaved).
  useEffect(() => {
    if (!viewOnly) return
    const match = firestoreFiles.find((f) => f.id === viewId)
    if (!match) {
      // The first snapshot can be empty/partial; only give up once the list has content.
      if (firestoreFiles.length > 0) setViewStatus('missing')
      return
    }
    // Reload whenever the shared copy's save time changes, so an open view
    // link follows edits live. Ignore results that arrive out of order.
    const ms = match.updatedAt?.toMillis?.() ?? 0
    if (viewLoadedRef.current && ms === viewLoadedRef.current) return
    viewLoadedRef.current = ms || 1
    const token = ++viewTokenRef.current
    ;(async () => {
      const { elements: loadedElements } = await hydrateImages(match.elements || [])
      if (token !== viewTokenRef.current) return
      setElements(loadedElements)
      savedSnapshotRef.current = loadedElements
      setWireframeName(match.name || 'Untitled')
      setCurrentFirestoreId(match.id)
      setViewStatus(null)
    })()
  }, [viewOnly, viewId, firestoreFiles])

  // Best-effort secondary safety net for an actual tab close/refresh/typed-
  // URL navigation — browsers always show their own generic wording here
  // regardless of any custom string, so this is not the primary UX; the
  // custom Save/Discard prompt on the in-app back-link (below) is.
  //
  // Reads elementsRef/savedSnapshotRef directly INSIDE the handler, rather
  // than closing over the `isDirty` value from whichever render last ran
  // this effect (previously the dependency here) — a real bug this caused:
  // saveAndMaybeContinue's save-then-navigate sequence updates
  // savedSnapshotRef.current (marking clean) and then calls exitTool()'s
  // `window.location.href = ...` in the very same synchronous/microtask
  // continuation, with no React render in between. Mutating a ref never
  // triggers a re-render, so this effect never got a chance to re-run and
  // re-subscribe with isDirty:false before the navigation fired — the
  // OLD, still-dirty-closured listener was what the browser actually
  // consulted, showing its native "changes may not be saved" dialog even
  // though the save had already genuinely succeeded. Reading both refs
  // fresh at the moment the event actually fires (rather than a value
  // captured at some earlier render) needs no re-subscription at all —
  // registered once, on mount.
  useEffect(() => {
    function handleBeforeUnload(e) {
      if (elementsRef.current === savedSnapshotRef.current) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [])

  // Embedded-in-a-modal only: the parent (Components/WireframeToggle.jsx)
  // owns the modal's visibility, but only this page knows whether it's
  // actually safe to close — so a close attempt (×, scrim, Escape) on the
  // parent side asks first rather than deciding unilaterally. Reuses the
  // exact same isDirty check and exit-prompt UI the standalone back-link
  // already uses; only the *destination* once confirmed (postMessage vs
  // navigate) differs, via exitTool.
  useEffect(() => {
    if (!isEmbedded) return
    function handleMessage(e) {
      if (e.origin !== window.location.origin) return
      if (e.data?.type !== 'wireframe:requestClose') return
      if (isDirty) { pendingActionRef.current = { type: 'exit' }; setShowExitPrompt(true) }
      else exitTool()
    }
    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [isEmbedded, isDirty])

  // ── Keyboard shortcuts ──
  // Escape precedence: close an open context menu → clear the selection →
  // reset an armed draw tool back to pointer. Canceling an in-progress
  // label edit is handled locally by the label input itself (see
  // ElementRenderer.jsx/ArrowLayer.jsx's own onKeyDown, which stops
  // propagation) — by the time a bare Escape reaches this listener, we're
  // guaranteed not to be mid-edit, so there's no separate branch for it
  // here. This is also the only way back to "pointer" now that the
  // Select toolbar button is gone (besides re-clicking an active tool
  // icon, see Toolbar.jsx).
  useEffect(() => {
    function handleKeyDown(e) {
      if (viewOnly) return
      // A non-text control (the font panel's colour-picker/number inputs,
      // a <select>) staying focused after use must NOT count as "typing" —
      // otherwise, e.g., picking a custom text colour leaves the colour
      // <input> focused, and every tool shortcut (R/C/F/T/A) would
      // silently stop working until something else was clicked. Only a
      // genuine text-entry field (a plain text <input> or a <textarea>)
      // should suppress these.
      // Password counts as typing too: it used to be missed, so the
      // save gate's password field lost every R/O/F/T/A keystroke to the
      // tool shortcuts below (and ⌘V/Backspace acted on the canvas instead
      // of the field), making a correct password fail.
      const active = document.activeElement
      const TEXT_INPUT_TYPES = ['text', 'password', 'search', 'email', 'url', 'tel']
      const isTyping = active?.tagName === 'TEXTAREA'
        || (active?.tagName === 'INPUT' && (!active.type || TEXT_INPUT_TYPES.includes(active.type)))

      if (e.key === 'Escape') {
        if (showExitPrompt) { setShowExitPrompt(false); return }
        if (menuOpen) { setMenuOpen(false); return }
        if (contextMenu) { setContextMenu(null); return }
        if (selectedIdsRef.current.length > 0) { setSelectedIds([]); return }
        setActiveTool('pointer')
        return
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && !isTyping) {
        // Capture the ids into a plain local const *before* calling
        // setElements, rather than reading selectedIdsRef.current inside
        // the updater itself — a ref read inside a state updater is
        // unsound under React 18 StrictMode, which can invoke the same
        // updater a second time after other state (and this ref) has
        // already moved on, silently turning "delete these" into a no-op
        // once selectedIdsRef.current had already been reset to [] by the
        // sibling setSelectedIds([]) call below.
        // Locked elements are left alone — unlock them first.
        const lockedIds = new Set(elementsRef.current.filter((el) => el.locked).map((el) => el.id))
        const idsToDelete = selectedIdsRef.current.filter((id) => !lockedIds.has(id))
        if (idsToDelete.length === 0) return
        pushHistory()
        setElements((prev) => prev.filter((el) => !idsToDelete.includes(el.id)))
        setSelectedIds((prev) => prev.filter((id) => !idsToDelete.includes(id)))
        return
      }

      // Arrow-key nudge — Ben: "allow the user to move them using the
      // keyboard arrows". Plain arrow = 1px (fine, unsnapped — the only way
      // to get an element off the otherwise-everywhere 8px grid, until a
      // real grid-snap toggle exists); Shift+arrow = a full GRID step,
      // matching this tool's own established grid unit rather than an
      // arbitrary Figma-style 10px. Excludes every other modifier so it
      // never collides with a future Cmd/Option+arrow shortcut. `e.repeat`
      // (true for the auto-generated events while a key is held) gates
      // history — only the initial press pushes a snapshot, so holding an
      // arrow down to nudge repeatedly undoes as ONE step, the same
      // "one entry per gesture" convention a mouse drag already gets.
      //
      // Guarded by a broader check than the narrow `isTyping` above
      // (textarea/text-input only) — a focused <select> (font family/
      // weight) or a number <input> (font size, stroke thickness) both
      // have their own native arrow-key behaviour (change option / step
      // the value) that this must not steal just because a canvas element
      // also happens to be selected underneath.
      const isArrowKeyFormControl = active?.tagName === 'SELECT' || active?.tagName === 'INPUT' || active?.tagName === 'TEXTAREA'
      if (
        (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')
        && !isArrowKeyFormControl && !e.metaKey && !e.ctrlKey && !e.altKey
      ) {
        const ids = selectedIdsRef.current
        if (ids.length === 0) return
        e.preventDefault()
        const step = e.shiftKey ? GRID : 1
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
        if (!e.repeat) pushHistory()
        setElements((prev) => nudgeElements(prev, ids, dx, dy))
        return
      }

      // ⌘B/⌘I — Ben: "bold or italicise text using the keyboard shortcuts
      // command + b and command + i", working both "when selecting an
      // element/s" and "when editing in the bounding box". Scoped (confirmed
      // via AskUserQuestion) to a whole-element toggle for now, not true
      // per-character rich text — a label here is one plain string with one
      // fontWeight/fontStyle for its entire text, not a set of independently
      // formatted spans, so highlighting only part of the text while editing
      // still toggles the WHOLE element's style rather than just the
      // selected portion. Real per-character rich text (contentEditable,
      // span storage, save/load format changes) is a separate, larger
      // future project. Reads/writes go through refs (elementsRef/
      // selectedIdsRef), not the closured elements/selectedIds state, for
      // the same reason every other shortcut in this handler already does —
      // this effect only resubscribes on a handful of unrelated
      // dependencies (see its own dependency array), so closured state can
      // go stale between re-subscriptions.
      const toggleFontField = (field, nextValue) => {
        const ids = selectedIdsRef.current
        const targets = elementsRef.current.filter((el) => ids.includes(el.id) && FONT_CAPABLE_TYPES.has(el.type))
        if (targets.length === 0) return false
        const newValue = nextValue(targets[0][field])
        pushHistory()
        setElements((prev) => prev.map((el) => (ids.includes(el.id) && FONT_CAPABLE_TYPES.has(el.type) ? { ...el, [field]: newValue } : el)))
        return true
      }
      // Toggles to/from exactly 'Bold' (700) rather than restoring whatever
      // specific weight was active before — this tool's typography model
      // has no separate "remembered previous weight" field, and Medium/
      // Semibold are rare enough starting points that always landing back
      // on Regular (400) is an acceptable simplification over adding one.
      const toggleBold = () => toggleFontField('fontWeight', (w) => (w >= 700 ? 400 : 700))
      const toggleItalic = () => toggleFontField('fontStyle', (s) => (s === 'italic' ? 'normal' : 'italic'))

      // ⌘C/⌘V get a narrower, separate gate from every other Cmd-shortcut
      // below — real bug, reported directly: double-clicking a shape (this
      // tool's own, if unintuitive, way to isolate a single member of a
      // persistent group — see groupMembersOf's own history) immediately
      // opens that shape's label for editing and focuses its input, which
      // made `isTyping` true and silently blocked ⌘C from ever running —
      // "double-click the circle, ⌘C, click away, ⌘V" pasted nothing,
      // because the shape-level clipboard was never actually populated.
      // Scoped specifically to `wf-label-input` (the shared class every
      // element-label editing input carries — rect/ellipse/text/frame/
      // arrow all use it) rather than lifting the isTyping gate globally,
      // so unrelated real text fields (the wireframe name field, save/
      // rename dialogs) keep their normal native copy/paste of typed text,
      // unaffected.
      const isEditingElementLabel = active?.classList?.contains('wf-label-input')
      if ((e.metaKey || e.ctrlKey) && isEditingElementLabel) {
        const key = e.key.toLowerCase()
        if (key === 'c') {
          if (selectedIdsRef.current.length === 0) return
          e.preventDefault()
          copySelection()
          return
        }
        if (key === 'v' && clipboardRef.current && clipboardRef.current.length > 0) {
          e.preventDefault()
          pasteInternalClipboard()
          return
        }
        if (key === 'b') { if (toggleBold()) e.preventDefault(); return }
        if (key === 'i') { if (toggleItalic()) e.preventDefault(); return }
        // No matching clipboard content (⌘V with nothing copied) or some
        // other Cmd-combo while editing a label — fall through to native
        // input behaviour rather than returning early.
      }

      if ((e.metaKey || e.ctrlKey) && !isTyping) {
        const key = e.key.toLowerCase()
        if (key === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return }
        // Zoom shortcuts — preventDefault stops the browser's own native
        // page-zoom, which these keys would otherwise trigger. '=' covers
        // the unshifted key most keyboards report for Cmd/Ctrl+'+'.
        if (key === '=' || key === '+') { e.preventDefault(); setZoom((z) => clampZoom(z + ZOOM_STEP)); return }
        if (key === '-' || key === '_') { e.preventDefault(); setZoom((z) => clampZoom(z - ZOOM_STEP)); return }
        if (key === '0') { e.preventDefault(); setZoom(1); return }
        if (key === 'c') {
          if (selectedIdsRef.current.length === 0) return
          e.preventDefault()
          copySelection()
          return
        }
        if (key === 'v') {
          // Images, our own copied elements and plain text all come through
          // here — see pasteFromClipboard for the order. Repeated internal
          // pastes still cascade 16px each (pasteInternalClipboard).
          e.preventDefault()
          pasteFromClipboard()
          return
        }
        if (key === 'b') { if (toggleBold()) e.preventDefault(); return }
        if (key === 'i') { if (toggleItalic()) e.preventDefault(); return }
        // ⌘⇧L: lock / unlock the selection (same shortcut as Figma).
        if (key === 'l' && e.shiftKey) { e.preventDefault(); toggleLockSelection(); return }
        if (key === 'g') {
          e.preventDefault()
          if (e.shiftKey) {
            const ids = selectedIdsRef.current
            const groupIds = new Set(elementsRef.current.filter((el) => ids.includes(el.id) && el.groupId).map((el) => el.groupId))
            if (groupIds.size === 0) return
            pushHistory()
            setElements((prev) => prev.map((el) => (groupIds.has(el.groupId) ? { ...el, groupId: null } : el)))
          } else {
            const ids = selectedIdsRef.current
            if (ids.length < 2) return
            pushHistory()
            const newGroupId = `g_${Date.now()}_${Math.floor(Math.random() * 1e6)}`
            setElements((prev) => prev.map((el) => (ids.includes(el.id) ? { ...el, groupId: newGroupId } : el)))
          }
        }
        return
      }

      // Typing while a single text/rect/ellipse/triangle/arrow is selected
      // starts editing it with the typed character, no double-click needed
      // first — an explicit ask: select, then just type. Checked (and
      // returns) before the bare-letter tool shortcuts right below, so
      // e.g. typing "r" onto a selected shape edits its text rather than
      // arming the Rect tool; with nothing styleable selected, target is
      // null and the shortcut branch runs exactly as before.
      if (!isTyping && !e.altKey && !e.metaKey && !e.ctrlKey && e.key.length === 1) {
        const ids = selectedIdsRef.current
        const target = ids.length === 1
          ? elementsRef.current.find((el) => el.id === ids[0] && FONT_CAPABLE_TYPES.has(el.type))
          : null
        if (target) {
          e.preventDefault()
          setTypeEditTarget({ id: target.id, char: e.key })
          return
        }
      }

      // Bare-letter tool shortcuts — never fire while typing, and the
      // metaKey/ctrlKey branch above already returned by this point, so
      // there's no risk of colliding with ⌘C/⌘V/⌘Z/⌘G. Also excludes
      // Option, since that's the alt-drag-duplicate modifier
      // (useCanvasInteraction.js), not a shortcut trigger here.
      if (!isTyping && !e.altKey) {
        const toolKey = TOOL_SHORTCUT_KEYS[e.key.toLowerCase()]
        if (toolKey) {
          e.preventDefault()
          setActiveTool(activeToolRef.current === toolKey ? 'pointer' : toolKey)
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [contextMenu, showExitPrompt, menuOpen, pushHistory, undo, redo])

  const handleFillChange = (hex) => {
    if (selectedIds.length === 0) return
    pushHistory()
    setElements((prev) => prev.map((el) => (selectedIds.includes(el.id) && FILLABLE_TYPES.has(el.type) ? { ...el, fill: hex } : el)))
  }

  const handleStrokeChange = (hex) => {
    if (selectedIds.length === 0) return
    pushHistory()
    setElements((prev) => prev.map((el) => (selectedIds.includes(el.id) && STROKEABLE_TYPES.has(el.type)
      // Text is created with strokeWidth:0 (no border UI used to exist for
      // it) — setting a real colour with a 0 width would render invisibly.
      // Only bumps a genuinely-unset width; never touches one already set.
      ? { ...el, stroke: hex, strokeWidth: hex && !el.strokeWidth ? 1 : el.strokeWidth }
      : el)))
  }

  const handleStrokeWidthChange = (width) => {
    if (selectedIds.length === 0) return
    pushHistory()
    setElements((prev) => prev.map((el) => (selectedIds.includes(el.id) && STROKEABLE_TYPES.has(el.type) ? { ...el, strokeWidth: width } : el)))
  }

  const handleDeleteSelection = () => {
    const idsToDelete = selectedIds.filter((id) => !elements.find((el) => el.id === id)?.locked)
    if (idsToDelete.length === 0) return
    pushHistory()
    setElements((prev) => prev.filter((el) => !idsToDelete.includes(el.id)))
    setSelectedIds((prev) => prev.filter((id) => !idsToDelete.includes(id)))
  }

  // Lock/unlock the selection: if everything selected is already locked it
  // unlocks, otherwise it locks the lot. Uses refs so the keyboard shortcut
  // (a long-lived listener) never sees stale state.
  const toggleLockSelection = () => {
    const ids = selectedIdsRef.current
    if (ids.length === 0) return
    const targets = elementsRef.current.filter((el) => ids.includes(el.id))
    const lock = !targets.every((el) => el.locked)
    pushHistory()
    setElements((prev) => prev.map((el) => (ids.includes(el.id) ? { ...el, locked: lock } : el)))
  }

  // z-order for a multi-select/group: splice the whole selected block out
  // (preserving members' relative order) and re-insert it at the array's
  // start/end — still just "array order is z-order," now moving several
  // elements at once.
  const handleBringToFront = () => {
    if (selectedIds.length === 0) return
    pushHistory()
    setElements((prev) => {
      const selected = prev.filter((el) => selectedIds.includes(el.id))
      const rest = prev.filter((el) => !selectedIds.includes(el.id))
      return [...rest, ...selected]
    })
  }
  const handleSendToBack = () => {
    if (selectedIds.length === 0) return
    pushHistory()
    setElements((prev) => {
      const selected = prev.filter((el) => selectedIds.includes(el.id))
      const rest = prev.filter((el) => !selectedIds.includes(el.id))
      return [...selected, ...rest]
    })
  }

  // The actual write — assumes auth is already satisfied (requestSave,
  // below, is the gatekeeper that guarantees this). An empty name defaults
  // to "Untitled" rather than blocking the save at all. Also best-effort
  // mirrors the same content to a local backup file when running locally
  // (silently ignored if unreachable, e.g. on the live site), so Claude can
  // still read a wireframe's JSON straight off disk. Returns true/false so callers (the
  // gate-completion handlers, the exit flow) can react to success.
  // `auto` = called by autosave: never renames an empty name to
  // "Untitled" mid-typing, never recreates a wireframe deleted elsewhere,
  // and doesn't flash the Saved confirmation.
  const performSave = async ({ auto = false } = {}) => {
    if (saving) return false
    const name = auto ? wireframeName.trim() : (wireframeName.trim() || 'Untitled')
    if (!name) return false
    setSaving(true)
    setSaveError(null)
    try {
      // Image data never goes in the wireframe doc itself (1MiB limit) —
      // see imageStore.js. Elements keep only each image's imageId.
      const storedElements = stripImageSrc(elements)
      const payload = { name, authorName: authorName.trim(), elements: storedElements, savedBySession: sessionIdRef.current, updatedAt: serverTimestamp() }
      let firestoreId = currentFirestoreId
      let infoMessage = null
      await uploadImages(elements, uploadedImagesRef.current)
      if (firestoreId) {
        try {
          await updateDoc(doc(db, 'wireframe_saves', firestoreId), payload)
        } catch (err) {
          if (err.code !== 'not-found') throw err
          if (auto) { setRemoteConflict({ kind: 'deleted' }); return false }
          // Someone deleted it while it was open here. The user is
          // explicitly saving what's on screen, so keep their work as a new
          // shared wireframe rather than losing it.
          firestoreId = null
          infoMessage = 'This wireframe had been deleted, so it was saved as a new copy.'
        }
      }
      if (!firestoreId) {
        const ref = await addDoc(collection(db, 'wireframe_saves'), { ...payload, createdAt: serverTimestamp() })
        firestoreId = ref.id
      }
      if (firestoreId !== currentFirestoreId) seenInListRef.current = false
      setCurrentFirestoreId(firestoreId)
      if (!auto) setWireframeName(name)
      savedNameRef.current = name
      savedSnapshotRef.current = elements
      if (!auto) setRemoteConflict(null)
      // Silent local backup (running locally only — the endpoint doesn't
      // exist on the live site). The plugin replaces any older backup of
      // the same firestoreId, so renaming doesn't leave stale files. Only
      // images not already written are sent.
      const newImages = Object.fromEntries(Object.entries(collectImageData(elements)).filter(([id]) => !localImagesWrittenRef.current.has(id)))
      postJson('/__wireframe/save', { fileName: slugify(name), name, elements: storedElements, images: newImages, authorName: authorName.trim(), firestoreId })
        .then((data) => { if (data?.ok) Object.keys(newImages).forEach((id) => localImagesWrittenRef.current.add(id)) })
        .catch(() => {})
      if (infoMessage) setSaveError(infoMessage)
      if (!auto) {
        clearTimeout(justSavedTimeoutRef.current)
        setJustSaved(true)
        justSavedTimeoutRef.current = setTimeout(() => setJustSaved(false), 2000)
      }
      return true
    } catch (err) {
      setSaveError(err.code === 'permission-denied'
        ? "Couldn't save to the shared copy (permission denied). If this wireframe has images, the wireframe_images Firestore rule may not be published yet."
        : (err.message || 'Failed to save'))
      return false
    } finally {
      setSaving(false)
    }
  }

  // Dispatches whatever requestSwitch() stashed once it's actually safe to
  // proceed (either there was nothing to lose, or Discard/Save already
  // resolved that). The single place all three "switch away from the
  // current wireframe" flows converge.
  const runAction = (action) => {
    if (!action) return
    if (action.type === 'exit') exitTool()
    else if (action.type === 'new') performNew()
    else if (action.type === 'load') performLoad(action.id)
  }

  // The one gate every "this would discard unsaved changes" flow goes
  // through — back-link exit, picking a different saved wireframe from the
  // menu, and New. Nothing to lose → just do it; otherwise stash what was
  // requested and show the same Discard/Save prompt exit already used.
  const requestSwitch = (action) => {
    if (isDirty) {
      pendingActionRef.current = action
      setShowExitPrompt(true)
    } else {
      runAction(action)
    }
  }

  // If a save this function triggers succeeds and something was waiting on
  // it (requestSwitch stashed it before opening the prompt/gate), continue
  // on to that now — mirrors Components/DevEdit.jsx's own
  // pendingExitRef/finishExit pairing, generalized beyond just "exit."
  const saveAndMaybeContinue = async () => {
    const ok = await performSave()
    if (ok && pendingActionRef.current) {
      const action = pendingActionRef.current
      pendingActionRef.current = null
      runAction(action)
    }
    return ok
  }

  // The one entry point the exit prompt's Save button calls (there's no
  // longer a standalone Save button in the main UI — see WireframeMenu).
  // Saves immediately if already signed in (and a remembered name is on
  // file); otherwise opens the password/name gate, which resumes the save
  // itself once satisfied (submitPassword/submitName below) — mirrors
  // Components/DevEdit.jsx's toggleActive gate logic exactly.
  const requestSave = () => {
    pendingAuthActionRef.current = { type: 'save' }
    if (!authReady) return
    if (isAuthed && isSessionExpired()) {
      clearSignInAt()
      signOut(auth)
      setGateStep('password')
      return
    }
    if (!isAuthed) { setGateStep('password'); return }
    if (!authorName.trim()) { setGateStep('name'); return }
    saveAndMaybeContinue()
  }

  // Cloud delete needs the same shared sign-in as Save, but never the name
  // step — deleting doesn't attribute anything to anyone.
  const requestDeleteCloud = (id, name) => {
    pendingAuthActionRef.current = { type: 'delete', id, name }
    if (!authReady) return
    if (isAuthed && isSessionExpired()) {
      clearSignInAt()
      signOut(auth)
      setGateStep('password')
      return
    }
    if (!isAuthed) { setGateStep('password'); return }
    performDeleteCloud(id)
  }

  const submitPassword = async () => {
    if (!passwordInput || signingIn) return
    setSigningIn(true)
    setPasswordError(null)
    try {
      await signInWithEmailAndPassword(auth, SHARED_EMAIL, passwordInput)
      setPasswordInput('')
      const pending = pendingAuthActionRef.current
      if (pending?.type === 'delete') {
        setGateStep(null)
        pendingAuthActionRef.current = null
        performDeleteCloud(pending.id)
      } else if (authorName.trim()) {
        setGateStep(null)
        saveAndMaybeContinue()
      } else {
        setGateStep('name')
      }
    } catch {
      setPasswordError('Incorrect password')
    } finally {
      setSigningIn(false)
    }
  }

  const submitName = () => {
    const trimmed = nameInput.trim()
    if (!trimmed) return
    storeAuthor(trimmed)
    setAuthorName(trimmed)
    setGateStep(null)
    pendingAuthActionRef.current = null
    saveAndMaybeContinue()
  }

  const closeGate = () => {
    pendingActionRef.current = null
    pendingAuthActionRef.current = null
    setGateStep(null)
  }

  // The actual load — no dirty-check here, requestLoad (called from
  // WireframeMenu) always routes through requestSwitch first. Only shared
  // wireframes are listed, so `id` is always a wireframe_saves doc id.
  const performLoad = async (id) => {
    setSaveError(null)
    const match = firestoreFiles.find((f) => f.id === id)
    if (!match) { setSaveError('Failed to load'); return }
    const { elements: loadedElements, fromCloud } = await hydrateImages(match.elements || [])
    uploadedImagesRef.current = fromCloud
    setElements(loadedElements)
    savedSnapshotRef.current = loadedElements
    setWireframeName(match.name || 'Untitled')
    savedNameRef.current = match.name || 'Untitled'
    setCurrentFirestoreId(match.id)
    lastRemoteMsRef.current = match.updatedAt?.toMillis?.() ?? 0
    seenInListRef.current = true
    setRemoteConflict(null)
    setSelectedIds([])
    setActiveTool('pointer')
    historyRef.current = []
    redoRef.current = []
    setMenuOpen(false)
  }
  const requestLoad = (id) => requestSwitch({ type: 'load', id })

  const performNew = () => {
    const empty = []
    uploadedImagesRef.current = new Set()
    setElements(empty)
    savedSnapshotRef.current = empty
    setSelectedIds([])
    setWireframeName('')
    savedNameRef.current = ''
    setCurrentFirestoreId(null)
    seenInListRef.current = false
    lastRemoteMsRef.current = 0
    setRemoteConflict(null)
    setActiveTool('pointer')
    setSaveError(null)
    historyRef.current = []
    redoRef.current = []
    setMenuOpen(false)
  }
  const requestNew = () => requestSwitch({ type: 'new' })

  const performDeleteCloud = async (id) => {
    setSaveError(null)
    try {
      const deleted = firestoreFiles.find((f) => f.id === id)
      deletingIdRef.current = id
      await deleteDoc(doc(db, 'wireframe_saves', id))
      // Remove its images from wireframe_images unless another shared
      // wireframe still uses them. Best-effort: a failure here leaves an
      // unused image behind, never breaks the delete itself.
      const others = firestoreFiles.filter((f) => f.id !== id)
      deleteUnusedImages(deleted?.elements || [], others).catch(() => {})
      // Remove its local backup too (running locally only).
      postJson('/__wireframe/delete', { firestoreId: id }).catch(() => {})
      // Deleting the open wireframe starts a fresh blank one rather than
      // leaving the deleted one on screen.
      if (currentFirestoreId === id) performNew()
    } catch (err) {
      setSaveError(err.message || 'Failed to delete')
    }
  }
  const requestDelete = (id, name) => {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return
    requestDeleteCloud(id, name)
  }

  // ── Exit confirmation ── mirrors Components/DevEdit.jsx's own
  // ExitPrompt exactly: same message shape, Discard/Save (no separate
  // Cancel), backdrop-click cancels.
  const handleBackLinkClick = (e) => {
    if (!isDirty) return
    e.preventDefault()
    pendingActionRef.current = { type: 'exit' }
    setShowExitPrompt(true)
  }
  const handleExitDiscard = () => {
    const action = pendingActionRef.current
    pendingActionRef.current = null
    setShowExitPrompt(false)
    runAction(action)
  }
  const handleExitSave = () => {
    setShowExitPrompt(false)
    requestSave()
  }

  // Replaces what's on screen with the latest shared version of the open
  // wireframe (someone else saved it).
  const applyRemoteVersion = async (remote) => {
    const { elements: remoteElements, fromCloud } = await hydrateImages(remote.elements || [])
    fromCloud.forEach((id) => uploadedImagesRef.current.add(id))
    setElements(remoteElements)
    savedSnapshotRef.current = remoteElements
    setWireframeName(remote.name || 'Untitled')
    savedNameRef.current = remote.name || 'Untitled'
    lastRemoteMsRef.current = remote.updatedAt?.toMillis?.() ?? lastRemoteMsRef.current
    setSelectedIds([])
    // Undo would step back into the pre-update version and autosave it
    // over theirs.
    historyRef.current = []
    redoRef.current = []
    setRemoteConflict(null)
  }

  // Watches the live list for changes to the open wireframe made elsewhere.
  // No unsaved changes here → their version loads in quietly. Unsaved
  // changes → autosave pauses and the banner asks. Deleted elsewhere →
  // autosave pauses rather than quietly recreating it.
  useEffect(() => {
    // The view-only link has its own reload (above) and nothing to conflict with.
    if (!currentFirestoreId || viewOnly) return
    const remote = firestoreFiles.find((f) => f.id === currentFirestoreId)
    if (!remote) {
      if (seenInListRef.current && deletingIdRef.current !== currentFirestoreId) setRemoteConflict({ kind: 'deleted' })
      return
    }
    seenInListRef.current = true
    const ms = remote.updatedAt?.toMillis?.() ?? 0
    if (remote.savedBySession === sessionIdRef.current) {
      if (ms) lastRemoteMsRef.current = ms
      return
    }
    if (!ms || ms <= lastRemoteMsRef.current) return
    lastRemoteMsRef.current = ms
    const dirtyNow = elementsRef.current !== savedSnapshotRef.current || wireframeNameRef.current !== savedNameRef.current
    if (dirtyNow) setRemoteConflict({ kind: 'changed', authorName: remote.authorName || 'Someone' })
    else applyRemoteVersion(remote)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firestoreFiles, currentFirestoreId])

  // Autosave: ~2s after the last change, once a wireframe has been saved
  // manually at least once (so trying things out doesn't fill the shared
  // list with drafts) and while signed in. Never prompts for the password
  // mid-drawing — it just pauses, and the Save button says why.
  const sessionValid = isAuthed && !isSessionExpired()
  const canAutosave = !!currentFirestoreId && sessionValid && !remoteConflict
  const hasUnsaved = isDirty || nameDirty
  const performSaveRef = useRef(performSave)
  performSaveRef.current = performSave
  useEffect(() => {
    if (!canAutosave || saving || gateStep || !hasUnsaved) return
    const t = setTimeout(() => performSaveRef.current({ auto: true }), 2000)
    return () => clearTimeout(t)
  }, [elements, wireframeName, canAutosave, saving, gateStep, hasUnsaved])

  // Save straight away when the tab is hidden or closed, rather than
  // waiting out the 2s. Best-effort — a closing tab may not finish.
  const autosaveNowRef = useRef(null)
  autosaveNowRef.current = () => { if (canAutosave && hasUnsaved && !saving) performSaveRef.current({ auto: true }) }
  useEffect(() => {
    const flush = () => { if (document.visibilityState === 'hidden') autosaveNowRef.current() }
    const flushOnLeave = () => autosaveNowRef.current()
    document.addEventListener('visibilitychange', flush)
    window.addEventListener('pagehide', flushOnLeave)
    return () => {
      document.removeEventListener('visibilitychange', flush)
      window.removeEventListener('pagehide', flushOnLeave)
    }
  }, [])

  const saveLabel = saving ? 'saving' : (currentFirestoreId && !hasUnsaved ? 'saved' : 'save')
  const saveHint = currentFirestoreId && hasUnsaved && !sessionValid ? 'Not saved — click Save to sign in' : null

  const handleConflictLoadTheirs = () => {
    const remote = firestoreFiles.find((f) => f.id === currentFirestoreId)
    if (remote) applyRemoteVersion(remote)
  }
  const handleConflictKeepMine = () => {
    setRemoteConflict(null)
    requestSave()
  }
  const handleDeletedSaveAsNew = () => {
    setCurrentFirestoreId(null)
    seenInListRef.current = false
    setRemoteConflict(null)
    requestSave()
  }

  // Newest first. Firestore's updatedAt is a Timestamp.
  const files = firestoreFiles
    .map((f) => ({ id: f.id, name: f.name || 'Untitled', authorName: f.authorName || null, updatedAtMs: f.updatedAt?.toMillis?.() ?? 0 }))
    .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
  // Comments belong to one wireframe, not to this page (every wireframe
  // shares the same URL). A never-saved wireframe has no id, so commenting
  // waits until the first save.
  const commentsKey = currentFirestoreId ? `wireframe:${currentFirestoreId}` : null

  return (
    <div className={`wf-page${viewOnly ? ' wf-viewonly' : ''}`}>
      {viewOnly && (
        <div className="wf-view-bar">
          <span className="wf-view-name">{wireframeName || 'Wireframe'}</span>
          <span className="wf-view-tag">View only</span>
        </div>
      )}
      {viewOnly && viewStatus === 'loading' && <div className="wf-view-message">Loading wireframe…</div>}
      {viewOnly && viewStatus === 'missing' && <div className="wf-view-message">This wireframe isn’t available. It may have been deleted.</div>}
      {/* No back-link at all when embedded in a prototype's modal (see
          Components/WireframeToggle.jsx) — the modal's own close button is
          the affordance there; a "← Prototypes" link inside an iframe that
          isn't really the prototype index would be confusing. */}
      {!isEmbedded && !viewOnly && (
        <a href="../../" className="wf-back-link" onClick={handleBackLinkClick}>← Prototypes</a>
      )}

      {!viewOnly && <WireframeMenu
        wireframeName={wireframeName}
        setWireframeName={setWireframeName}
        menuOpen={menuOpen}
        setMenuOpen={setMenuOpen}
        files={files}
        currentId={currentFirestoreId}
        onSelectFile={requestLoad}
        onNew={requestNew}
        onDelete={requestDelete}
        onSave={requestSave}
        saving={saving}
        justSaved={justSaved}
        saveLabel={saveLabel}
        saveHint={saveHint}
        error={saveError}
        shareUrl={currentFirestoreId ? `${window.location.origin}${window.location.pathname}?view=${currentFirestoreId}` : null}
      />}

      <Canvas
        canvasRef={canvasRef}
        elements={elements}
        setElements={setElements}
        activeTool={activeTool}
        setActiveTool={setActiveTool}
        selectedIds={selectedIds}
        setSelectedIds={setSelectedIds}
        onDragStart={pushHistory}
        onSendToBack={handleSendToBack}
        onBringToFront={handleBringToFront}
        onDelete={handleDeleteSelection}
        onToggleLock={toggleLockSelection}
        contextMenu={contextMenu}
        setContextMenu={setContextMenu}
        textDefaults={pendingTextStyle}
        onTextPlaced={setAutoEditId}
        autoEditId={autoEditId}
        onAutoEditConsumed={() => setAutoEditId(null)}
        typeEditTarget={typeEditTarget}
        onTypeEditConsumed={() => setTypeEditTarget(null)}
        zoom={zoom}
        setZoom={setZoom}
        fontToolbarBox={fontToolbarBox}
        fontToolbarValue={fontToolbarValue}
        onFontToolbarChange={handleFontChange}
        fontToolbarShowFontControls={fontToolbarShowFontControls}
        fontToolbarShowAlignment={fontToolbarShowAlignment}
        fontToolbarIsMultiSelect={isMultiSelect}
        onAlignElements={handleAlignElements}
        canFill={canFill}
        currentFill={currentFill}
        onFillChange={handleFillChange}
        canBorderFill={canBorderFill}
        currentStroke={currentStroke}
        onStrokeChange={handleStrokeChange}
        currentStrokeWidth={currentStrokeWidth}
        onStrokeWidthChange={handleStrokeWidthChange}
        onDropFiles={handleDropFiles}
        elementLinkBase={currentFirestoreId ? `${window.location.origin}${window.location.pathname}?view=${currentFirestoreId}` : null}
        focusElementId={viewOnly && viewStatus === null ? new URLSearchParams(window.location.search).get('el') : null}
      />

      {remoteConflict && !viewOnly && (
        <div className="wf-remote-banner" role="status">
          {remoteConflict.kind === 'changed' ? (
            <>
              <span>{remoteConflict.authorName} just saved changes to this wireframe. Autosave is paused so neither version is lost.</span>
              <button className="wf-tool-btn" onClick={handleConflictLoadTheirs}>Load their version</button>
              <button className="wf-tool-btn wf-primary" onClick={handleConflictKeepMine}>Keep mine</button>
            </>
          ) : (
            <>
              <span>This wireframe was deleted by someone else. Autosave is paused.</span>
              <button className="wf-tool-btn" onClick={performNew}>Close it</button>
              <button className="wf-tool-btn wf-primary" onClick={handleDeletedSaveAsNew}>Save as a new copy</button>
            </>
          )}
        </div>
      )}

      {!viewOnly && <div className="wf-comments-dock">
        {commentsKey ? (
          <DevComments
            key={commentsKey}
            containerRef={canvasRef}
            prototypeId={commentsKey}
            scopeClicksToContainer
            getPinBounds={() => canvasRef.current?.parentElement?.getBoundingClientRect()}
          />
        ) : (
          <button className="dev-toolbar-icon-btn wf-comments-disabled" disabled title="Save this wireframe to add comments" aria-label="Comments (save first)">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
            </svg>
          </button>
        )}
      </div>}

      {!viewOnly && <Toolbar
        activeTool={activeTool}
        setActiveTool={setActiveTool}
        onPickIcon={addIcon}
      />}

      {showExitPrompt && (
        <div className="wf-context-backdrop" onMouseDown={() => setShowExitPrompt(false)}>
          <div className="wf-exit-prompt-box" onMouseDown={(e) => e.stopPropagation()}>
            <div className="wf-exit-prompt-title">You have unsaved changes</div>
            <div className="wf-exit-prompt-actions">
              <button className="wf-tool-btn" onClick={handleExitDiscard}>Discard</button>
              <button className="wf-tool-btn wf-primary" disabled={saving} onClick={handleExitSave}>
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
            {saveError && <div className="wf-toolbar-error">{saveError}</div>}
          </div>
        </div>
      )}

      {gateStep && (
        <div className="wf-context-backdrop" onMouseDown={closeGate}>
          <div className="wf-gate-box" onMouseDown={(e) => e.stopPropagation()}>
            {gateStep === 'password' ? (
              <>
                <div className="wf-gate-title">Enter password to save</div>
                <input
                  className="wf-gate-input"
                  type="password"
                  placeholder="Password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') submitPassword() }}
                  autoFocus
                />
                {passwordError && <div className="wf-toolbar-error">{passwordError}</div>}
                <div className="wf-gate-actions">
                  <button className="wf-tool-btn" onClick={closeGate}>Cancel</button>
                  <button className="wf-tool-btn wf-primary" onClick={submitPassword} disabled={!passwordInput || signingIn}>
                    {signingIn ? 'Checking…' : 'Unlock'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="wf-gate-title">What's your name?</div>
                <input
                  className="wf-gate-input"
                  placeholder="Your name"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') submitName() }}
                  autoFocus
                />
                <div className="wf-gate-actions">
                  <button className="wf-tool-btn" onClick={closeGate}>Cancel</button>
                  <button className="wf-tool-btn wf-primary" onClick={submitName} disabled={!nameInput.trim()}>Continue</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
