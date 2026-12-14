import welcome from './images/welcome.png'
import bookings from './images/bookings.png'
import tagIn from './images/tag-in.png'
import tasks from './images/tasks.png'
import tagOut from './images/tag-out.png'
import messaging from './images/messaging.png'

// Copy and illustrations from the App Walkthrough Figma file
// (pm8JzWJj6UFlmMat8vJ4dU). Step 7 ("Other features") is still being designed.
export const STEPS = [
  {
    key: 'hello',
    title: 'Welcome to PASS',
    body: 'A quick tour of how to get through a booking, from your first customer to your last. It takes about a minute.',
    image: welcome,
  },
  {
    key: 'schedule',
    title: 'Your day at a glance',
    body: 'Bookings shows everything you are due to do today. Each booking card shows customer alerts and access details, so you know what to expect before you arrive.',
    image: bookings,
  },
  {
    key: 'tag-in',
    title: 'Tag in when you arrive',
    body: 'Open the booking and tag in when you arrive, by scanning the customer’s QR code, tapping their NFC tag, or entering it manually. It lets the office know you got there safely.',
    image: tagIn,
  },
  {
    key: 'tasks',
    title: 'Record tasks and notes',
    body: 'Tick off each task as you complete it, and add a note about anything the next carer or the office should know.',
    image: tasks,
  },
  {
    key: 'tag-out',
    title: 'Tag out when you leave',
    body: 'When the booking is finished, tag out. Your time is recorded and the booking is marked as complete',
    image: tagOut,
  },
  {
    key: 'messages',
    title: 'Stay in touch',
    body: 'Messages is where the office reaches you, and where you can ask a question at any time.',
    image: messaging,
  },
]
