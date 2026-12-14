import { useRef, useState } from 'react'
import StatusBar from '../../../Components/StatusBar'
import { STEPS } from './steps'

const SWIPE_FRACTION = 0.2 // drag past 20% of the width to change slide
const FLICK_PX = 40        // or a quick flick of at least this far

export default function Walkthrough() {
  const [index, setIndex] = useState(0)
  const [dragX, setDragX] = useState(0)
  const [dragging, setDragging] = useState(false)
  const start = useRef(null)
  const viewportRef = useRef(null)
  const last = index === STEPS.length - 1

  const onPointerDown = e => {
    start.current = { x: e.clientX, t: Date.now() }
    setDragging(true)
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = e => {
    if (!start.current) return
    let dx = e.clientX - start.current.x
    // Rubber-band at the first and last slide
    if ((index === 0 && dx > 0) || (last && dx < 0)) dx /= 3
    setDragX(dx)
  }
  const endDrag = e => {
    if (!start.current) return
    const dx = e.clientX - start.current.x
    const width = viewportRef.current?.offsetWidth || 1
    const quick = Date.now() - start.current.t < 300 && Math.abs(dx) > FLICK_PX
    if ((dx < -width * SWIPE_FRACTION || (quick && dx < 0)) && !last) setIndex(i => i + 1)
    else if ((dx > width * SWIPE_FRACTION || (quick && dx > 0)) && index > 0) setIndex(i => i - 1)
    start.current = null
    setDragging(false)
    setDragX(0)
  }

  return (
    <div className="screen">
      <StatusBar />
      <div className="fw2-progress" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={index + 1}>
        {STEPS.map((s, i) => (
          <button key={s.key} type="button" aria-label={`Go to step ${i + 1}: ${s.title}`} onClick={() => setIndex(i)} className={`fw2-seg${i === index ? ' fw2-seg--active' : ''}`} />
        ))}
      </div>
      <p className="fw2-count">{index + 1}/{STEPS.length}</p>
      <div
        className="fw2-viewport"
        ref={viewportRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div
          className={`fw2-track${dragging ? ' fw2-track--dragging' : ''}`}
          style={{ transform: `translateX(calc(${-index * 100}% + ${dragX}px))` }}
        >
          {STEPS.map(step => (
            <div className="fw2-step" key={step.key}>
              <div className="fw2-art"><img src={step.image} alt="" draggable={false} className={`fw2-img fw2-img--${step.key}`} /></div>
              <h1 className="fw2-title">{step.title}</h1>
              <p className="fw2-body">{step.body}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="fw2-footer">
        <button className="round-btn primary-btn fw2-next" onClick={() => { if (!last) setIndex(i => i + 1) }}>
          {last ? 'Get started' : 'Next'}
        </button>
        {last
          ? <button className="fw2-skip" onClick={() => setIndex(0)}>Restart</button>
          : <button className="fw2-skip">Skip &gt;&gt;</button>}
      </div>
    </div>
  )
}
