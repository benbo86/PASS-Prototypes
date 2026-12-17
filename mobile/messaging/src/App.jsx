import { useState, useRef, useEffect, useImperativeHandle, forwardRef } from 'react'
import { createPortal } from 'react-dom'
import StatusBar from '../../../Components/StatusBar'
import AppNav from '../../../Components/AppNav'
import ScreenSlider from '../../../Components/ScreenSlider'
import AccountScreen from '../../../Components/AccountScreen'
import DevToolbar from '../../../Components/DevToolbar'
import DevMode from '../../../Components/DevMode'
import DevComments from '../../../Components/DevComments'
import DevEdit from '../../../Components/DevEdit'
import WireframeToggle from '../../../Components/WireframeToggle'
import AuditCapture from '../../../Components/AuditCapture'
import ReadReceipt from '../../../Components/ReadReceipt'
import SegmentedToggle from '../../../Components/SegmentedToggle'
import AlertDialog from '../../../Components/AlertDialog'
import BottomSheet from '../../../Components/BottomSheet'
import { THREADS, getStoredUnread, storeUnread, unreadOf, totalUnreadMessages, GROUP_THREAD_UNREAD, MANAGER_THREAD_UNREAD } from '../../../Components/messagesData'
import cqcImg from '../../../Images/CQC Good.jpeg'
import handlingImg from '../../../Images/MOVING-AND-HANDLING-PEOPLE.webp'

// ─── Icons ───────────────────────────────────────────────────

const ChevronLeftIcon = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/>
  </svg>
)
const ChevronRightIcon = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/>
  </svg>
)
const CloseIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
  </svg>
)
const ArchiveIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M20.54 5.23l-1.39-1.68C18.88 3.21 18.47 3 18 3H6c-.47 0-.88.21-1.15.55L3.46 5.23C3.17 5.57 3 6.02 3 6.5V19c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6.5c0-.48-.17-.93-.46-1.27zM12 17.5L6.5 12H10v-2h4v2h3.5L12 17.5zM5.12 5l.81-1h12l.94 1H5.12z"/>
  </svg>
)
const EditIcon = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M5.00125 16.2458L5.00125 18.6099C5.00125 18.8277 5.17234 18.9988 5.39008 18.9988L7.7542 18.9988C7.8553 18.9988 7.9564 18.9599 8.02639 18.8821L16.5185 10.3977L13.6023 7.48146L5.1179 15.9658C5.04013 16.0436 5.00125 16.1369 5.00125 16.2458ZM18.7738 8.1425C19.0771 7.83919 19.0771 7.34926 18.7738 7.04597L16.954 5.22622C16.6507 4.92293 16.1608 4.92293 15.8575 5.22622L14.4344 6.64935L17.3506 9.56562L18.7738 8.1425Z" />
  </svg>
)
const SearchIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
  </svg>
)
const SendIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
  </svg>
)
const AttachIcon = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M16.5 6v11.5c0 2.21-1.79 4-4 4s-4-1.79-4-4V5a2.5 2.5 0 015 0v10.5c0 .55-.45 1-1 1s-1-.45-1-1V6H10v9.5a2.5 2.5 0 005 0V5c0-2.21-1.79-4-4-4S7 2.79 7 5v12.5c0 3.04 2.46 5.5 5.5 5.5s5.5-2.46 5.5-5.5V6h-1.5z"/>
  </svg>
)
const EmojiIcon = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/>
  </svg>
)
const MicIcon = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm-1-9c0-.55.45-1 1-1s1 .45 1 1v6c0 .55-.45 1-1 1s-1-.45-1-1V5zm6 6c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
  </svg>
)
const PhotoIcon = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/>
  </svg>
)
const VideoIcon = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/>
  </svg>
)
const FileIcon = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
  </svg>
)
const BroadcastIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M18 11v2h4v-2h-4zm-2 6.61c.96.71 2.21 1.65 3.2 2.39.4-.53.8-1.07 1.2-1.6-.99-.74-2.24-1.68-3.2-2.4-.4.54-.8 1.08-1.2 1.61zM19.4 5.6c-.4-.53-.8-1.07-1.2-1.6-.99.74-2.24 1.68-3.2 2.4.4.53.8 1.07 1.2 1.6.96-.72 2.21-1.65 3.2-2.4zM4 9c-1.1 0-2 .9-2 2v2c0 1.1.9 2 2 2h1v4h2v-4h1l5 3V6L8 9H4zm11.5 3c0-1.33-.58-2.53-1.5-3.35v6.69c.92-.81 1.5-2.01 1.5-3.34z"/>
  </svg>
)
const PersonIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
  </svg>
)
// Same group icon as web/messaging
const GroupIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
  </svg>
)
const EyeIcon = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zm0 12.5c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>
  </svg>
)
const EditActionIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
  </svg>
)
const CameraIcon = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 15.2a3.2 3.2 0 100-6.4 3.2 3.2 0 000 6.4zM9 2L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z"/>
  </svg>
)
// Path copied from Icons/Warning.svg
const WarningIcon = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M10.27,3.99 C11.04,2.66 12.96,2.66 13.73,3.99 L21.26,17 C22.03,18.33 21.07,20 19.53,20 L4.47,20 C2.93,20 1.97,18.33 2.74,17 Z M12,15 C11.4477153,15 11,15.4477153 11,16 C11,16.5522847 11.4477153,17 12,17 C12.5522847,17 13,16.5522847 13,16 C13,15.4477153 12.5522847,15 12,15 Z M12,7 C11.4477153,7 11,7.44771525 11,8 L11,12 C11,12.5522847 11.4477153,13 12,13 C12.5522847,13 13,12.5522847 13,12 L13,8 C13,7.44771525 12.5522847,7 12,7 Z"/>
  </svg>
)
const DeleteActionIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
  </svg>
)
const ReplyIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z"/>
  </svg>
)
const EllipsisIcon = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>
  </svg>
)
const UnreadBubbleIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/>
    <circle cx="19" cy="5" r="3.5"/>
  </svg>
)
const InfoIcon = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path fillRule="evenodd" d="M12,2 C17.52,2 22,6.48 22,12 C22,17.52 17.52,22 12,22 C6.48,22 2,17.52 2,12 C2,6.48 6.48,2 12,2 Z M10.6662105,9.93690394 L10.581437,9.93690394 C10.1076337,9.93690394 9.72611507,10.3209137 9.72611507,10.7922258 C9.72611507,11.2660291 10.1101248,11.6475478 10.581437,11.6475478 L10.6662105,11.6475478 L10.6662105,16.6348056 L10.5826825,16.6348056 C10.1096134,16.6348056 9.72611507,17.0183039 9.72611507,17.491373 C9.72611507,17.9644422 10.1096134,18.3479405 10.5826825,18.3479405 L13.4173175,18.3479405 C13.8903866,18.3479405 14.2738849,17.9644422 14.2738849,17.491373 C14.2738849,17.0183039 13.8903866,16.6348056 13.4173175,16.6348056 L13.3387717,16.6348056 L13.3362805,10.936904 C13.3360752,10.3847645 12.8884201,9.93727594 12.3362806,9.93727594 L10.6662105,9.93690394 Z M11.8678197,5.65205952 C11.0006244,5.65205952 10.2992557,6.35342819 10.2992557,7.22062354 C10.2992557,8.08781889 11.0006244,8.78918756 11.8678197,8.78918756 C12.7350151,8.78918756 13.4363837,8.08781889 13.4363837,7.22062354 C13.4363837,6.35342819 12.7350151,5.65205952 11.8678197,5.65205952 Z"/>
  </svg>
)
const ArrowLeftIcon = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M4.71969 12.6255L4.73999 12.6499C4.74414 12.6548 4.74834 12.6596 4.75259 12.6644L9.75259 18.2894C10.1195 18.7022 10.7516 18.7393 11.1644 18.3724C11.5771 18.0055 11.6143 17.3734 11.2474 16.9606L7.727 13L18.5 13C19.0523 13 19.5 12.5523 19.5 12C19.5 11.4477 19.0523 11 18.5 11L7.727 11L11.2474 7.03937C11.5861 6.65834 11.5805 6.09046 11.2529 5.71676L11.1644 5.6276C10.7516 5.26068 10.1195 5.29786 9.75259 5.71065L4.75259 11.3356L4.7402 11.3498C4.73323 11.358 4.72639 11.3662 4.71969 11.3746L4.75259 11.3356C4.72265 11.3693 4.69538 11.4045 4.67076 11.441C4.65284 11.4675 4.63629 11.4947 4.62104 11.5227C4.60922 11.5452 4.59534 11.5722 4.5711 11.629C4.56169 11.6537 4.52179 11.7614 4.5 12C4.5 12.1218 4.52179 12.2386 4.56167 12.3465C4.5711 12.3998 4.59534 12.4278 4.62098 12.4771C4.63629 12.5053 4.65284 12.5325 4.67061 12.5589L4.71969 12.6255Z"/>
  </svg>
)
const AddIcon = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M11.916 5.00275L12.0151 5C12.5912 5.00028 13.0705 5.47958 13.0705 6.07082V10.9295H17.9292C18.4906 10.9295 18.9557 11.3634 18.9968 11.9197L19 12.0151C18.9997 12.5912 18.5204 13.0705 17.9292 13.0705H13.0705V17.9292C13.0705 18.4906 12.6366 18.9557 12.0803 18.9968L11.9849 19C11.4088 18.9997 10.9295 18.5204 10.9295 17.9292V13.0705H6.07082C5.5094 13.0705 5.04427 12.6366 5.00323 12.0803L5 11.9849C5.00028 11.4088 5.47958 10.9295 6.07082 10.9295H10.9295V6.07082L10.9351 5.95992C10.9841 5.48574 11.3434 5.10031 11.8101 5.01699L11.916 5.00275Z"/>
  </svg>
)
// Filled circle with the plus cut out, so the header colour shows through.
const AddCircleIcon = ({ size = 32 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12C2 17.523 6.477 22 12 22C17.523 22 22 17.523 22 12C22 6.477 17.523 2 12 2ZM12 6.75C12.552 6.75 13 7.198 13 7.75V11H16.25C16.802 11 17.25 11.448 17.25 12C17.25 12.552 16.802 13 16.25 13H13V16.25C13 16.802 12.552 17.25 12 17.25C11.448 17.25 11 16.802 11 16.25V13H7.75C7.198 13 6.75 12.552 6.75 12C6.75 11.448 7.198 11 7.75 11H11V7.75C11 7.198 11.448 6.75 12 6.75Z"/>
  </svg>
)
const TickIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
  </svg>
)
const PlusIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19 13H13v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
  </svg>
)
const PlayIcon = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M8 5v14l11-7z"/>
  </svg>
)
const SaveIcon = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/>
  </svg>
)
const ShareIcon = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z"/>
  </svg>
)
const ForwardIcon = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 8V4l8 8-8 8v-4H4V8h8z"/>
  </svg>
)
const ChevronDownIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z"/>
  </svg>
)
const ChevronUpIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6 1.41 1.41z"/>
  </svg>
)

// ─── Data ────────────────────────────────────────────────────

