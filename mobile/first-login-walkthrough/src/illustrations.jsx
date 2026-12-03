// Friendly, on-brand illustrations for the walkthrough. Flat shapes, rounded
// corners, the PASS purples plus a little green/amber for warmth. Each one
// sits on the same soft lavender blob so the set reads as one family.
import carer from './carer.png'
import arthur from '../../../Images/Customer=Arthur.png'

const SKIN = '#deaa7c'
const SKIN_SHADE = '#c98f60'

const P = {
  deep: '#42105c',
  purple: '#6d1b98',
  bright: '#9a26d6',
  tint: '#f1d6ff',
  light: '#c08ad9',
  lav: '#dcd9e4',
  pale: '#f5f5f6',
  green: '#21a621',
  greenPale: '#e8f1e8',
  amber: '#f0a205',
  ink: '#333333',
}

function Scene({ children, label }) {
  return (
    <svg className="fw-illustration" viewBox="0 0 320 240" role="img" aria-label={label}>
      <ellipse cx="160" cy="122" rx="132" ry="100" fill={P.tint} />
      <circle cx="52" cy="48" r="6" fill={P.bright} opacity="0.35" />
      <circle cx="274" cy="38" r="9" fill={P.amber} opacity="0.7" />
      <circle cx="288" cy="190" r="5" fill={P.bright} opacity="0.35" />
      <circle cx="36" cy="176" r="8" fill={P.green} opacity="0.5" />
      <path d="M264 66l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#fff" />
      <path d="M62 112l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#fff" />
      {children}
    </svg>
  )
}

export function HelloIllustration() {
  return (
    <Scene label="A friendly carer saying hello">
      <defs>
        {/* Union of the blob and everything above its middle, so her head
            can pop out of the top while her legs stay inside the blob. */}
        <clipPath id="fw-carer-clip">
          <ellipse cx="160" cy="122" rx="132" ry="100" />
          <rect x="0" y="0" width="320" height="122" />
        </clipPath>
      </defs>
      <g clipPath="url(#fw-carer-clip)">
        <image href={carer} x="76" y="26" width="192" height="198" preserveAspectRatio="xMidYMid meet" />
      </g>
      <path d="M236 60l-10 26 30-20z" fill="#fff" stroke={P.bright} strokeWidth="4" strokeLinejoin="round" />
      <rect x="226" y="26" width="74" height="44" rx="16" fill="#fff" stroke={P.bright} strokeWidth="4" />
      <text x="263" y="58" textAnchor="middle" fontFamily="Barlow, sans-serif" fontWeight="700" fontSize="24" fill={P.purple}>Hi!</text>
    </Scene>
  )
}

export function ScheduleIllustration() {
  const days = [0, 1, 2, 3, 4, 5, 6]
  return (
    <Scene label="A day strip and booking cards showing customer alerts and access details">
      <defs>
        <clipPath id="fw-customer-clip"><circle cx="234" cy="106" r="17" /></clipPath>
      </defs>
      <rect x="88" y="28" width="144" height="34" rx="12" fill="#fff" />
      <rect x="88" y="28" width="144" height="11" rx="12" fill={P.light} />
      <rect x="88" y="34" width="144" height="5" fill={P.light} />
      <rect x="116" y="22" width="6" height="12" rx="3" fill="#fff" stroke={P.light} strokeWidth="2.5" />
      <rect x="198" y="22" width="6" height="12" rx="3" fill="#fff" stroke={P.light} strokeWidth="2.5" />
      {days.map(i => (
        <circle key={i} cx={106 + i * 18} cy="51" r={i === 2 ? 7 : 3} fill={i === 2 ? P.light : P.lav} />
      ))}
      <rect x="64" y="72" width="192" height="88" rx="16" fill="#fff" />
      <rect x="64" y="72" width="8" height="88" rx="4" fill={P.bright} />
      <circle cx="90" cy="90" r="6" fill="none" stroke={P.bright} strokeWidth="3" />
      <path d="M90 86v4l3 2" stroke={P.bright} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <rect x="104" y="86" width="52" height="8" rx="4" fill={P.bright} />
      <rect x="82" y="104" width="112" height="9" rx="4.5" fill={P.deep} />
      <circle cx="234" cy="106" r="19" fill="#fff" stroke={P.tint} strokeWidth="3" />
      <image href={arthur} x="217" y="89" width="34" height="34" clipPath="url(#fw-customer-clip)" preserveAspectRatio="xMidYMid slice" />
      <line x1="82" y1="124" x2="238" y2="124" stroke={P.lav} strokeWidth="2" />
      <rect x="82" y="134" width="64" height="16" rx="8" fill="#fff" stroke="#e61c1c" strokeWidth="2" />
      <text x="114" y="146" textAnchor="middle" fontFamily="Barlow, sans-serif" fontWeight="600" fontSize="10" fill="#e61c1c">Allergies</text>
      <g transform="translate(228 142)" fill="none" stroke={P.purple} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="0" cy="0" r="5" />
        <path d="M5 0h12M13 0v5M17 0v4" />
      </g>
      <rect x="64" y="172" width="192" height="44" rx="16" fill="#fff" opacity="0.9" />
      <rect x="64" y="172" width="8" height="44" rx="4" fill={P.lav} />
      <rect x="82" y="184" width="52" height="8" rx="4" fill={P.lav} />
      <rect x="82" y="200" width="110" height="8" rx="4" fill={P.lav} />
    </Scene>
  )
}

