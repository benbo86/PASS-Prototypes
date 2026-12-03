import { useState } from 'react'
import StatusBar from '../../../Components/StatusBar'
import { STEPS } from './steps'

export default function Walkthrough({ onDone }) {
  const [index, setIndex] = useState(0)
  const step = STEPS[index]
  const last = index === STEPS.length - 1
  const { Illustration } = step

  return (
    <div className="screen">
      <StatusBar />
      <div className="fw-bar">
        <span className="fw-step-count">Step {index + 1} of {STEPS.length}</span>
        <button className="fw-skip" onClick={onDone}>Skip</button>
      </div>
      <div className="fw-step" key={step.key}>
        <div className="fw-art"><Illustration /></div>
        <h1 className="fw-title">{step.title}</h1>
        <p className="fw-body">{step.body}</p>
      </div>
      <div className="fw-dots" role="tablist" aria-label="Walkthrough progress">
        {STEPS.map((s, i) => (
          <span key={s.key} className={`fw-dot${i === index ? ' fw-dot--active' : ''}`} />
        ))}
      </div>
      <div className="fw-footer">
        {index > 0 && (
          <button className="round-btn tertiary-btn fw-back" onClick={() => setIndex(i => i - 1)}>Back</button>
        )}
        <button
          className="round-btn primary-btn fw-next"
          onClick={() => (last ? onDone() : setIndex(i => i + 1))}
        >
          {last ? 'Get started' : 'Next'}
        </button>
      </div>
    </div>
  )
}