const CUSTOMERS = [
  { id: 1,  name: 'Margaret Thompson',  initials: 'MT', hasPhoto: true,  photoColor: '#c4a0d4' },
  { id: 2,  name: 'George Evans',       initials: 'GE', hasPhoto: false },
  { id: 3,  name: 'Dorothy Williams',   initials: 'DW', hasPhoto: true,  photoColor: '#8ab8d4' },
  { id: 4,  name: 'Harold Clarke',      initials: 'HC', hasPhoto: false },
  { id: 5,  name: 'Edith Morrison',     initials: 'EM', hasPhoto: true,  photoColor: '#8aba9e' },
  { id: 6,  name: 'Arthur Bennett',     initials: 'AB', hasPhoto: false },
  { id: 7,  name: 'Florence Harding',   initials: 'FH', hasPhoto: true,  photoColor: '#e898b0' },
  { id: 8,  name: 'Walter Johnson',     initials: 'WJ', hasPhoto: false },
  { id: 9,  name: 'Beatrice Cooper',    initials: 'BC', hasPhoto: true,  photoColor: '#d4a050' },
  { id: 10, name: 'Stanley Moore',      initials: 'SM', hasPhoto: false },
  { id: 11, name: 'Vera Patterson',     initials: 'VP', hasPhoto: true,  photoColor: '#60b8a8' },
  { id: 12, name: 'Reginald Foster',    initials: 'RF', hasPhoto: false },
  { id: 13, name: 'Agnes Lambert',      initials: 'AL', hasPhoto: true,  photoColor: '#a0b868' },
  { id: 14, name: 'Clarence Webb',      initials: 'CW', hasPhoto: false },
  { id: 15, name: 'Mildred Shaw',       initials: 'MS', hasPhoto: true,  photoColor: '#e08858' },
  { id: 16, name: 'Herbert Ellis',      initials: 'HE', hasPhoto: false },
  { id: 17, name: 'Constance Ward',     initials: 'CW', hasPhoto: true,  photoColor: '#b870c8' },
  { id: 18, name: 'Leonard Dixon',      initials: 'LD', hasPhoto: false },
  { id: 19, name: 'Gladys Hunt',        initials: 'GH', hasPhoto: false },
  { id: 20, name: 'Cecil Barnes',       initials: 'CB', hasPhoto: true,  photoColor: '#7090d0' },
]

const THREAD_MESSAGES = {
  1: [
    { id: 1, isMe: false, sender: 'Karen Ashworth', text: "Just a reminder the weekly handover meeting is Thursday at 4pm. Please make sure your visit notes are up to date beforehand.", time: '10:42 AM', day: 'Today' },
  ],
  2: [
    { id: 1, isMe: false, sender: 'Karen Ashworth', text: "Hi Adrianna, I wanted to check in about Margaret Thompson's care visit yesterday. Did she take her evening medication? She mentioned to her son that she thought she might have missed it.", time: '2:34 PM', day: 'Yesterday' },
    { id: 2, isMe: true, text: "Hi Karen, yes I was there until 5pm and she did take all her medication. I've attached my signed visit notes for reference.", time: '2:47 PM', day: 'Yesterday', receipt: 'read', attachments: [{ type: 'file', name: 'Visit_Notes_Margaret_12May.pdf', size: '148 KB' }] },
    { id: 3, isMe: false, sender: 'Karen Ashworth', text: "That's great, thank you! Her son has been a bit worried. Could you also let me know if she mentions any pain during your next visit? She has a GP appointment on Thursday.", time: '2:52 PM', day: 'Yesterday', replyTo: { isMe: true, text: "Hi Karen, yes I was there until 5pm and she did take all her medication. I've attached my signed visit notes for reference." } },
    { id: 4, isMe: false, sender: 'Priya Shah', text: "Morning Adrianna, just a follow up on Margaret. Did you manage to speak with her son at the visit? We received a call from him this morning.", time: '9:15 AM', day: 'Today' },
  ],
  3: [
    { id: 1, isMe: true, text: "Hi, I was wondering if it would be possible to swap my Friday 6th shift? I have a family commitment that afternoon.", time: 'Fri 11:02 AM', day: 'Friday', receipt: 'read' },
    { id: 2, isMe: false, sender: 'Karen Ashworth', text: "Hi Adrianna, thanks for letting us know. Let me check who's available to cover and get back to you.", time: 'Fri 11:45 AM', day: 'Friday' },
    { id: 3, isMe: false, sender: 'Karen Ashworth', text: "No problem at all Adrianna, we'll sort it. Tom will cover your Friday 6th visit.", time: '4:02 PM', day: 'Yesterday' },
  ],
  4: [
    { id: 1, isMe: true, text: "Hi, I'd like to request annual leave from 14th July to 18th July if possible. Happy to discuss if needed.", time: 'Mon 9:20 AM', day: 'Monday', receipt: 'sent' },
  ],
  5: [
    { id: 1, isMe: false, sender: 'Karen Ashworth', text: 'Morning! How did the CQC visit go?', time: '9:58 AM', day: 'Today' },
    { id: 2, isMe: true, text: 'Really well, the inspector rated us Good. Here are a couple of photos from this morning.', time: '10:01 AM', day: 'Today', receipt: 'read', attachments: [
      { type: 'image', name: 'CQC_Inspection.jpg', src: cqcImg },
      { type: 'image', name: 'Moving_and_handling.jpg', src: handlingImg },
    ] },
    { id: 3, isMe: false, sender: 'Karen Ashworth', text: 'Brilliant, well done everyone! Could you send a clearer team photo for the noticeboard when you can?', time: '10:05 AM', day: 'Today' },
  ],
}

// ─── Groups (AIOP-25943) ─────────────────────────────────────
// A group is a conversation the office starts with several employees where
// everyone can reply. Prototype flag, on by default; ?groups=off shows
// messaging as it is today. Groups are created on web, so the app only shows
// and replies to them (no Group option in compose).
const GROUPS_ENABLED = new URLSearchParams(window.location.search).get('groups') !== 'off'
const ME = 'Adrianna Janowski'

