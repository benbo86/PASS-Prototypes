import { useRef, useState } from 'react'
import DevToolbar from '../../../Components/DevToolbar'
import DevMode from '../../../Components/DevMode'
import DevComments from '../../../Components/DevComments'
import DevEdit from '../../../Components/DevEdit'
import WireframeToggle from '../../../Components/WireframeToggle'
import AuditCapture from '../../../Components/AuditCapture'
import WelcomeScreen from './WelcomeScreen'
import Walkthrough from './Walkthrough'

const ChevronLeftIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z" />
  </svg>
)

const goToBookings = () => { window.location.href = '../tag-in-out/' }

export default function App() {
  // ?sync=fail      first sync fails once (Try again then succeeds)
  // ?previous=1     carer has synced before, so Skip is offered on failure
  // ?screen=walkthrough  jump straight to the walkthrough
  const params = new URLSearchParams(window.location.search)
  const [view, setView] = useState(params.get('screen') === 'walkthrough' ? 'walkthrough' : 'welcome')
  const pageRef = useRef(null)

  return (
    <>
      <DevToolbar floating>
        <DevEdit containerRef={pageRef} prototypeId={window.location.pathname} />
        <DevMode containerRef={pageRef} />
        <DevComments containerRef={pageRef} prototypeId={window.location.pathname} />
        <WireframeToggle />
        <AuditCapture containerRef={pageRef} />
      </DevToolbar>
      <div className="phone-wrap">
        <a href="../../" className="back-link"><ChevronLeftIcon /> Prototypes</a>
        <div className="phone-frame" ref={pageRef}>
          <div className="screen-area">
            {view === 'welcome' && (
              <WelcomeScreen
                failFirst={params.get('sync') === 'fail'}
                previousSync={params.get('previous') === '1'}
                onContinue={({ skip }) => (skip ? goToBookings() : setView('walkthrough'))}
              />
            )}
            {view === 'walkthrough' && <Walkthrough onDone={goToBookings} />}
          </div>
        </div>
      </div>
    </>
  )
}
