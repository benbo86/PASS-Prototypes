import { useState } from 'react'
import StatusBar from '../../../Components/StatusBar'

// Mirrors the live Welcome screen (Figma Mobile App 977:8755 / 978:9109):
// a status strip that goes from "Sync in progress" to "Sync complete", the
// System Message, and a Continue button that stays grey until sync is done.
// First login has no earlier sync, so a failed sync blocks the carer: only
// Try again is offered. Skip (when the office allows it) only appears for a
// carer who has synced before (?previous=1).
export default function WelcomeScreen({ failFirst, previousSync, onContinue }) {
  // Starts at "Sync complete" so the prototype doesn't make you wait. The
  // failed state is reached with ?sync=fail, and Try again recovers.
  const [state, setState] = useState(failFirst ? 'failed' : 'complete')

  const strip = {
    complete: { cls: 'fw-sync--complete', label: 'Sync complete' },
    failed: { cls: 'fw-sync--failed', label: 'Sync failed' },
  }[state]

  return (
    <div className="screen">
      <StatusBar />
      <div className="fw-welcome-header">
        <p className="fw-office">BlueBird Chesterfield</p>
        <h1 className="fw-welcome-title">Welcome</h1>
      </div>
      <div className={`fw-sync ${strip.cls}`}>
        <span className="fw-sync-dot" aria-hidden="true" />
        {strip.label}
      </div>
      <div className="fw-welcome-body">
        <h2 className="fw-system-title">System Message</h2>
        {state === 'failed' ? (
          <p>We couldn't finish syncing. Check your connection and try again.</p>
        ) : (
          <p>A new update to the PASS app will be rolling out over the coming days. Keep the app up to date to get the latest improvements.</p>
        )}
      </div>
      <div className="fw-welcome-footer">
        {state === 'failed' ? (
          <>
            <button className="round-btn primary-btn fw-wide" onClick={() => setState('complete')}>Try again</button>
            {previousSync && (
              <button className="round-btn secondary-btn fw-wide" onClick={() => onContinue({ skip: true })}>Skip sync</button>
            )}
          </>
        ) : (
          <button
            className="round-btn primary-btn fw-wide fw-wide--ready"
            onClick={() => onContinue({ skip: false })}
          >
            Continue
          </button>
        )}
      </div>
    </div>
  )
}