// Everyone in the group except the sender, with who has read the message.
// Office users come first, like the member list.
// A read an hour or more ago shows its clock time (with the date if the
// message wasn't sent today); a recent one stays "8m ago". `sent` is the
// message's own { time, day }, so the clock time follows from when it was
// sent, with the message having been sent `maxAgoMinutes` ago.
const parseClock = (t) => { const m = /^(\d+):(\d+)\s*(AM|PM)$/i.exec(t || ''); return m ? ((+m[1] % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0)) * 60 + +m[2] : null }
const formatClock = (mins) => { const m = ((mins % 1440) + 1440) % 1440; const h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}` }
const recipientsFor = (names, readCount = 0, maxAgoMinutes = 120, sent = null) =>
  names.map((name, i) => {
    if (i >= readCount) return { name, read: false }
    const minutesAgo = readCount === 1 ? maxAgoMinutes : Math.round((i / (readCount - 1)) * maxAgoMinutes)
    const sentClock = sent ? parseClock(sent.time) : null
    if (minutesAgo >= 60 && sentClock != null) {
      const clock = formatClock(sentClock + maxAgoMinutes - minutesAgo)
      return { name, read: true, readAt: sent.day && sent.day !== 'Today' ? `${sent.day}, ${clock}` : clock }
    }
    const readAt = minutesAgo < 1 ? 'Just now' : minutesAgo < 60 ? `${minutesAgo}m ago` : minutesAgo < 1440 ? `${Math.floor(minutesAgo / 60)}h ago` : `${Math.floor(minutesAgo / 1440)}d ago`
    return { name, read: true, readAt }
  })

// Everyone in the group other than me, office users first
const othersInGroup = (thread, extra = []) =>
  [...thread.officeMembers, ...thread.employeeMembers.filter(n => n !== ME)].filter(n => !extra.includes(n))

function makeGroup(g) {
  const memberCount = g.officeMembers.length + g.employeeMembers.length
  return {
    isGroup: true,
    careReceiver: null,
    archivedByCarer: false,
    sentByMe: false,
    unread: false,
    ...g,
    participants: `${memberCount} members`,
  }
}

const GROUP_THREADS = [
  makeGroup({
    id: 101,
    title: 'Medication changes — North Sheffield',
    officeMembers: ['Karen Ashworth'],
    employeeMembers: ['Sarah Mitchell', 'Karen Bailey', 'David Chen', 'Olivia Brooks', 'Ryan Sutton', ME],
    lastSender: 'Olivia Brooks',
    lastMessage: 'Got it, I will update the MAR chart before my 2pm visit.',
    time: '11:20 AM',
    unread: true,
    unreadCount: GROUP_THREAD_UNREAD,
  }),
  // Added to the group, and can see earlier messages
  makeGroup({
    id: 103,
    title: 'Mrs Walker — hospital discharge',
    officeMembers: ['Karen Ashworth'],
    employeeMembers: ['Sarah Mitchell', 'David Chen', 'Olivia Brooks', ME],
    lastSender: 'Karen Ashworth',
    lastMessage: 'Thanks Adrianna, that would help. Please note it on her care plan after.',
    time: '4 Nov',
  }),
  // Added to the group, can't see earlier messages
  makeGroup({
    id: 102,
    title: 'Weekend cover — South Sheffield',
    officeMembers: ['Priya Shah'],
    employeeMembers: ['Tom Harris', 'Priya Sharma', 'Emma Richardson', 'Nathan Wells', ME],
    lastSender: 'Tom Harris',
    lastMessage: 'I can do Saturday morning if someone swaps my Sunday.',
    time: 'Mon',
  }),
  // Removed from the group
  makeGroup({
    id: 104,
    title: 'Bank holiday cover — Rotherham',
    officeMembers: ['Karen Ashworth'],
    employeeMembers: ['Tom Harris', 'Priya Sharma', 'James Okafor', 'Nathan Wells'],
    removed: true,
    lastSender: 'Karen Ashworth',
    lastMessage: 'All covered, thank you everyone.',
    time: '3 Nov',
  }),
]

const g101Others = ['Karen Ashworth', 'Sarah Mitchell', 'Karen Bailey', 'David Chen', 'Olivia Brooks', 'Ryan Sutton']

const GROUP_MESSAGES = {
  101: [
    { id: 1, isMe: false, sender: 'Karen Ashworth', text: "Quick update for everyone: Mrs Walker's evening medication has changed from 8pm to 6pm, starting tomorrow. The MAR chart is already updated.", time: '10:02 AM', day: 'Today' },
    { id: 2, isMe: false, sender: 'Sarah Mitchell', text: 'Thanks Karen. Is that for all her visits or just weekdays?', time: '10:30 AM', day: 'Today' },
    { id: 3, isMe: false, sender: 'Karen Ashworth', text: 'All visits, including weekends.', time: '10:41 AM', day: 'Today' },
    { id: 4, isMe: true, text: 'Thanks, I have the Saturday and Sunday calls so I will make sure the 6pm slot is used.', time: '10:55 AM', day: 'Today', receipt: 'sent', recipients: recipientsFor(g101Others, 4, 25) },
    { id: 5, isMe: false, sender: 'Olivia Brooks', text: 'Got it, I will update the MAR chart before my 2pm visit.', time: '11:20 AM', day: 'Today' },
  ],
  103: [
    { id: 1, isMe: false, sender: 'Karen Ashworth', text: 'Mrs Walker is being discharged from hospital this afternoon. We need a visit as soon as she is home, and her care plan has changed: she now needs help with all transfers.', time: '2:05 PM', day: '3 Nov' },
    { id: 2, isMe: false, sender: 'Sarah Mitchell', text: 'I am on a visit until 3pm. Who is free after that?', time: '2:30 PM', day: '3 Nov' },
    { id: 3, isMe: false, sender: 'David Chen', text: 'I can take the 4pm visit if she is home by then.', time: '2:45 PM', day: '3 Nov' },
    { id: 4, type: 'event', text: 'Karen Ashworth added you. You can see earlier messages.', day: '4 Nov' },
    { id: 5, isMe: true, text: 'Hi all, I am nearby at 5pm if a second person is needed for transfers.', time: '9:10 AM', day: '4 Nov', receipt: 'read', recipients: recipientsFor(['Karen Ashworth', 'Sarah Mitchell', 'David Chen', 'Olivia Brooks'], 4, 300, { time: '9:10 AM', day: '4 Nov' }) },
    { id: 6, isMe: false, sender: 'Karen Ashworth', text: 'Thanks Adrianna, that would help. Please note it on her care plan after.', time: '9:40 AM', day: '4 Nov' },
  ],
  102: [
    { id: 1, type: 'event', text: "Priya Shah added you. You can't see earlier messages.", day: 'Monday' },
    { id: 2, isMe: false, sender: 'Emma Richardson', text: "I'm free Saturday after 10.", time: 'Mon 9:40 AM', day: 'Monday' },
    { id: 3, isMe: false, sender: 'Tom Harris', text: 'I can do Saturday morning if someone swaps my Sunday.', time: 'Mon 10:05 AM', day: 'Monday' },
  ],
  104: [
    { id: 1, isMe: false, sender: 'Karen Ashworth', text: 'We need four people for the bank holiday Monday in Rotherham. Reply here if you can do it.', time: '9:00 AM', day: '3 Nov' },
    { id: 2, isMe: false, sender: 'Tom Harris', text: 'I can do the morning.', time: '9:20 AM', day: '3 Nov' },
    { id: 3, isMe: false, sender: 'Nathan Wells', text: 'Afternoon for me.', time: '9:41 AM', day: '3 Nov' },
    { id: 4, isMe: false, sender: 'Karen Ashworth', text: 'All covered, thank you everyone.', time: '11:10 AM', day: '3 Nov' },
    { id: 5, type: 'event', text: 'Karen Ashworth removed you.', day: '3 Nov' },
  ],
}

// ─── Care Manager mode (AIOP-25209) ──────────────────────────
// Care Managers (and above) can start a conversation with a named carer or
// manager from the app, not only "The Office". Prototype flag: ?role=manager
// (the pill at the bottom switches it). Carers see no change.
const IS_MANAGER = new URLSearchParams(window.location.search).get('role') === 'manager'

// Same default as web: an unnamed group is called after its members.
const byLastName = (a, b) => a.split(' ').at(-1).localeCompare(b.split(' ').at(-1))
function defaultGroupName(names) {
  const shown = names.slice(0, 3)
  const rest = names.length - shown.length
  if (rest > 0) return `${shown.join(', ')} and ${rest} other${rest === 1 ? '' : 's'}`
  return shown.length > 1 ? `${shown.slice(0, -1).join(', ')} and ${shown.at(-1)}` : shown[0] || 'Group'
}

const OFFICE_RECIPIENT = { id: 0, name: 'The Office', initials: 'O', hasPhoto: false, reachMeFor: 'All office staff', group: 'Office', isOffice: true }
const RECIPIENTS = [
  OFFICE_RECIPIENT,
  { id: 31, name: 'Karen Ashworth', initials: 'KA', hasPhoto: false, reachMeFor: 'Care Manager', group: 'Managers' },
  { id: 32, name: 'Priya Shah', initials: 'PS', hasPhoto: false, reachMeFor: 'Care Manager', group: 'Managers' },
  { id: 41, name: 'David Chen', initials: 'DC', hasPhoto: false, reachMeFor: 'Carer', group: 'Carers' },
  { id: 42, name: 'Emma Richardson', initials: 'ER', hasPhoto: false, reachMeFor: 'Carer', group: 'Carers' },
  { id: 43, name: 'Nathan Wells', initials: 'NW', hasPhoto: false, reachMeFor: 'Carer', group: 'Carers' },
  { id: 44, name: 'Olivia Brooks', initials: 'OB', hasPhoto: false, reachMeFor: 'Carer', group: 'Carers' },
  { id: 45, name: 'Sarah Mitchell', initials: 'SM', hasPhoto: false, reachMeFor: 'Carer', group: 'Carers' },
  { id: 46, name: 'Tom Harris', initials: 'TH', hasPhoto: false, reachMeFor: 'Carer', group: 'Carers' },
]

// Named 1:1 threads. The title is the other person's name, as on web.
const DIRECT_THREADS = [
  { id: 201, isDirect: true, title: 'Tom Harris', careReceiver: null, participants: 'Carer', archivedByCarer: false,
    lastSender: 'Tom Harris', lastMessage: 'Yes, I can cover Tuesday evening.', time: '9:12 AM', unread: true, unreadCount: 1 },
  { id: 202, isDirect: true, title: 'Priya Shah', careReceiver: null, participants: 'Care Manager', archivedByCarer: false,
    lastSender: 'You', lastMessage: "I'm on call this weekend, can you take Monday?", time: 'Yesterday', sentByMe: true },
]
const DIRECT_MESSAGES = {
  201: [
    { id: 1, isMe: true, text: 'Hi Tom, are you able to cover the Tuesday evening visit at Mrs Evans?', time: '8:40 AM', day: 'Today', receipt: 'read' },
    { id: 2, isMe: false, sender: 'Tom Harris', text: 'Yes, I can cover Tuesday evening.', time: '9:12 AM', day: 'Today' },
  ],
  202: [
    { id: 1, isMe: true, text: "I'm on call this weekend, can you take Monday?", time: '4:15 PM', day: 'Yesterday', receipt: 'delivered' },
  ],
}

// The carer's side of a manager-started thread (AIOP-25209): the same kind of
// 1:1 thread, titled with the manager's name, optionally with a subject.
const CARER_DIRECT_THREADS = [
  { id: 301, isDirect: true, title: 'Cover request, Tuesday evening', withName: 'Karen Ashworth', subject: 'Cover request, Tuesday evening',
    careReceiver: null, participants: 'Care Manager', archivedByCarer: false,
    lastSender: 'Karen Ashworth', lastMessage: 'Thanks, can you confirm by 5pm?', time: '10:05 AM', unread: true, unreadCount: MANAGER_THREAD_UNREAD },
]
const CARER_DIRECT_MESSAGES = {
  301: [
    { id: 1, isMe: false, sender: 'Karen Ashworth', text: 'Hi Adrianna, are you able to cover the Tuesday evening visit at Mrs Evans?', time: '9:48 AM', day: 'Today' },
    { id: 2, isMe: true, text: 'I should be able to, let me check my diary.', time: '9:55 AM', day: 'Today', receipt: 'read' },
    { id: 3, isMe: false, sender: 'Karen Ashworth', text: 'Thanks, can you confirm by 5pm?', time: '10:05 AM', day: 'Today' },
  ],
}

// Inbox order: a recent group first, the rest of the groups after today's 1:1 messages
const BASE_THREADS = GROUPS_ENABLED
  ? [GROUP_THREADS[0], ...THREADS, GROUP_THREADS[1], GROUP_THREADS[2], GROUP_THREADS[3]]
  : THREADS
const ALL_THREADS = IS_MANAGER ? [DIRECT_THREADS[0], ...BASE_THREADS, DIRECT_THREADS[1]] : [CARER_DIRECT_THREADS[0], ...BASE_THREADS]
const BASE_MESSAGES = GROUPS_ENABLED ? { ...THREAD_MESSAGES, ...GROUP_MESSAGES } : THREAD_MESSAGES
const ALL_THREAD_MESSAGES = IS_MANAGER ? { ...BASE_MESSAGES, ...DIRECT_MESSAGES } : { ...BASE_MESSAGES, ...CARER_DIRECT_MESSAGES }

// ─── Thread URLs ─────────────────────────────────────────────
// Each thread gets its own shareable/reloadable URL (?thread=<slug-of-title>)
// rather than only living in component state — matches the pathname+search
// convention already established for Timesheets/GPA's own drill-down views.

const slugifyThreadTitle = (title) =>
  title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

const findThreadBySlug = (slug) =>
  (slug && ALL_THREADS.find(t => slugifyThreadTitle(t.title) === slug)) || null

// ─── Inbox Screen ────────────────────────────────────────────

// Swipe left (right-to-left) to archive — same shape as
// mobile/notifications' own SwipeableNotifRow (pointer events, a 6px
// dead-zone to lock horizontal-vs-vertical so native list scroll stays
// intact via touch-action: pan-y, a threshold ratio to decide commit vs.
// snap-back, then a slide-out + collapse-height/fade before the row
// actually leaves the list). Reused rather than reinvented — see that
// component for the original. Purple (not notifications' red) since
// archiving isn't destructive — reversible via the Archived tab or the
// thread's own info menu, unlike delete.
const THREAD_SWIPE_THRESHOLD_RATIO = 0.35
const THREAD_SWIPE_SLIDE_MS = 200
const THREAD_SWIPE_COLLAPSE_MS = 200

function ThreadRow({ thread, onClick, onArchive, showArchivedTag }) {
  const wrapRef = useRef(null)
  const gestureRef = useRef({ startX: 0, startY: 0, width: 0, locked: null, pointerId: null })
  const [dragX, setDragX] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [collapsedHeight, setCollapsedHeight] = useState(null)
  const [collapsing, setCollapsing] = useState(false)

  const handlePointerDown = (e) => {
    if (collapsedHeight != null) return
    const g = gestureRef.current
    g.startX = e.clientX
    g.startY = e.clientY
    g.width = wrapRef.current.offsetWidth
    g.locked = null
    g.pointerId = e.pointerId
    wrapRef.current.setPointerCapture(e.pointerId)
    setDragging(true)
  }

  const handlePointerMove = (e) => {
    const g = gestureRef.current
    if (g.pointerId !== e.pointerId) return
    const dx = e.clientX - g.startX
    const dy = e.clientY - g.startY
    if (g.locked === null) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return
      g.locked = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
    }
    if (g.locked !== 'x') return
    setDragX(Math.min(0, Math.max(-g.width, dx)))
  }

  const finishGesture = (e) => {
    const g = gestureRef.current
    if (g.pointerId !== e.pointerId) return
    setDragging(false)

    if (g.locked === 'x') {
      const threshold = g.width * THREAD_SWIPE_THRESHOLD_RATIO
      if (Math.abs(dragX) >= threshold) {
        setDragX(-g.width)
        const height = wrapRef.current.offsetHeight
        setTimeout(() => {
          setCollapsedHeight(height)
          requestAnimationFrame(() => requestAnimationFrame(() => setCollapsing(true)))
          setTimeout(() => onArchive(thread.id), THREAD_SWIPE_COLLAPSE_MS + 30)
        }, THREAD_SWIPE_SLIDE_MS)
        g.locked = null
        g.pointerId = null
        return
      }
      setDragX(0)
    } else if (g.locked === null) {
      onClick()
    }
    g.locked = null
    g.pointerId = null
  }

  const armed = Math.abs(dragX) >= gestureRef.current.width * THREAD_SWIPE_THRESHOLD_RATIO
  const bgOpacity = Math.min(1, Math.abs(dragX) / ((gestureRef.current.width || 1) * THREAD_SWIPE_THRESHOLD_RATIO))

  const isUnread = thread.unread
  return (
    <div
      className="thread-row-outer"
      ref={wrapRef}
      style={collapsedHeight != null ? { height: collapsing ? 0 : collapsedHeight, opacity: collapsing ? 0 : 1 } : undefined}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishGesture}
      onPointerCancel={finishGesture}
    >
      <div className="thread-swipe-bg" style={{ opacity: bgOpacity }}>
        <div className={`thread-swipe-bg-icon${armed ? ' armed' : ''}`}>
          <ArchiveIcon size={20} />
        </div>
      </div>
      <div
        className="thread-row"
        style={{ transform: `translateX(${dragX}px)`, transition: dragging ? 'none' : `transform ${THREAD_SWIPE_SLIDE_MS}ms ease` }}
      >
        <div className={`thread-avatar ${thread.isBroadcast ? 'broadcast' : ''}${thread.isGroup ? ' group' : ''}`}>
          {thread.isGroup ? <GroupIcon /> : thread.isBroadcast ? <BroadcastIcon /> : <PersonIcon />}
        </div>
        <div className="thread-body">
          <div className="thread-top">
            <span className={`thread-name ${isUnread ? 'unread' : ''}`}>{thread.withName || thread.title}</span>
            <span className={`thread-time ${isUnread ? 'unread' : ''}`}>{thread.time}</span>
          </div>
          {thread.subject && <div className="thread-subject">{thread.subject}</div>}
          <div className={`thread-preview ${isUnread ? 'unread' : ''}`}>
            {thread.sentByMe && <span className="thread-preview-you">You: </span>}
            {thread.isGroup && !thread.sentByMe && thread.lastSender && <span className="thread-preview-you">{thread.lastSender}: </span>}
            {thread.lastMessage}
          </div>
          <div className="thread-bottom">
            <div className="thread-tags">
              {showArchivedTag && <span className="thread-archived-tag">Archived</span>}
            </div>
            <div className="thread-right-meta">
              {isUnread
                ? <span className="unread-badge" aria-label={`${unreadOf(thread)} unread`}>{unreadOf(thread)}</span>
                : thread.sentByMe && (
                    <ReadReceipt status={thread.sentNotRead ? 'sent' : 'read'} />
                  )
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function InboxScreen({ threads, onOpenThread, onToggleArchive, onCompose, onBack, totalUnread }) {
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('inbox')

  const isSearching = search.trim().length > 0

  const filtered = threads.filter(t => {
    const matchesSearch =
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.lastMessage.toLowerCase().includes(search.toLowerCase()) ||
      (t.careReceiver && t.careReceiver.toLowerCase().includes(search.toLowerCase()))
    if (!matchesSearch) return false
    if (isSearching) return true
    return tab === 'inbox' ? !t.archivedByCarer : t.archivedByCarer
  })

  return (
    <div className="screen">
      <StatusBar />
      <div className="app-header">
        <button className="app-header-back" onClick={onBack} aria-label="Back to Account">
          <ArrowLeftIcon />
        </button>
        <span className="app-header-title">Messages</span>
        <button className="app-header-action new-message-action" onClick={onCompose} aria-label="New message">
          <AddCircleIcon size={38} />
        </button>
      </div>
      <div className="inbox-search">
        <div className="search-bar">
          <SearchIcon />
          <input
            type="text"
            placeholder="Search messages..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>
      {!isSearching && (
        <div className="inbox-tabs">
          <button className={`inbox-tab${tab === 'inbox' ? ' active' : ''}`} onClick={() => setTab('inbox')}>Messages</button>
          <button className={`inbox-tab${tab === 'archived' ? ' active' : ''}`} onClick={() => setTab('archived')}>Archived</button>
        </div>
      )}
      <div className="thread-list">
        {filtered.map(t => (
          <ThreadRow
            key={t.id}
            thread={t}
            onClick={() => onOpenThread(t.id)}
            onArchive={onToggleArchive}
            showArchivedTag={isSearching && t.archivedByCarer}
          />
        ))}
        {filtered.length === 0 && (
          <div className="empty-state">
            {isSearching ? 'No messages found' : tab === 'archived' ? 'No archived threads' : 'No messages'}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Attachment ──────────────────────────────────────────────

const Attachment = ({ attachment, isMe, onPreview, uploadState }) => {
  if (attachment.type === 'image') {
    return (
      <div className={`msg-attachment-image${uploadState ? ` msg-attachment-image--${uploadState}` : ''}`} onClick={uploadState ? undefined : onPreview}>
        {uploadState && (
          <div className="msg-upload-overlay">
            {uploadState === 'uploading' && <span className="msg-upload-spinner" aria-label="Uploading" />}
            {uploadState === 'queued' && <ReadReceipt status="sending" size={24} />}
            {uploadState === 'failed' && <WarningIcon size={24} />}
          </div>
        )}
        {attachment.src
          ? <img src={attachment.src} alt={attachment.name} className="msg-attachment-real-img" />
          : <><PhotoIcon size={34} /><span className="msg-attachment-image-name">{attachment.name}</span></>
        }
      </div>
    )
  }
  if (attachment.type === 'video') {
    return (
      <div className="msg-attachment-image msg-attachment-video" onClick={onPreview}>
        {attachment.poster
          ? <img src={attachment.poster} alt={attachment.name} className="msg-attachment-real-img" />
          : <span className="msg-attachment-image-name">{attachment.name}{attachment.duration ? ` · ${attachment.duration}` : ''}</span>
        }
        <div className={`msg-attachment-play-btn${attachment.poster ? ' overlay' : ''}`}>
          <PlayIcon size={26} />
        </div>
      </div>
    )
  }
  if (attachment.type === 'file') {
    return (
      <div className={`msg-attachment-file ${isMe ? 'sent' : 'received'}`} onClick={onPreview}>
        <FileIcon size={22} />
        <div className="msg-attachment-file-info">
          <span className="msg-attachment-file-name">{attachment.name}</span>
          {attachment.size && <span className="msg-attachment-file-size">{attachment.size}</span>}
        </div>
      </div>
    )
  }
  return null
}

// ─── File doc mocks ───────────────────────────────────────────

function VisitNotesDoc() {
  return (
    <>
      <div className="doc-header-bar">
        <div className="doc-logo" />
        <div className="doc-header-text">
          <div className="doc-h1">Visit Record</div>
          <div className="doc-subtitle">12 May 2026 · 16:30</div>
        </div>
      </div>
      <div className="doc-meta-row"><div className="doc-meta-label">Client</div><div className="doc-meta-value">Margaret Thompson</div></div>
      <div className="doc-meta-row"><div className="doc-meta-label">Carer</div><div className="doc-meta-value">Adrianna Jackson</div></div>
      <div className="doc-meta-row"><div className="doc-meta-label">Duration</div><div className="doc-meta-value">45 minutes</div></div>
      <div className="doc-divider" />
      <div className="doc-section-title">Tasks completed</div>
      <div className="doc-checklist">
        {['Evening medication administered', 'Light meal prepared and served', 'Mobility assistance provided', 'General welfare check'].map(t => (
          <div key={t} className="doc-check-item"><span className="doc-check">✓</span><span>{t}</span></div>
        ))}
      </div>
      <div className="doc-section-title">Notes</div>
      <div className="doc-text-lines">
        <div className="doc-line long" />
        <div className="doc-line long" />
        <div className="doc-line medium" />
      </div>
      <div className="doc-meta-row doc-meta-row--signed"><div className="doc-meta-label">Signed</div><div className="doc-meta-value doc-signature">A. Jackson</div></div>
    </>
  )
}

function TimesheetDoc({ week }) {
  const rows = [
    ['Monday',    '08:00', '14:00', '6.0'],
    ['Tuesday',   '08:30', '13:30', '5.0'],
    ['Wednesday', '09:00', '15:00', '6.0'],
    ['Thursday',  '08:00', '14:30', '6.5'],
    ['Friday',    '08:30', '13:00', '4.5'],
  ]
  return (
    <>
      <div className="doc-header-bar">
        <div className="doc-logo" />
        <div className="doc-header-text">
          <div className="doc-h1">Weekly Timesheet</div>
          <div className="doc-subtitle">Week {week} · May 2026</div>
        </div>
      </div>
      <div className="doc-meta-row"><div className="doc-meta-label">Employee</div><div className="doc-meta-value">Adrianna Jackson</div></div>
      <div className="doc-meta-row"><div className="doc-meta-label">Department</div><div className="doc-meta-value">Care Services</div></div>
      <div className="doc-divider" />
      <table className="doc-table">
        <thead><tr><th>Day</th><th>Start</th><th>End</th><th>Hours</th></tr></thead>
        <tbody>
          {rows.map(([day, start, end, hrs]) => (
            <tr key={day}><td>{day}</td><td>{start}</td><td>{end}</td><td>{hrs}</td></tr>
          ))}
        </tbody>
      </table>
      <div className="doc-total-row"><span>Total hours</span><span>28.0 hrs</span></div>
    </>
  )
}

function FileDocPreview({ attachment }) {
  const name = attachment.name.toLowerCase()
  const weekMatch = attachment.name.match(/Week(\d+)/i)
  const week = weekMatch ? weekMatch[1] : '1'
  const isTimesheet = name.includes('timesheet')
  return (
    <div className="file-doc-preview">
      {isTimesheet ? <TimesheetDoc week={week} /> : <VisitNotesDoc />}
    </div>
  )
}

// ─── Attachment Preview ──────────────────────────────────────

function AttachmentPreview({ attachment, onClose }) {
  const imgSrc = attachment.src || attachment.poster
  const isFile = attachment.type === 'file'
  const displayTitle = attachment.name.replace(/\.[^.]+$/, '').replace(/[_-]/g, ' ')
  return (
    <div className="attachment-preview-overlay">
      <StatusBar />
      <div className="app-header attachment-preview-appheader">
        <button className="app-header-back" onClick={onClose}>
          <ArrowLeftIcon />
        </button>
        <span className="app-header-title">{displayTitle}</span>
        <div style={{ width: 36 }} />
      </div>
      <div className={`attachment-preview-content${isFile ? ' file-content' : ''}`}>
        {!isFile && imgSrc && <img src={imgSrc} alt={attachment.name} className="attachment-preview-img" />}
        {attachment.type === 'video' && (
          <div className="attachment-preview-play"><PlayIcon size={38} /></div>
        )}
        {isFile && <FileDocPreview attachment={attachment} />}
      </div>
      <div className="attachment-preview-footer">
        {[
          { icon: <SaveIcon size={24} />, label: 'Save' },
          { icon: <ShareIcon size={24} />, label: 'Share' },
          { icon: <ForwardIcon size={24} />, label: 'Forward' },
        ].map(({ icon, label }) => (
          <button key={label} className="attachment-preview-action">
            {icon}
            <span>{label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

// ─── Thread Screen ───────────────────────────────────────────

// Stand-ins for what a carer would pick or shoot. Photo Library adds two (to show
// several in one message), Take Photo adds one.
const SAMPLE_PHOTOS = [
  { src: cqcImg, name: 'Photo.jpg' },
  { src: handlingImg, name: 'Photo.jpg' },
]
const UPLOAD_MS = 1800

const UPLOAD_OUTCOME_OPTIONS = [
  { value: 'online', label: 'Sends' },
  { value: 'offline', label: 'Offline' },
  { value: 'error', label: 'Fails' },
]

// Only photos are shown for now. File and video attachments are kept in the
// data and the components, just hidden. Turn this on to bring them back.
const SHOW_FILE_AND_VIDEO_ATTACHMENTS = false

const ThreadScreen = forwardRef(function ThreadScreen({ thread, messages, onBack, onMessageSent, onMarkUnread, onToggleArchive, onMessageDeleted, totalUnread, onOpenActions, onCloseActions, connection }, ref) {
  const [staged, setStaged] = useState([])
  const [cameraWarningSeen, setCameraWarningSeen] = useState(false)
  const [showCameraWarning, setShowCameraWarning] = useState(false)
  const connectionRef = useRef(connection)
  const timersRef = useRef([])
  const [inputText, setInputText] = useState('')
  const [localMsgs, setLocalMsgs] = useState(messages)
  const [replyTo, setReplyTo] = useState(null)
  const [editing, setEditing] = useState(null)
  const [showAttach, setShowAttach] = useState(false)
  const [infoMenuOpen, setInfoMenuOpen] = useState(false)
  const [infoMenuPos, setInfoMenuPos] = useState({ top: 0, right: 16 })
  const [previewAttachment, setPreviewAttachment] = useState(null)
  const [showMembers, setShowMembers] = useState(false)
  // Message info: who has read a message you sent in a group. Opens by
  // dragging the bubble to the left (the screen follows your finger) or by
  // tapping the read count.
  const [infoMsg, setInfoMsg] = useState(null)
  const [infoOpen, setInfoOpen] = useState(false)
  const [infoDrag, setInfoDrag] = useState(null) // px dragged while a drag is in progress
  const bubbleDragRef = useRef({ locked: null, startX: 0, startY: 0, dx: 0 })
  const suppressClickRef = useRef(false)
  const [prevThreadId, setPrevThreadId] = useState(thread?.id)
  const endRef = useRef(null)
  const inputRef = useRef(null)
  const screenRef = useRef(null)

  connectionRef.current = connection
  useEffect(() => () => timersRef.current.forEach(clearTimeout), [])

  // Sync derived state: reset localMsgs immediately when thread changes (no stale-render flash)
  if (prevThreadId !== thread?.id) {
    setPrevThreadId(thread?.id)
    setLocalMsgs(messages)
  }

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'auto' })
  }, [])

  // Reset UI state when switching threads (localMsgs reset happens synchronously above)
  useEffect(() => {
    setInputText('')
    setReplyTo(null)
    setEditing(null)
    setShowAttach(false)
    setInfoMenuOpen(false)
    setPreviewAttachment(null)
    setShowMembers(false)
    setInfoMsg(null)
    setInfoOpen(false)
    setInfoDrag(null)
    setStaged([])
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'auto' }), 0)
  }, [thread?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useImperativeHandle(ref, () => ({
    replyToMessage: (msg) => { setReplyTo(msg); inputRef.current?.focus() },
    editMessage:    (msg) => { setEditing(msg); setInputText(msg.text); inputRef.current?.focus() },
    deleteMessage:  (msg) => { setLocalMsgs(prev => prev.filter(m => m.id !== msg.id)); onMessageDeleted?.(msg.id) },
    dismissAll:     ()    => { setShowAttach(false); setInfoMenuOpen(false); setPreviewAttachment(null) },
  }))

  // Photo sending: a message with photos goes "uploading" -> sent. Offline holds it as
  // "queued" until the connection is back; an upload error leaves it "failed" with
  // Retry / Delete. Text-only messages send instantly, as before.
  const patchMsg = (id, patch) => setLocalMsgs(prev => prev.map(m => m.id === id ? { ...m, ...patch } : m))

  const runUpload = (id, text, count) => {
    patchMsg(id, { upload: 'uploading', receipt: 'sending' })
    const t = setTimeout(() => {
      const mode = connectionRef.current
      if (mode === 'online') {
        patchMsg(id, { upload: undefined, receipt: 'sent', time: 'Just now' })
        onMessageSent?.(text || (count > 1 ? `${count} photos` : 'Photo'))
      } else if (mode === 'offline') {
        patchMsg(id, { upload: 'queued', receipt: 'sending' })
      } else {
        patchMsg(id, { upload: 'failed', receipt: 'sending' })
      }
    }, UPLOAD_MS)
    timersRef.current.push(t)
  }

  // Back online: anything held while offline goes out
  useEffect(() => {
    if (connection !== 'online') return
    localMsgs.filter(m => m.upload === 'queued').forEach(m => runUpload(m.id, m.text, m.attachments?.length || 0))
  }, [connection]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!thread) return <div className="screen" />

  const isReadOnly = thread.isBroadcast
  const isGroup = !!thread.isGroup
  // A group I was removed from stays in the list to read, but I can't reply
  const cantReply = isGroup && thread.removed
  const isOfficeMember = (name) => thread.officeMembers?.includes(name)
  const memberRows = isGroup ? [
    ...thread.officeMembers.map(name => ({ name, office: true })),
    ...thread.employeeMembers.map(name => ({ name, you: name === ME })),
  ] : []

  // Group messages by day
  const byDay = localMsgs.reduce((acc, msg) => {
    const last = acc[acc.length - 1]
    if (last && last.day === msg.day) last.msgs.push(msg)
    else acc.push({ day: msg.day, msgs: [msg] })
    return acc
  }, [])

  const handleSend = () => {
    const text = inputText.trim()
    if (!text && staged.length === 0) return
    if (editing) {
      setLocalMsgs(prev => prev.map(m => m.id === editing.id ? { ...m, text, edited: true } : m))
      setEditing(null)
    } else if (staged.length > 0) {
      const id = Date.now()
      const photos = staged
      setLocalMsgs(prev => [...prev, {
        id, isMe: true, text,
        time: 'Just now', day: 'Today', receipt: 'sending',
        upload: connectionRef.current === 'offline' ? 'queued' : 'uploading',
        attachments: photos.map(p => ({ type: 'image', name: p.name, src: p.src })),
        ...(isGroup ? { recipients: recipientsFor(othersInGroup(thread)) } : {}),
        ...(replyTo ? { replyTo } : {}),
      }])
      setStaged([])
      if (connectionRef.current !== 'offline') runUpload(id, text, photos.length)
    } else {
      setLocalMsgs(prev => [...prev, {
        id: prev.length + 1, isMe: true, text,
        time: 'Just now', day: 'Today', receipt: 'sent',
        ...(isGroup ? { recipients: recipientsFor(othersInGroup(thread)) } : {}),
        ...(replyTo ? { replyTo } : {}),
      }])
      onMessageSent?.(text)
    }
    setInputText('')
    setReplyTo(null)
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
  }

  const stagePhotos = (n) => {
    setStaged(prev => [...prev, ...Array.from({ length: n }, (_, i) => ({ ...SAMPLE_PHOTOS[(prev.length + i) % SAMPLE_PHOTOS.length], id: `${Date.now()}-${i}` }))])
    setShowAttach(false)
  }

  // Same warning, and wording, as the Slips/trips & falls incident form. Shown once per session.
  const handleTakePhoto = () => {
    if (cameraWarningSeen) { stagePhotos(1); return }
    setShowAttach(false)
    setShowCameraWarning(true)
  }

  const openActions = (e, msg) => {
    e.stopPropagation()
    const rect = e.currentTarget.getBoundingClientRect()
    onOpenActions?.(msg, rect)
    setShowAttach(false)
  }

  const toggleInfoMenu = (e) => {
    e.stopPropagation()
    if (infoMenuOpen) { setInfoMenuOpen(false); return }
    const rect = e.currentTarget.getBoundingClientRect()
    const screenRect = screenRef.current.getBoundingClientRect()
    setInfoMenuPos({ top: rect.bottom - screenRect.top + 4, right: screenRect.right - rect.right })
    setInfoMenuOpen(true)
    setShowAttach(false)
  }

  const infoable = (msg) => isGroup && msg.isMe && msg.recipients && !msg.upload
  const screenWidth = () => screenRef.current?.offsetWidth || 393
  const openInfo = (msg) => {
    setInfoMsg(msg)
    setTimeout(() => setInfoOpen(true), 20)
  }
  const onBubblePointerDown = (e, msg) => {
    if (!infoable(msg) || (e.pointerType === 'mouse' && e.button !== 0)) return
    bubbleDragRef.current = { locked: null, startX: e.clientX, startY: e.clientY, dx: 0 }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const onBubblePointerMove = (e, msg) => {
    const g = bubbleDragRef.current
    if (g.locked === 'y' || !infoable(msg) || !e.currentTarget.hasPointerCapture?.(e.pointerId)) return
    const dx = e.clientX - g.startX, dy = e.clientY - g.startY
    if (!g.locked) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return
      g.locked = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
      if (g.locked === 'x') setInfoMsg(msg)
    }
    if (g.locked === 'x') { g.dx = Math.min(0, dx); setInfoDrag(g.dx) }
  }
  const onBubblePointerUp = (e, msg) => {
    const g = bubbleDragRef.current
    if (g.locked === 'x' && infoable(msg)) {
      suppressClickRef.current = true
      setTimeout(() => { suppressClickRef.current = false }, 0)
      setInfoOpen(-g.dx > Math.min(80, screenWidth() * 0.25))
      setInfoDrag(null)
    }
    g.locked = null
  }

  const dismissOverlays = () => {
    onCloseActions?.()
    setShowAttach(false)
    setInfoMenuOpen(false)
    setPreviewAttachment(null)
  }

  return (
    <div className="screen" onClick={dismissOverlays} ref={screenRef}>
      <StatusBar />

      {/* Header */}
      <div className="app-header thread-app-header">
        <button className="app-header-back" onClick={onBack}>
          <ArrowLeftIcon />
        </button>
        {isGroup ? (
          <button
            className="thread-header-center thread-header-center--tap"
            onClick={e => { e.stopPropagation(); setInfoMenuOpen(false); setShowMembers(true) }}
            aria-label="Show group members"
          >
            <span className="thread-header-title">{thread?.title}</span>
            <span className="thread-header-sub">{thread?.participants}</span>
          </button>
        ) : (
          <div className="thread-header-center">
            <span className="thread-header-title">{thread?.withName || thread?.title}</span>
            <span className="thread-header-sub">{thread?.subject || thread?.participants}</span>
          </div>
        )}
        <button className="app-header-action" onClick={toggleInfoMenu}><EllipsisIcon /></button>
      </div>

      {/* Info dropdown menu */}
      {infoMenuOpen && (
        <div
          className="actions-menu"
          style={{ position: 'absolute', top: infoMenuPos.top, right: infoMenuPos.right, zIndex: 20 }}
          onClick={e => e.stopPropagation()}
        >
          {isGroup && (
            <button onClick={() => { setShowMembers(true); setInfoMenuOpen(false) }}>
              <GroupIcon size={20} /> Group members
            </button>
          )}
          <button onClick={() => { onMarkUnread?.(thread.id); setInfoMenuOpen(false) }}>
            <UnreadBubbleIcon size={20} /> Mark as unread
          </button>
          <button onClick={() => { onToggleArchive?.(thread.id); setInfoMenuOpen(false) }}>
            <ArchiveIcon size={20} /> {thread.archivedByCarer ? 'Unarchive' : 'Archive'}
          </button>
        </div>
      )}

      {/* Care receiver tag */}
      {thread?.careReceiver && (
        <div className="thread-tag-bar">
          <span className="care-receiver-tag">
            <span className="care-re-label">Re:</span>{thread.careReceiver}
          </span>
        </div>
      )}

      {/* Messages */}
      <div className="messages-area" onClick={e => e.stopPropagation()}>
        {byDay.map(group => (
          <div key={group.day}>
            <div className="day-separator"><span>{group.day}</span></div>
            {group.msgs.map((msg, i) => {
              if (msg.type === 'event') {
                return (
                  <div key={msg.id} className="event-message">
                    <span>{msg.text}</span>
                  </div>
                )
              }
              const visibleAttachments = (msg.attachments || []).filter(a => a.type === 'image' || SHOW_FILE_AND_VIDEO_ATTACHMENTS)
              if (!msg.text && msg.attachments?.length && visibleAttachments.length === 0) return null
              const prev = group.msgs[i - 1]
              const showSender = !msg.isMe && (isGroup || !prev || prev.sender !== msg.sender || prev.isMe)
              return (
                <div
                  key={msg.id}
                  className={`message-group ${msg.isMe ? 'from-me' : 'from-them'}`}
                >
                  {showSender && (
                    <div className="msg-sender-name">
                      {msg.sender}
                      {isGroup && isOfficeMember(msg.sender) && <span className="msg-sender-office">Office</span>}
                    </div>
                  )}
                  <div
                    className={`bubble ${msg.isMe ? 'bubble-sent' : 'bubble-received'}${msg.replyTo ? ' has-reply' : ''}`}
                    onClick={e => { if (suppressClickRef.current || msg.upload) return; if (!isReadOnly || msg.isMe) openActions(e, msg) }}
                    onPointerDown={e => onBubblePointerDown(e, msg)}
                    onPointerMove={e => onBubblePointerMove(e, msg)}
                    onPointerUp={e => onBubblePointerUp(e, msg)}
                    onPointerCancel={e => onBubblePointerUp(e, msg)}
                    style={infoable(msg) ? { touchAction: 'pan-y' } : undefined}
                  >
                  {msg.replyTo && (
                    <div className={`reply-quote ${msg.isMe ? 'reply-quote-me' : ''}`}>
                      <span className="reply-quote-author">{msg.replyTo.isMe ? 'You' : msg.replyTo.sender}</span>
                      <span className="reply-quote-text">{msg.replyTo.text.slice(0, 70)}{msg.replyTo.text.length > 70 ? '…' : ''}</span>
                    </div>
                  )}
                    {visibleAttachments.map((att, i) => (
                      <Attachment key={i} attachment={att} isMe={msg.isMe} uploadState={msg.upload} onPreview={(e) => { e.stopPropagation(); setPreviewAttachment(att) }} />
                    ))}
                    {msg.text}
                    {msg.edited && <span className="edited-label">(edited)</span>}
                  </div>
                  {msg.upload === 'failed' ? (
                    <div className="msg-meta msg-meta--failed">
                      <span className="msg-failed-label"><WarningIcon size={16} /> Not sent</span>
                      <button className="msg-failed-action" onClick={() => runUpload(msg.id, msg.text, msg.attachments?.length || 0)}>Retry</button>
                      <button className="msg-failed-action msg-failed-action--delete" onClick={() => setLocalMsgs(prev => prev.filter(m => m.id !== msg.id))}>Delete</button>
                    </div>
                  ) : (
                    <div className="msg-meta">
                      <span className="msg-time">
                        {msg.upload === 'uploading' ? 'Sending…' : msg.upload === 'queued' ? 'Waiting for connection' : msg.time}
                      </span>
                      {msg.isMe && (
                        <ReadReceipt status={msg.recipients && !msg.upload ? (msg.recipients.every(r => r.read) ? 'read' : 'sent') : (msg.receipt || 'sent')} />
                      )}
                      {isGroup && msg.isMe && msg.recipients && !msg.upload && (
                        <button className="msg-read-count" onClick={e => { e.stopPropagation(); openInfo(msg) }}>
                          {msg.recipients.filter(r => r.read).length}/{msg.recipients.length} <EyeIcon />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {/* Reply strip */}
      {replyTo && !editing && (
        <div className="context-strip reply-strip" onClick={e => e.stopPropagation()}>
          <div className="context-strip-bar" />
          <div className="context-strip-body">
            <span className="context-strip-label">Replying to {replyTo.isMe ? 'yourself' : replyTo.sender}</span>
            <span className="context-strip-preview">{replyTo.text.slice(0, 80)}{replyTo.text.length > 80 ? '…' : ''}</span>
          </div>
          <button className="context-strip-close" onClick={() => setReplyTo(null)}><CloseIcon size={18} /></button>
        </div>
      )}

      {/* Edit strip */}
      {editing && (
        <div className="context-strip edit-strip" onClick={e => e.stopPropagation()}>
          <div className="context-strip-bar" />
          <div className="context-strip-body">
            <span className="context-strip-label">Editing message</span>
            <span className="context-strip-preview">{editing.text.slice(0, 80)}</span>
          </div>
          <button className="context-strip-close" onClick={() => { setEditing(null); setInputText('') }}><CloseIcon size={18} /></button>
        </div>
      )}

      {/* Attach picker */}
      {showAttach && (
        <div className="attach-picker" onClick={e => e.stopPropagation()}>
          {[
            { icon: <PhotoIcon />, label: 'Photo Library', onPick: () => stagePhotos(2) },
            { icon: <CameraIcon />, label: 'Take Photo', onPick: handleTakePhoto },
          ].map(({ icon, label, onPick }) => (
            <button key={label} className="attach-option" onClick={onPick}>
              {icon}
              <span>{label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Photos waiting to be sent */}
      {staged.length > 0 && !isReadOnly && (
        <div className="staged-strip" onClick={e => e.stopPropagation()}>
          {staged.map(p => (
            <div key={p.id} className="staged-photo">
              <img src={p.src} alt="" />
              <button className="staged-photo-remove" onClick={() => setStaged(prev => prev.filter(x => x.id !== p.id))} aria-label="Remove photo">
                <CloseIcon size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Compose bar */}
      {cantReply ? (
        <div className="broadcast-notice">
          <GroupIcon size={16} />
          <span>You were removed from this group, so you can't reply.</span>
        </div>
      ) : isReadOnly ? (
        <div className="broadcast-notice">
          <BroadcastIcon size={16} />
          <span>This is a read-only broadcast — you can't reply.</span>
        </div>
      ) : (
        <div className="compose-bar" onClick={e => e.stopPropagation()}>
          <button className="compose-icon-btn" onClick={e => { e.stopPropagation(); setShowAttach(s => !s) }}>
            <AddIcon />
          </button>
          <div className="compose-input-wrap">
            <input
              ref={inputRef}
              className="compose-input"
              placeholder={isGroup ? 'Message the group' : thread.isDirect ? 'Message' : 'Message (All office staff will see this)'}
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleSend() } }}
              onClick={e => e.stopPropagation()}
            />
          </div>
          <button className="send-btn" onClick={handleSend} disabled={!inputText.trim() && staged.length === 0} aria-label="Send">
            <SendIcon />
          </button>
        </div>
      )}


      {isGroup && (
        <BottomSheet open={showMembers} onClose={() => setShowMembers(false)}>
          <h3 className="group-sheet-title">{thread.title}</h3>
          <p className="group-sheet-sub">{memberRows.length} members{thread.removed ? ' · you are no longer in this group' : ''}</p>
          <ul className="group-sheet-list">
            {memberRows.map(m => (
              <li key={m.name} className="group-sheet-row">
                <span className="group-sheet-name">{m.name}{m.you ? ' (You)' : ''}</span>
                {m.office && <span className="msg-sender-office">Office</span>}
              </li>
            ))}
          </ul>
        </BottomSheet>
      )}
      {isGroup && infoMsg && (
        <div
          className="msg-info-screen"
          style={{
            transform: `translateX(${infoDrag != null ? screenWidth() + infoDrag : infoOpen ? 0 : screenWidth()}px)`,
            transition: infoDrag != null ? 'none' : 'transform 0.28s ease',
            pointerEvents: infoOpen ? 'auto' : 'none',
          }}
          onClick={e => e.stopPropagation()}
        >
          <StatusBar />
          <div className="app-header">
            <button className="app-header-back" onClick={() => setInfoOpen(false)} aria-label="Back to the conversation"><ArrowLeftIcon /></button>
            <span className="app-header-title">Message info</span>
            <div style={{ width: 40 }} />
          </div>
          <div className="msg-info-body">
            <div className="msg-info-preview">
              <div className="bubble bubble-sent">{infoMsg.text}</div>
              <span className="msg-time">{infoMsg.time}</span>
            </div>
            <div className="msg-info-legend">
              <div className="msg-info-legend-row"><ReadReceipt status="sent" size={20} /><span>Sent</span><span className="msg-info-legend-time">{infoMsg.time}</span></div>
              <div className="msg-info-legend-divider" />
              <div className="msg-info-legend-row"><ReadReceipt status="read" size={20} /><span>Read</span></div>
            </div>
            {[
              { label: 'Read', status: 'read', people: infoMsg.recipients.filter(r => r.read) },
              { label: 'Not read', status: 'sent', people: infoMsg.recipients.filter(r => !r.read) },
            ].filter(g => g.people.length > 0).map(g => (
              <div key={g.label} className="msg-info-group">
                <p className="group-sheet-sub group-sheet-heading">{g.label} ({g.people.length})</p>
                <ul className="group-sheet-list">
                  {g.people.map(r => (
                    <li key={r.name} className="group-sheet-row">
                      <span className="msg-info-tick"><ReadReceipt status={g.status} size={18} /></span>
                      <span className="group-sheet-name">{r.name}</span>
                      {isOfficeMember(r.name) && <span className="msg-sender-office">Office</span>}
                      {r.read && <span className="group-sheet-time">{r.readAt}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {showCameraWarning && (
        <AlertDialog
          title="Warning"
          message="Using the camera to take images poses a data security risk to care receivers, as some camera apps will save images on the device. It is recommended that any images taken are deleted permanently from the device gallery."
          actions={[{ label: 'OK', onClick: () => { setShowCameraWarning(false); setCameraWarningSeen(true); stagePhotos(1) } }]}
        />
      )}

      {/* Attachment preview */}
      {previewAttachment && (
        <AttachmentPreview attachment={previewAttachment} onClose={() => setPreviewAttachment(null)} />
      )}

    </div>
  )
})

// ─── Compose Screen ───────────────────────────────────────────

const INITIALS_COLORS = [
  { bg: '#e8e0f0', fg: '#5a3878' },
  { bg: '#ddeef8', fg: '#1a4a6e' },
  { bg: '#ddf0e8', fg: '#1a5a36' },
  { bg: '#f8eedc', fg: '#6e4210' },
  { bg: '#f0dde8', fg: '#6e1a3c' },
  { bg: '#ddf0ee', fg: '#1a5a52' },
]

const PersonAvatar = ({ person }) => {
  if (person.hasPhoto) {
    return (
      <div className="customer-avatar customer-avatar-photo" style={{ background: person.photoColor }}>
        {person.initials}
      </div>
    )
  }
  const palette = INITIALS_COLORS[person.id % INITIALS_COLORS.length]
  return (
    <div className="customer-avatar customer-avatar-initials" style={{ background: palette.bg, color: palette.fg }}>
      {person.initials}
    </div>
  )
}

const summariseReceivers = (receivers) => {
  if (!receivers.length) return ''
  const abbrev = r => {
    const parts = r.name.split(' ')
    return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0]
  }
  if (receivers.length === 1) return receivers[0].name
  const shown = receivers.slice(0, 2).map(abbrev).join(', ')
  const rest = receivers.length - 2
  return rest > 0 ? `${shown} +${rest}` : shown
}

// Slides up when it mounts and back down before it closes (every close path
// goes through `close`). With `allowGroup`, the list is one-at-a-time with a
// "New group" row at the top; that row switches the sheet to picking several
// people, handed back through onGroupDone.
function PersonPickerSheet({ title, items, selected, onToggle, onClose, single = false, allowGroup = false, onGroupDone, container }) {
  const [search, setSearch] = useState('')
  const [chipsExpanded, setChipsExpanded] = useState(false)
  const [shown, setShown] = useState(false)
  const [groupMode, setGroupMode] = useState(false)
  const [groupSel, setGroupSel] = useState([])

  useEffect(() => {
    let inner
    const outer = requestAnimationFrame(() => { inner = requestAnimationFrame(() => setShown(true)) })
    return () => { cancelAnimationFrame(outer); cancelAnimationFrame(inner) }
  }, [])
  const close = () => { setShown(false); setTimeout(onClose, 250) }

  const pickOne = !groupMode && (single || allowGroup)
  const current = groupMode ? groupSel : selected
  const visible = groupMode ? items.filter(p => !p.isOffice) : items
  const filtered = visible.filter(p => p.name.toLowerCase().includes(search.toLowerCase()))
  const toggleGroup = (p) => setGroupSel(prev => prev.some(r => r.id === p.id) ? prev.filter(r => r.id !== p.id) : [...prev, p])
  const toggle = groupMode ? toggleGroup : onToggle
  const canFinishGroup = groupSel.length >= 2

  const done = () => {
    if (groupMode) { if (!canFinishGroup) return; onGroupDone?.(groupSel) }
    close()
  }

  // With a close button (X) top left instead of a title; "New group" is
  // centred, with Done on the right once there are two people.
  const closeStyle = single || allowGroup
  const sheet = (
    <div className={`picker-overlay${shown ? ' picker-overlay--shown' : ''}`} onClick={close}>
      <div className="picker-sheet" onClick={e => e.stopPropagation()}>
        <div className="picker-handle" />
        {closeStyle ? (
          <div className="picker-header picker-header--close">
            <button className="picker-close-btn" onClick={close} aria-label="Close"><CloseIcon size={24} /></button>
            <h2>{groupMode ? 'New group' : ''}</h2>
            {groupMode
              ? <button className="picker-done-btn" onClick={done} disabled={!canFinishGroup}>Done</button>
              : <span />}
          </div>
        ) : (
          <div className="picker-header">
            <h2>{title}</h2>
            <button className="picker-done-btn" onClick={done}>Done</button>
          </div>
        )}
        <div className="picker-search">
          <div className="picker-search-bar">
            <SearchIcon size={18} />
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>
        {!pickOne && current.length > 0 && (
          <div className="picker-selected-container">
            <button className="picker-selected-summary" onClick={() => setChipsExpanded(s => !s)}>
              <span className="picker-summary-count">{current.length}</span>
              <span className="picker-summary-text">{summariseReceivers(current)}</span>
              {chipsExpanded ? <ChevronUpIcon size={16} /> : <ChevronDownIcon size={16} />}
            </button>
            {chipsExpanded && (
              <div className="picker-selected-area">
                {current.map(r => (
                  <div key={r.id} className="picker-selected-chip">
                    <span>{r.name}</span>
                    <button className="picker-chip-remove" onClick={e => { e.stopPropagation(); toggle(r) }} aria-label={`Remove ${r.name}`}>
                      <CloseIcon size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        <div className="picker-list">
          {allowGroup && !groupMode && !search.trim() && (
            <div className="picker-item picker-item--new-group" onClick={() => setGroupMode(true)}>
              <div className="customer-avatar customer-avatar-initials picker-new-group-avatar"><GroupIcon size={20} /></div>
              <div className="picker-item-info">
                <span className="picker-item-name">New group</span>
                <span className="picker-item-reach">Message several people at once</span>
              </div>
              <ChevronRightIcon size={20} />
            </div>
          )}
          {filtered.map((p, i) => {
            const isSelected = current.some(r => r.id === p.id)
            return (
              <div key={p.id}>
              {p.group && p.group !== filtered[i - 1]?.group && <div className="picker-group-heading">{p.group}</div>}
              <div className={`picker-item ${isSelected ? 'selected' : ''}`} onClick={() => { toggle(p); if (pickOne) close() }}>
                <PersonAvatar person={p} />
                <div className="picker-item-info">
                  <span className="picker-item-name">{p.name}</span>
                  {p.reachMeFor && <span className="picker-item-reach">{p.reachMeFor}</span>}
                </div>
                {isSelected && <TickIcon />}
              </div>
              </div>
            )
          })}
          {filtered.length === 0 && <div className="empty-state">No results found</div>}
        </div>
      </div>
    </div>
  )
  // Rendered in the phone frame, not inside the compose screen, which slides
  // in from the side: inside it the sheet would slide up and to the left.
  return container ? createPortal(sheet, container) : sheet
}

function ComposeScreen({ onBack, onSend, customers, totalUnread, isManager, pickerContainer }) {
  const [recipients, setRecipients] = useState(isManager ? [] : [OFFICE_RECIPIENT])
  // A Care Manager's first step is choosing who to message, so the list opens straight away.
  const [showRecipientPicker, setShowRecipientPicker] = useState(!!isManager)
  const recipient = recipients[0]
  const toOffice = !!recipient?.isOffice
  const isNewGroup = recipients.length > 1

  const [title, setTitle] = useState('')
  const [careReceivers, setCareReceivers] = useState([])
  const [message, setMessage] = useState('')
  const [showCarePicker, setShowCarePicker] = useState(false)
  const canSend = message.trim() && recipients.length > 0

  const toggleCare = (customer) => setCareReceivers(prev =>
    prev.some(r => r.id === customer.id) ? prev.filter(r => r.id !== customer.id) : [...prev, customer]
  )

  return (
    <div className="screen">
      <StatusBar />
      <div className="app-header compose-app-header">
        <button className="app-header-back" onClick={onBack}>
          <ArrowLeftIcon />
        </button>
        <span className="app-header-title">New Message</span>
        <div style={{ width: 40 }} />
      </div>

      <div className="compose-form">

        {/* To — carers only ever message Office, so there's nothing to pick.
            Care Managers (and above) choose one recipient: The Office, or a
            named carer or manager (AIOP-25209). One at a time: several
            people would be a group, which is defined in AIOP-25943. */}
        {isManager ? (
          <button className="compose-field-group compose-recipient-row" onClick={() => setShowRecipientPicker(true)}>
            <span className="compose-to-label">To:</span>
            <span className="compose-recipient-name" aria-label={recipients.length ? undefined : 'Select who to message'}>
              {!recipients.length ? <span className="compose-caret" /> : toOffice ? 'Office' : summariseReceivers(recipients)}
            </span>
            <ChevronRightIcon size={20} />
          </button>
        ) : (
          <div className="compose-field-group">
            <div className="compose-inline-row">
              <span className="compose-to-label">To:</span>
              <span>Office</span>
            </div>
          </div>
        )}

        {/* Who can see this — "Office" is more than one person */}
        {toOffice && (
          <div className="visibility-note">
            <InfoIcon size={16} />
            <p>Please note: Messages to the office can be seen by all office staff.</p>
          </div>
        )}

        <div className="compose-divider" />

        {/* Title — optional, matching web's own Employee-mode compose (an
            empty subject there falls back to the recipient's name; mobile
            has no equivalent distinct recipient to fall back to, since it's
            always "Office", so handleNewMessage below falls back to a
            preview of the message body instead). */}
        {recipients.length > 0 && <div className="compose-field-group">
          <label className="compose-field-label">{isNewGroup ? 'Group name' : 'Subject'} <span className="optional-label">Optional</span></label>
          <input
            className="form-input-mobile"
            placeholder={isNewGroup ? defaultGroupName(recipients.map(r => r.name).sort(byLastName)) : "What's this message about?"}
            value={title}
            onChange={e => setTitle(e.target.value)}
          />
        </div>}

        {/* Care receivers */}
        <div className="compose-field-group compose-tappable-group" style={{ display: 'none' }} onClick={() => setShowCarePicker(true)}>
          <div className="compose-inline-row">
            <span className="compose-to-label">Customer:</span>
            {careReceivers.length === 0 && <span className="optional-label">Optional</span>}
          </div>
          {careReceivers.length > 0 && (
            <div className="compose-chips-full" onClick={e => e.stopPropagation()}>
              {careReceivers.map(r => (
                <div key={r.id} className="compose-chip">
                  <span>{r.name}</span>
                  <button className="compose-chip-remove" onClick={e => { e.stopPropagation(); toggleCare(r) }} aria-label={`Remove ${r.name}`}>
                    <CloseIcon size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Message — mandatory (canSend depends only on this now) */}
        <div className="compose-field-group">
          <label className="compose-field-label">Message <span className="required">*</span></label>
          <textarea
            className="message-textarea"
            placeholder="Write your message..."
            value={message}
            onChange={e => setMessage(e.target.value)}
            rows={5}
          />
        </div>

        {/* Attachments */}
        <div className="compose-field-group">
          <label className="compose-field-label">Attachments</label>
          <div className="attachment-row">
            {[{ icon: <PhotoIcon />, label: 'Photo' }, { icon: <FileIcon />, label: 'File' }].map(({ icon, label }) => (
              <button key={label} className="attachment-btn">{icon}<span>{label}</span></button>
            ))}
          </div>
        </div>

        {/* Send */}
        <button
          className={`compose-send-btn ${!canSend ? 'disabled' : ''}`}
          disabled={!canSend}
          onClick={() => canSend && onSend({ title, careReceivers, message, recipient, recipients })}
        >
          Send Message <SendIcon size={18} />
        </button>

      </div>


      {showRecipientPicker && (
        <PersonPickerSheet
          title="To"
          items={RECIPIENTS}
          selected={recipients}
          onToggle={p => setRecipients([p])}
          onClose={() => setShowRecipientPicker(false)}
          single
          container={pickerContainer}
          allowGroup={GROUPS_ENABLED}
          onGroupDone={list => setRecipients(list)}
        />
      )}

      {showCarePicker && (
        <PersonPickerSheet
          title="Add Customers"
          items={customers}
          selected={careReceivers}
          onToggle={toggleCare}
          onClose={() => setShowCarePicker(false)}
        />
      )}
    </div>
  )
}

// ─── Root ────────────────────────────────────────────────────

export default function App() {
  // Defaults to Account (the real entry point), but skips straight to the
  // inbox when arriving via ?screen=inbox — e.g. a "Messages" tap from
  // mobile/account, which already showed Account once.
  const [outerView, setOuterView] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    return params.get('screen') === 'inbox' || params.get('thread') ? 'messaging' : 'account'
  })
  // mobile/account and mobile/messaging are separate pages, so the "Messages"
  // tap has no shared DOM to slide within — this plays a matching entrance
  // once, only for that specific arrival (never a direct visit or bottom-nav switch).
  const [entering] = useState(() =>
    new URLSearchParams(window.location.search).get('transition') === '1'
  )
  // A direct/reloaded ?thread=<slug> link opens straight into that thread,
  // already in its final ScreenSlider position — set via lazy initial state
  // (not a post-mount useEffect) so there's no inbox flash before it slides in.
  const [view, setView] = useState(() =>
    findThreadBySlug(new URLSearchParams(window.location.search).get('thread')) ? 'thread' : 'inbox'
  )
  const [activeThreadId, setActiveThreadId] = useState(() =>
    findThreadBySlug(new URLSearchParams(window.location.search).get('thread'))?.id ?? null
  )
  const [threads, setThreads] = useState(() => {
    const initial = findThreadBySlug(new URLSearchParams(window.location.search).get('thread'))
    // Pick up what was left unread last time (shared with the other pages).
    const stored = getStoredUnread()
    const base = stored
      ? ALL_THREADS.map(t => (t.id in stored ? { ...t, unread: stored[t.id] > 0, unreadCount: stored[t.id] } : t))
      : ALL_THREADS
    return initial ? base.map(t => t.id === initial.id ? { ...t, unread: false } : t) : base
  })
  const [threadMessages, setThreadMessages] = useState(ALL_THREAD_MESSAGES)
  const [connection, setConnection] = useState('online')
  const [composeVisible, setComposeVisible] = useState(false)
  const [composeExiting, setComposeExiting] = useState(false)
  const [actionTarget, setActionTarget] = useState(null)
  const [actionMenuY, setActionMenuY] = useState(0)
  const phoneFrameRef = useRef(null)
  const threadScreenRef = useRef(null)

  // Tell every other mobile page how many unread messages there are, so the
  // Account tab and the Messages row stay in step with this inbox.
  useEffect(() => { storeUnread(threads) }, [threads])

  // The Account screen's Messages badge follows the real unread messages
  // (total, as on the web), so it stays until threads are opened.
  const totalUnread = totalUnreadMessages(threads)
  const messageBadge = totalUnread

  const handleOpenActions = (msg, rect) => {
    if (actionTarget?.id === msg.id) { setActionTarget(null); return }
    const frameRect = phoneFrameRef.current?.getBoundingClientRect()
    if (!frameRect) return
    const rawTop = rect.bottom - frameRect.top
    const menuItemCount = msg.isMe ? 3 : 1
    const menuHeight = menuItemCount * 52 + 8
    const clamped = Math.min(rawTop + 4, frameRect.height - menuHeight - 16)
    setActionMenuY(Math.max(clamped, rect.top - frameRect.top))
    setActionTarget(msg)
  }

  const handleCloseActions = () => {
    setActionTarget(null)
    threadScreenRef.current?.dismissAll()
  }

  const handleMarkUnread = (id) => {
    setThreads(prev => prev.map(t => t.id === id ? { ...t, unread: true, unreadCount: 1 } : t))
  }

  const openCompose = () => {
    setComposeExiting(false)
    setComposeVisible(true)
    setView('compose')
  }

  const closeCompose = () => {
    setComposeExiting(true)
    setView('inbox')
    setTimeout(() => { setComposeVisible(false); setComposeExiting(false) }, 300)
  }

  const openThread = (id) => {
    const thread = threads.find(t => t.id === id)
    if (thread) history.pushState(null, '', `?thread=${slugifyThreadTitle(thread.title)}`)
    setActiveThreadId(id)
    setThreads(prev => prev.map(t => t.id === id ? { ...t, unread: false } : t))
    setView('thread')
  }

  const closeThread = () => {
    history.pushState(null, '', '?screen=inbox')
    setView('inbox')
  }

  const goToAccount = () => {
    history.pushState(null, '', window.location.pathname)
    setOuterView('account')
  }

  const handleReply = (text) => {
    const activeThreadForReply = threads.find(t => t.id === activeThreadId)
    const wasArchived = activeThreadForReply?.archivedByCarer
    const now = Date.now()
    setThreads(prev => {
      const updated = prev.find(t => t.id === activeThreadId)
      if (!updated) return prev
      const rest = prev.filter(t => t.id !== activeThreadId)
      return [
        { ...updated, lastSender: 'You', lastMessage: text, time: 'Just now', sentByMe: true, sentNotRead: true, unread: false, ...(wasArchived ? { archivedByCarer: false } : {}) },
        ...rest,
      ]
    })
    setThreadMessages(prev => ({
      ...prev,
      [activeThreadId]: [
        ...(prev[activeThreadId] || []),
        { id: now, isMe: true, text, time: 'Just now', day: 'Today', receipt: 'sent',
          ...(activeThreadForReply?.isGroup ? { recipients: recipientsFor(othersInGroup(activeThreadForReply)) } : {}) },
      ],
    }))
  }

  const handleToggleArchive = (id) => {
    history.pushState(null, '', '?screen=inbox')
    setThreads(prev => prev.map(t => t.id === id ? { ...t, archivedByCarer: !t.archivedByCarer } : t))
    setActiveThreadId(null)
    setView('inbox')
  }

  const handleNewMessage = ({ title, careReceivers, message, recipient, recipients }) => {
    // Two or more named people: a new group (AIOP-25943), started by me.
    if (recipients && recipients.length > 1) {
      const groupId = threads.reduce((max, t) => Math.max(max, t.id), 0) + 1
      const groupTitle = title.trim() || defaultGroupName(recipients.map(r => r.name).sort(byLastName))
      const group = makeGroup({
        id: groupId,
        title: groupTitle,
        officeMembers: recipients.filter(r => r.group === 'Managers').map(r => r.name),
        employeeMembers: [...recipients.filter(r => r.group === 'Carers').map(r => r.name), ME],
        lastSender: 'You',
        lastMessage: message,
        time: 'Just now',
        sentByMe: true,
        sentNotRead: true,
      })
      setThreads(prev => [group, ...prev])
      setThreadMessages(prev => ({
        ...prev,
        [groupId]: [
          { id: 1, type: 'event', text: `You created the group with ${recipients.map(r => r.name).join(', ')}.`, day: 'Today' },
          { id: 2, isMe: true, text: message, time: 'Just now', day: 'Today', receipt: 'sent', recipients: recipientsFor(othersInGroup(group)) },
        ],
      }))
      history.pushState(null, '', `?thread=${slugifyThreadTitle(group.title)}${IS_MANAGER ? '&role=manager' : ''}`)
      setActiveThreadId(groupId)
      setComposeVisible(false)
      setView('thread')
      return
    }
    // A named recipient: one thread per pair, so reuse it if there is one
    // (AIOP-25208: reuse an existing thread for that pair).
    if (recipient && !recipient.isOffice) {
      // No title: carry on the plain thread with that person. A title starts a
      // separate thread about that subject, as on web.
      const subject = title.trim()
      const existing = subject ? null : threads.find(t => t.isDirect && !t.subject && t.title === recipient.name)
      const threadId = existing ? existing.id : threads.reduce((max, t) => Math.max(max, t.id), 0) + 1
      const newMsg = { id: (threadMessages[threadId]?.length || 0) + 1, isMe: true, text: message, time: 'Just now', day: 'Today', receipt: 'sent' }
      const updated = { id: threadId, isDirect: true, title: subject || recipient.name, withName: recipient.name, ...(subject ? { subject } : {}), careReceiver: null, participants: recipient.reachMeFor, archivedByCarer: false,
        lastSender: 'You', lastMessage: message, time: 'Just now', unread: false, sentByMe: true, sentNotRead: true }
      setThreads(prev => [updated, ...prev.filter(t => t.id !== threadId)])
      setThreadMessages(prev => ({ ...prev, [threadId]: [...(prev[threadId] || []), newMsg] }))
      history.pushState(null, '', `?thread=${slugifyThreadTitle(subject || recipient.name)}${IS_MANAGER ? '&role=manager' : ''}`)
      setActiveThreadId(threadId)
      setComposeVisible(false)
      setView('thread')
      return
    }
    const newId = threads.reduce((max, t) => Math.max(max, t.id), 0) + 1
    // An empty title falls back to a preview of the message body — the
    // mobile equivalent of web's own "empty subject falls back to the
    // recipient's name" convention. Mobile has no distinct recipient name
    // to fall back to (every thread is "Office"), so the message itself is
    // the next most useful thing to show as the thread's title.
    const fallbackTitle = message.trim().length > 40 ? `${message.trim().slice(0, 40)}…` : message.trim()
    const newThreadTitle = title.trim() || fallbackTitle
    const newThread = {
      id: newId,
      title: newThreadTitle,
      careReceiver: careReceivers.length > 0 ? careReceivers.map(r => r.name).join(', ') : null,
      participants: 'Office',
      lastSender: 'You',
      lastMessage: message,
      time: 'Just now',
      unread: false,
      sentByMe: true,
      sentNotRead: true,
    }
    setThreads(prev => [newThread, ...prev])
    setThreadMessages(prev => ({
      ...prev,
      [newId]: [{ id: 1, isMe: true, text: message, time: 'Just now', day: 'Today', receipt: 'sent' }],
    }))
    history.pushState(null, '', `?thread=${slugifyThreadTitle(newThreadTitle)}`)
    setActiveThreadId(newId)
    setComposeVisible(false)
    setView('thread')
  }

  const handleMessageDeleted = (msgId) => {
    const updatedMsgs = (threadMessages[activeThreadId] || []).filter(m => m.id !== msgId)
    setThreadMessages(prev => ({ ...prev, [activeThreadId]: updatedMsgs }))
    const last = updatedMsgs[updatedMsgs.length - 1]
    setThreads(prev => prev.map(t =>
      t.id !== activeThreadId ? t : {
        ...t,
        lastMessage: last ? (last.text || '') : '',
        sentByMe: last ? last.isMe : t.sentByMe,
      }
    ))
  }

  const activeThread = threads.find(t => t.id === activeThreadId) || null
  const canReplyInThread = !activeThread?.isBroadcast

  return (
    <>
      <DevToolbar floating>
        <DevEdit containerRef={phoneFrameRef} prototypeId={window.location.pathname + window.location.search} />
        <DevMode containerRef={phoneFrameRef} />
        <DevComments containerRef={phoneFrameRef} prototypeId={window.location.pathname + window.location.search} />
        <WireframeToggle />
        <AuditCapture containerRef={phoneFrameRef} />
      </DevToolbar>
      <div className="phone-wrap">
      <a href="../../" className="back-link">
        <ChevronLeftIcon size={16} /> Prototypes
      </a>
      <div className="msg-demo-stack">
      {outerView === 'messaging' && (
        <div className="msg-demo-controls">
          <span className="msg-demo-label">Signed in as</span>
          <SegmentedToggle
            options={[{ value: 'carer', label: 'Carer' }, { value: 'manager', label: 'Care Manager' }]}
            value={IS_MANAGER ? 'manager' : 'carer'}
            onChange={v => { window.location.href = `${window.location.pathname}?screen=inbox${v === 'manager' ? '&role=manager' : ''}` }}
          />
          {view === 'thread' && (
            <>
              <span className="msg-demo-label">Sending photos</span>
              <SegmentedToggle options={UPLOAD_OUTCOME_OPTIONS} value={connection} onChange={setConnection} />
            </>
          )}
        </div>
      )}
      <div className="phone-frame" ref={phoneFrameRef}>
        <div className={`screen-area page-slide ${entering ? 'slide-entering' : ''}`}>
          <ScreenSlider
            secondaryActive={outerView === 'messaging'}
            primary={
              <AccountScreen
                hideNav
                onGoToMessages={() => setOuterView('messaging')}
                onGoToMileage={() => { window.location.href = '../mileage-pay/?screen=mileage&transition=1' }}
                onGoToHolidays={() => { window.location.href = '../holidays/?screen=holidays&transition=1' }}
                messagesUnread={messageBadge}
              />
            }
            secondary={
              <>
                <ScreenSlider
                  secondaryActive={view === 'thread'}
                  primary={
                    <InboxScreen
                      threads={threads}
                      onOpenThread={openThread}
                      onToggleArchive={handleToggleArchive}
                      onCompose={openCompose}
                      onBack={goToAccount}
                      totalUnread={totalUnread}
                    />
                  }
                  secondary={
                    <ThreadScreen
                      ref={threadScreenRef}
                      thread={activeThread}
                      messages={activeThreadId ? (threadMessages[activeThreadId] || []) : []}
                      onBack={closeThread}
                      onMessageSent={handleReply}
                      onMarkUnread={handleMarkUnread}
                      onToggleArchive={handleToggleArchive}
                      onMessageDeleted={handleMessageDeleted}
                      totalUnread={totalUnread}
                      onOpenActions={handleOpenActions}
                      onCloseActions={handleCloseActions}
                      connection={connection}
                    />
                  }
                />
                {composeVisible && (
                  <div className={`compose-overlay ${composeExiting ? 'exiting' : 'entering'}`}>
                    <ComposeScreen
                      onBack={closeCompose}
                      onSend={handleNewMessage}
                      customers={CUSTOMERS}
                      totalUnread={totalUnread}
                      isManager={IS_MANAGER}
                      pickerContainer={phoneFrameRef.current}
                    />
                  </div>
                )}
              </>
            }
          />
        </div>
        {outerView === 'account' ? (
          <AppNav
            activeTab="account"
            messagesUnread={messageBadge}
            links={{ customers: '../customers/', bookings: '../tag-in-out/', notifications: '../notifications/' }}
          />
        ) : view === 'inbox' ? (
          <AppNav
            activeTab={null}
            messagesUnread={messageBadge}
            links={{ customers: '../customers/', bookings: '../tag-in-out/', notifications: '../notifications/', account: '../account/' }}
          />
        ) : null}
        {actionTarget && (
          <div className="phone-frame-overlay" onClick={handleCloseActions}>
            <div
              className={`actions-menu ${actionTarget.isMe ? 'actions-menu--mine' : 'actions-menu--theirs'}`}
              style={{ position: 'absolute', top: actionMenuY }}
              onClick={e => e.stopPropagation()}
            >
              {canReplyInThread && (
                <button onClick={() => { threadScreenRef.current?.replyToMessage(actionTarget); handleCloseActions() }}>
                  <ReplyIcon /> Reply
                </button>
              )}
              {actionTarget.isMe && (
                <button onClick={() => { threadScreenRef.current?.editMessage(actionTarget); handleCloseActions() }}>
                  <EditActionIcon /> Edit
                </button>
              )}
              {actionTarget.isMe && (
                <button className="action-delete" onClick={() => { threadScreenRef.current?.deleteMessage(actionTarget); handleCloseActions() }}>
                  <DeleteActionIcon /> Delete
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      </div>
      </div>
    </>
  )
}
