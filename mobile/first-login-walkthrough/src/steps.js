import {
  HelloIllustration, ScheduleIllustration, TagInIllustration,
  TasksIllustration, TagOutIllustration, MessagesIllustration, MoreIllustration,
} from './illustrations'

export const STEPS = [
  {
    key: 'hello',
    title: 'Welcome to PASSforcare',
    body: 'A quick tour of how to get through a booking, from your first customer to your last. It takes about a minute.',
    Illustration: HelloIllustration,
  },
  {
    key: 'schedule',
    title: 'Your day at a glance',
    body: 'Bookings shows everything you are due to do today. Each booking card shows customer alerts and access details, so you know what to expect before you arrive.',
    Illustration: ScheduleIllustration,
  },
  {
    key: 'tag-in',
    title: 'Tag in when you arrive',
    body: 'Open the booking and tag in when you arrive, by scanning the customer’s QR code, tapping their NFC tag, or entering it manually. It lets the office know you are there safely.',
    Illustration: TagInIllustration,
  },
  {
    key: 'tasks',
    title: 'Record tasks and notes',
    body: 'Tick off each task as you complete it, and add a note about anything the next carer or the office should know.',
    Illustration: TasksIllustration,
  },
  {
    key: 'tag-out',
    title: 'Tag out when you leave',
    body: 'When the booking is finished, tag out. Your time is recorded and the booking is marked as complete.',
    Illustration: TagOutIllustration,
  },
  {
    key: 'messages',
    title: 'Stay in touch',
    body: 'Messages is where the office reaches you, and where you can ask a question at any time.',
    Illustration: MessagesIllustration,
  },
  {
    key: 'more',
    title: 'Other features',
    body: 'Record a conversation and let Assessment Hero draft your assessments. Request holiday, review mileage, plus much more.',
    Illustration: MoreIllustration,
  },
]
