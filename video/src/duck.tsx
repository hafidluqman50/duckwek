import React from 'react'

// Same polygons as frontend/components/duck/DuckSvg.tsx (copied, not imported, so frontend/ stays untouched).
const BODY = {
  balanced: '40,72 56,54 94,52 122,62 118,86 84,98 50,94',
  sprint: '30,66 56,56 94,54 124,62 116,82 84,92 46,88',
  tank: '42,74 52,48 96,46 126,62 122,92 84,102 46,98',
}
export type Template = keyof typeof BODY
export type Slot = 'wings' | 'tail' | 'bill' | null

export function Duck({ color = '#FFC93C', bill = '#FF9F1C', template = 'balanced', part = null, width = 150, flapDeg = 0, style }: { color?: string; bill?: string; template?: Template; part?: Slot; width?: number; flapDeg?: number; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 150 105" width={width} height={(width * 105) / 150} style={{ display: 'block', overflow: 'visible', ...style }}>
      {part === 'tail' && <polygon points="36,64 6,52 16,72 6,92 38,84" fill="#FF9F1C" stroke="#000" strokeWidth="4" strokeLinejoin="round" />}
      <polygon points={BODY[template]} fill={color} stroke="#000" strokeWidth="5" strokeLinejoin="round" />
      <polygon points="52,60 90,56 72,72" fill="#fff" opacity="0.3" />
      {part === 'wings' && (
        <g style={{ transformOrigin: '80px 66px', transform: `rotate(${flapDeg}deg)` }}>
          <polygon points="58,66 98,34 110,40 90,74" fill="#fff" stroke="#000" strokeWidth="4" strokeLinejoin="round" />
          <polyline points="70,60 100,38" fill="none" stroke="#FF7AB6" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      <polygon points="88,52 90,30 106,20 120,28 122,48 110,58" fill={color} stroke="#000" strokeWidth="5" strokeLinejoin="round" />
      {part === 'bill' ? <polygon points="118,30 147,39 118,48" fill="#9AA3B8" stroke="#000" strokeWidth="4" strokeLinejoin="round" /> : <polygon points="120,32 140,39 120,46" fill={bill} stroke="#000" strokeWidth="4" strokeLinejoin="round" />}
      <circle cx="109" cy="34" r="4" fill="#000" />
      <circle cx="110.5" cy="32.5" r="1.2" fill="#fff" />
    </svg>
  )
}

export function MiniDuck({ color, width = 40, eye = true, style }: { color: string; width?: number; eye?: boolean; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 120 100" width={width} height={(width * 100) / 120} style={{ display: 'block', overflow: 'visible', ...style }}>
      <polygon points="10,60 30,40 70,38 100,50 95,75 60,88 25,84" fill={color} stroke="#000" strokeWidth="7" strokeLinejoin="round" />
      <polygon points="70,40 72,18 88,8 102,16 104,36 92,46" fill={color} stroke="#000" strokeWidth="7" strokeLinejoin="round" />
      <polygon points="102,20 119,27 102,34" fill="#FF9F1C" stroke="#000" strokeWidth="6" />
      {eye && <circle cx="91" cy="23" r="4" fill="#000" />}
    </svg>
  )
}

// The landing egg (docs/design/v1.1). crack 0..1 shows the crack line; split 0..1 opens the shell.
export function Egg({ width = 80, crack = 0, split = 0, style }: { width?: number; crack?: number; split?: number; style?: React.CSSProperties }) {
  const path = 'M30 4C14 4 6 30 6 48c0 16 11 26 24 26s24-10 24-26C54 30 46 4 30 4z'
  if (split <= 0) {
    return (
      <svg viewBox="0 0 60 76" width={width} height={(width * 76) / 60} style={{ display: 'block', overflow: 'visible', ...style }}>
        <path d={path} fill="#fff" stroke="#000" strokeWidth="5" />
        <path d="M14 40l9 8 6-10 8 10 9-8" fill="none" stroke="#000" strokeWidth="4" strokeLinejoin="round" opacity={crack} />
      </svg>
    )
  }
  const dx = split * 22
  const dy = split * 18
  return (
    <svg viewBox="0 0 60 76" width={width} height={(width * 76) / 60} style={{ display: 'block', overflow: 'visible', opacity: 1 - Math.max(0, split - 0.6) * 2.5, ...style }}>
      <defs>
        <clipPath id="eggTop"><polygon points="-20,-20 80,-20 80,40 46,40 37,50 29,38 23,48 14,40 -20,40" /></clipPath>
        <clipPath id="eggBottom"><polygon points="-20,40 14,40 23,48 29,38 37,50 46,40 80,40 80,100 -20,100" /></clipPath>
      </defs>
      <g clipPath="url(#eggTop)" transform={`translate(${-dx * 0.4},${-dy}) rotate(${-split * 25} 30 40)`}>
        <path d={path} fill="#fff" stroke="#000" strokeWidth="5" />
      </g>
      <g clipPath="url(#eggBottom)" transform={`translate(${dx * 0.2},${dy * 0.3})`}>
        <path d={path} fill="#fff" stroke="#000" strokeWidth="5" />
      </g>
    </svg>
  )
}
