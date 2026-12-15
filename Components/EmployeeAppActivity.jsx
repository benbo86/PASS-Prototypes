import { IconTip, LucideIcon } from './PeopleList'

// App activity row for an employee card (the PersonCard `extra` slot): whether
// app notifications are on, last login, platform/version and whether that is the
// newest app version. Shared by employees/list and employees/invites. Styles are
// the .pl-app-* / .pl-bell* rules in Styles/people-list.css.

const BellIcon = () => (
  <LucideIcon>
    <path d="M10.268 21a2 2 0 0 0 3.464 0" />
    <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />
  </LucideIcon>
)
const BellOffIcon = () => (
  <LucideIcon>
    <path d="M10.268 21a2 2 0 0 0 3.464 0" />
    <path d="M17 17H4a1 1 0 0 1-.74-1.673C4.59 13.956 6 12.499 6 8a6 6 0 0 1 .258-1.742" />
    <path d="m2 2 20 20" />
    <path d="M8.668 3.01A6 6 0 0 1 18 8c0 2.687.77 4.653 1.707 6.05" />
  </LucideIcon>
)
const CheckSmallIcon = () => <LucideIcon size={7} strokeWidth={3}><path d="M20 6 9 17l-5-5" /></LucideIcon>
const CrossSmallIcon = () => <LucideIcon size={7} strokeWidth={3}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></LucideIcon>
const CircleCheckIcon = () => (
  <LucideIcon><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></LucideIcon>
)
const CircleArrowUpIcon = () => (
  <LucideIcon><circle cx="12" cy="12" r="10" /><path d="m16 12-4-4-4 4" /><path d="M12 16V8" /></LucideIcon>
)

// ─── App activity ─────────────────────────────────────────────

// "today", "1 day ago", "16 days ago", "2 months ago"
function ago(days) {
  if (days === 0) return 'today'
  if (days === 1) return '1 day ago'
  if (days < 60) return `${days} days ago`
  return `${Math.floor(days / 30)} months ago`
}

// A login more than a month ago reads red: someone who may not be seeing their
// rota or messages. (Live shows it red; how many days counts as stale is a guess.)
export const STALE_DAYS = 30

// The card's extra row: whether app notifications are on (left, as an icon with
// the meaning on hover) and, right-aligned, when they last logged in and on
// what, plus whether that's the newest version of the app. Everyone gets the
// row, so it lines up across a row of cards.
export default function AppActivity({ app }) {
  return (
    <>
      {app && (app.notificationsOn
        ? (
          <IconTip label="App notifications enabled">
            <span className="pl-bell"><BellIcon /><span className="pl-bell-badge pl-bell-badge--on"><CheckSmallIcon /></span></span>
          </IconTip>
        ) : (
          <IconTip label="App notifications are off">
            <span className="pl-bell"><BellOffIcon /><span className="pl-bell-badge pl-bell-badge--off"><CrossSmallIcon /></span></span>
          </IconTip>
        ))}
      <div className="pl-app-login">
        {app ? (
          <>
            <span className={app.daysAgo >= STALE_DAYS ? 'pl-app-stale' : undefined}>
              Last login {ago(app.daysAgo)} · {app.platform} {app.version}
            </span>
            {app.latest
              ? <IconTip label="Using the latest version of the PASS app" className="pl-version--latest"><CircleCheckIcon /></IconTip>
              : <IconTip label="Update available for the PASS app" className="pl-version--update"><CircleArrowUpIcon /></IconTip>}
          </>
        ) : (
          <span className="pl-app-none">No login information</span>
        )}
      </div>
    </>
  )
}