// A small, fixed QR-style pattern: three finder squares plus data cells.
function QrCode({ x, y, size, color = P.deep }) {
  const n = 9
  const cell = size / n
  const rows = [
    '111111101', '100001001', '101101110', '101101001', '100001100',
    '111111010', '000000011', '110101110', '011010101',
  ]
  const finder = (r, c) => (r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3)
  const cells = []
  rows.forEach((row, r) => [...row].forEach((v, c) => {
    if (v === '1' && !finder(r, c)) cells.push(<rect key={`${r}-${c}`} x={x + c * cell} y={y + r * cell} width={cell} height={cell} fill={color} />)
  }))
  const eye = (cx, cy) => (
    <g key={`${cx}-${cy}`}>
      <rect x={x + cx * cell} y={y + cy * cell} width={cell * 3} height={cell * 3} fill={color} />
      <rect x={x + (cx + 0.6) * cell} y={y + (cy + 0.6) * cell} width={cell * 1.8} height={cell * 1.8} fill="#fff" />
      <rect x={x + (cx + 1) * cell} y={y + (cy + 1) * cell} width={cell} height={cell} fill={color} />
    </g>
  )
  return <g>{cells}{eye(0, 0)}{eye(6, 0)}{eye(0, 6)}</g>
}

export function TagInIllustration() {
  const corner = (x, y, dx, dy) => (
    <path d={`M${x} ${y + dy * 14}V${y}H${x + dx * 14}`} fill="none" stroke={P.green} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  )
  return (
    <Scene label="A carer holding a phone and scanning a customer's QR code">
      {/* the customer's QR tag, partly behind the phone */}
      <rect x="40" y="96" width="92" height="92" rx="10" fill="#fff" />
      <QrCode x={52} y={108} size={68} />
      {/* palm and wrist, behind the phone */}
      <path d="M118 150h96v42q0 26-26 26h-44q-26 0-26-26z" fill={SKIN} />
      {/* phone */}
      <rect x="104" y="14" width="116" height="180" rx="20" fill={P.deep} />
      <rect x="110" y="20" width="104" height="168" rx="15" fill="#fff" />
      <rect x="110" y="20" width="104" height="26" rx="15" fill={P.purple} />
      <rect x="110" y="34" width="104" height="12" fill={P.purple} />
      <rect x="146" y="25" width="32" height="5" rx="2.5" fill="#fff" opacity="0.85" />
      <QrCode x={132} y={64} size={60} />
      {corner(124, 56, 1, 1)}
      {corner(200, 56, -1, 1)}
      {corner(124, 136, 1, -1)}
      {corner(200, 136, -1, -1)}
      <rect x="120" y="98" width="84" height="4" rx="2" fill={P.amber} />
      <rect x="132" y="158" width="60" height="22" rx="11" fill={P.green} />
      <text x="162" y="174" textAnchor="middle" fontFamily="Barlow, sans-serif" fontWeight="600" fontSize="13" fill="#fff">Tag in</text>
      {/* fingers curl round the right edge, thumb rests on the left */}
      {[112, 132, 152, 172].map(y => (
        <rect key={y} x="208" y={y} width="22" height="17" rx="8.5" fill={SKIN} stroke={SKIN_SHADE} strokeWidth="1.5" />
      ))}
      <rect x="96" y="132" width="26" height="17" rx="8.5" fill={SKIN} stroke={SKIN_SHADE} strokeWidth="1.5" transform="rotate(-62 109 140)" />
    </Scene>
  )
}

export function TasksIllustration() {
  // done, done, not done (amber with a cross)
  const rows = [
    { state: 'done', w: 88 },
    { state: 'done', w: 70 },
    { state: 'notdone', w: 96 },
  ]
  return (
    <Scene label="A task list with two done tasks and one not done, and a note">
      <rect x="72" y="32" width="176" height="150" rx="18" fill="#fff" />
      {rows.map((r, i) => {
        const cy = 70 + i * 40
        const colour = r.state === 'done' ? P.green : P.amber
        return (
          <g key={i}>
            <circle cx="104" cy={cy} r="14" fill={colour} />
            {r.state === 'done'
              ? <path d={`M97 ${cy}l5 5 9-10`} fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              : <path d={`M98 ${cy - 6}l12 12M110 ${cy - 6}l-12 12`} fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />}
            <rect x="130" y={cy - 10} width={r.w} height="9" rx="4.5" fill={P.deep} />
            <rect x="130" y={cy + 5} width="52" height="6" rx="3" fill={r.state === 'notdone' ? P.amber : P.lav} opacity={r.state === 'notdone' ? 0.6 : 1} />
          </g>
        )
      })}
      <g transform="translate(10 14) rotate(-6 214 176)">
        <rect x="170" y="150" width="96" height="62" rx="12" fill={P.amber} />
        <rect x="182" y="164" width="60" height="7" rx="3.5" fill="#fff" opacity="0.9" />
        <rect x="182" y="178" width="72" height="7" rx="3.5" fill="#fff" opacity="0.9" />
        <rect x="182" y="192" width="40" height="7" rx="3.5" fill="#fff" opacity="0.9" />
      </g>
      <g transform="translate(10 14) rotate(40 252 150)">
        <rect x="246" y="116" width="12" height="52" rx="3" fill={P.purple} />
        <path d="M246 168h12l-6 12z" fill={P.deep} />
      </g>
    </Scene>
  )
}

