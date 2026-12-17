// Shared mock threads — single source of truth so the unread-messages
// badge stays in sync between the messaging prototype and any other
// prototype's nav badge (Account tab, "Messages" menu row), same pattern
// as Components/notificationsData.js.

export const THREADS = [
  {
    id: 1,
    title: 'Blue Bird Sheffield — Team Update',
    isBroadcast: true,
    careReceiver: null,
    participants: 'Office',
    lastSender: 'Office',
    lastMessage: "Just a reminder the weekly handover meeting is Thursday at 4pm. Please make sure your visit notes are up to date beforehand.",
    time: '10:42 AM',
    unread: true,
    unreadCount: 1,
    sentByMe: false,
    archivedByCarer: false,
  },
  {
    id: 2,
    title: 'Medication Query',
    careReceiver: null,
    participants: 'Office',
    lastSender: 'Office',
    lastMessage: "Morning Adrianna, just a follow up on Margaret. Did you manage to speak with her son at the visit?",
    time: '9:15 AM',
    unread: true,
    unreadCount: 3,
    sentByMe: false,
    archivedByCarer: false,
  },
  {
    id: 3,
    title: 'Friday Shift — Swap Request',
    careReceiver: null,
    participants: 'Office',
    lastSender: 'Office',
    lastMessage: "No problem at all Adrianna, we'll sort it. Tom will cover your Friday 6th visit.",
    time: 'Yesterday',
    unread: false,
    sentByMe: false,
    archivedByCarer: false,
  },
  {
    id: 5,
    title: 'Attachment Examples',
    careReceiver: null,
    participants: 'Office',
    lastSender: 'Office',
    lastMessage: 'Brilliant, well done everyone! Could you send a clearer team photo for the noticeboard when you can?',
    time: '10:05 AM',
    unread: false,
    sentByMe: false,
    archivedByCarer: false,
  },
  {
    id: 4,
    title: 'Annual Leave — July',
    careReceiver: null,
    participants: 'Office',
    lastSender: 'You',
    lastMessage: "I'd like to request annual leave from 14th July to 18th July if possible.",
    time: 'Mon',
    unread: false,
    sentByMe: true,
    sentNotRead: true,
    archivedByCarer: false,
  },
]

// How many unread messages a thread holds (0 once it's been opened).
export const unreadOf = t => (t.unread ? (t.unreadCount ?? 1) : 0)

// Total unread messages across the carer's threads, archived ones left out.
// This is the number on the Account tab and the Messages row, as on the web
// (total messages, not the number of conversations).
export const totalUnreadMessages = threads =>
  threads.filter(t => !t.archivedByCarer).reduce((sum, t) => sum + unreadOf(t), 0)

// The messaging prototype also seeds an unread group thread and an unread
// message from a manager (default carer view). Their counts live here so the
// Account tab, the Messages row and the inbox all show the same total.
export const GROUP_THREAD_UNREAD = 2
export const MANAGER_THREAD_UNREAD = 2

export const UNREAD_MESSAGES_COUNT = totalUnreadMessages(THREADS) + GROUP_THREAD_UNREAD + MANAGER_THREAD_UNREAD

// The unread state is shared by every mobile prototype (separate pages with
// no backend) through localStorage, like Components/leaveRequestsStore.js.
// The messaging prototype writes each thread's unread count whenever it
// changes; every other page reads it, so the badge on the Account tab and the
// Messages row is the same everywhere, and only drops once threads are opened.
// Until the messaging prototype has written anything, the seeded total shows.
import { useSyncExternalStore } from 'react'

const UNREAD_KEY = 'pass-prototype-messages-unread'
const CHANGE_EVENT = 'pass-prototype-messages-unread-change'

function readStored() {
  try { return JSON.parse(localStorage.getItem(UNREAD_KEY)) } catch { return null }
}

// { [threadId]: unread messages }, archived threads counted as 0.
export function getStoredUnread() {
  const stored = readStored()
  return stored && typeof stored === 'object' ? stored : null
}

export function storeUnread(threads) {
  const map = {}
  threads.forEach(t => { map[t.id] = t.archivedByCarer ? 0 : unreadOf(t) })
  try {
    localStorage.setItem(UNREAD_KEY, JSON.stringify(map))
    window.dispatchEvent(new Event(CHANGE_EVENT))
  } catch { /* ignore */ }
}

function currentTotal() {
  const stored = getStoredUnread()
  return stored ? Object.values(stored).reduce((sum, n) => sum + n, 0) : UNREAD_MESSAGES_COUNT
}

function subscribe(cb) {
  window.addEventListener(CHANGE_EVENT, cb)
  window.addEventListener('storage', cb)
  return () => { window.removeEventListener(CHANGE_EVENT, cb); window.removeEventListener('storage', cb) }
}

// Total unread messages, for the Account tab and the Messages row.
export function useUnreadMessagesCount() {
  return useSyncExternalStore(subscribe, currentTotal)
}
