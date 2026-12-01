import { useState, useRef } from 'react'
import SideNav from '../../../Components/SideNav'
import TopNav from '../../../Components/TopNav'
import CustomerProfileNav from '../../../Components/CustomerProfileNav'
import RosteringNav from '../../../Components/RosteringNav'
import DevToolbar from '../../../Components/DevToolbar'
import DevMode from '../../../Components/DevMode'
import DevComments from '../../../Components/DevComments'
import DevEdit from '../../../Components/DevEdit'
import WireframeToggle from '../../../Components/WireframeToggle'
import AuditCapture from '../../../Components/AuditCapture'
import AllocationPanel from './AllocationPanel'
import { METHODS, VISITS, INITIAL_ALLOCATION, fmtGBP, fmtDate } from './data'

const ChevronLeftIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z" />
  </svg>
)
const EditIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
  </svg>
)

const Row = ({ label, value }) => (
  <div className="fa-row">
    <span className="fa-row-label">{label}</span>
    <span className="fa-row-value">{value}</span>
  </div>
)

function amountText(a) {
  const n = parseFloat(a.amount)
  if (a.method === 'weekly') return `${fmtGBP(n)} per week`
  if (a.method === 'percentage') return `${n}%`
  return `${fmtGBP(n)} per hour`
}

export default function App() {
  const pageRef = useRef(null)
  const [allocation, setAllocation] = useState(INITIAL_ALLOCATION)
  const [panelOpen, setPanelOpen] = useState(false)

  const method = METHODS.find(m => m.key === allocation.method)
  const visitNames = VISITS.filter(v => allocation.visitIds.includes(v.id)).map(v => v.title).join(', ')

  return (
    <>
      <DevToolbar>
        <DevEdit containerRef={pageRef} prototypeId={window.location.pathname} />
        <DevMode containerRef={pageRef} />
        <DevComments containerRef={pageRef} prototypeId={window.location.pathname} />
        <WireframeToggle />
        <AuditCapture containerRef={pageRef} />
      </DevToolbar>
      <div className="page" ref={pageRef}>
        <a href="../../" className="back-link"><ChevronLeftIcon /> Prototypes</a>
        <SideNav activeItem="customers" />

        <div className="page-body">
          <TopNav />
          <CustomerProfileNav activeTab="Rostering" />

          <div className="fa-page">
            <div className="fa-header">
              <div className="fa-breadcrumb">Rostering</div>
              <h1 className="fa-title">Funder allocation</h1>
            </div>

            <div className="fa-content">
              <RosteringNav activeItem="funder-allocation" />

              <main className="fa-main">
                <h2 className="fa-heading">Funder allocation</h2>
                <div className="fa-card">
                  <button className="fa-edit-btn" onClick={() => setPanelOpen(true)} aria-label="Edit funder allocation" title="Edit funder allocation" data-devmode-passthrough="true">
                    <EditIcon />
                  </button>
                  <Row label="Allocation method" value={method.summary} />
                  {allocation.method !== 'visit' && (
                    <>
                      <Row label="Contributor" value={allocation.contributor} />
                      <Row label={allocation.method === 'percentage' ? 'Percentage' : allocation.method === 'weekly' ? 'Weekly contribution' : 'Hourly contribution'} value={amountText(allocation)} />
                      {allocation.method === 'weekly' && (
                        <Row label="Always charge the full contribution" value={allocation.fullContribution ? 'Yes' : 'No'} />
                      )}
                      <Row label="Applies to visits" value={visitNames} />
                      <Row label="Start date" value={fmtDate(allocation.startDate)} />
                      <Row label="End date" value={allocation.endDate ? fmtDate(allocation.endDate) : 'Ongoing'} />
                    </>
                  )}
                </div>
              </main>
            </div>
          </div>

          <AllocationPanel
            open={panelOpen}
            allocation={allocation}
            onClose={() => setPanelOpen(false)}
            onSave={a => { setAllocation(a); setPanelOpen(false) }}
          />
        </div>
      </div>
    </>
  )
}