export function TagOutIllustration() {
  return (
    <Scene label="Tagging out when the booking is finished">
      <circle cx="160" cy="96" r="58" fill="#fff" />
      <circle cx="160" cy="96" r="58" fill="none" stroke={P.lav} strokeWidth="6" />
      <path d="M160 38a58 58 0 1 1-41 17" fill="none" stroke={P.bright} strokeWidth="6" strokeLinecap="round" />
      <path d="M160 64v34l22 14" fill="none" stroke={P.purple} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="226" cy="150" r="22" fill={P.green} />
      <path d="M216 150l7 7 13-14" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="112" y="190" width="96" height="32" rx="16" fill="#fff" stroke={P.purple} strokeWidth="3" />
      <text x="160" y="212" textAnchor="middle" fontFamily="Barlow, sans-serif" fontWeight="600" fontSize="17" fill={P.purple}>Tag out</text>
    </Scene>
  )
}

export function MessagesIllustration() {
  return (
    <Scene label="A conversation with the office">
      <circle cx="82" cy="84" r="18" fill={P.bright} />
      {/* Icons/Messages.svg, verbatim path */}
      <path transform="translate(70 72)" fill="#fff" d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z" />
      <circle cx="96" cy="68" r="10" fill="#e31c4a" stroke="#fff" strokeWidth="2.5" />
      <text x="96" y="72.5" textAnchor="middle" fontFamily="Barlow, sans-serif" fontWeight="700" fontSize="13" fill="#fff">1</text>
      <rect x="108" y="58" width="132" height="52" rx="18" fill="#fff" />
      <rect x="124" y="74" width="92" height="8" rx="4" fill={P.lav} />
      <rect x="124" y="90" width="60" height="8" rx="4" fill={P.lav} />
      <rect x="84" y="126" width="136" height="52" rx="18" fill={P.purple} />
      <rect x="100" y="142" width="96" height="8" rx="4" fill="#fff" opacity="0.9" />
      <rect x="100" y="158" width="64" height="8" rx="4" fill="#fff" opacity="0.9" />
      <circle cx="244" cy="152" r="18" fill={P.tint} stroke={P.purple} strokeWidth="3" />
      <circle cx="238" cy="150" r="2.5" fill={P.deep} />
      <circle cx="250" cy="150" r="2.5" fill={P.deep} />
      <path d="M237 158q7 6 14 0" fill="none" stroke={P.deep} strokeWidth="2.5" strokeLinecap="round" />
    </Scene>
  )
}

export function MoreIllustration() {
  const rows = [
    { y: 28, x: 56, color: P.bright, label: 'Assessment Hero' },
    { y: 88, x: 86, color: P.green, label: 'Request holiday' },
    { y: 148, x: 56, color: P.amber, label: 'View mileage' },
  ]
  return (
    <Scene label="Assessment Hero, holiday requests and mileage">
      {rows.map((r, i) => (
        <g key={r.label}>
          <rect x={r.x} y={r.y} width="208" height="52" rx="16" fill="#fff" />
          <circle cx={r.x + 30} cy={r.y + 26} r="20" fill={r.color} />
          <g fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" transform={`translate(${r.x + 30} ${r.y + 26})`}>
            {i === 0 && (<><rect x="-4" y="-11" width="8" height="14" rx="4" /><path d="M-8 -2q0 9 8 9t8-9M0 7v4M-4 11h8" /></>)}
            {i === 1 && (<><circle cx="0" cy="0" r="5" /><path d="M0 -11v3M0 8v3M-11 0h3M8 0h3M-8 -8l2 2M6 6l2 2M8 -8l-2 2M-6 6l-2 2" /></>)}
            {i === 2 && (<><path d="M-11 4v-4l3-7h16l3 7v4z" /><circle cx="-6" cy="6" r="2" /><circle cx="6" cy="6" r="2" /></>)}
          </g>
          <text x={r.x + 62} y={r.y + 32} fontFamily="Barlow, sans-serif" fontWeight="600" fontSize="18" fill={P.deep}>{r.label}</text>
        </g>
      ))}
    </Scene>
  )
}
