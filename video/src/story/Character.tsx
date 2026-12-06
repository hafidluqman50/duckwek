// Expressive duck for the story video (plan 0021). Original character art in the DuckWek flat style
// (thick black strokes, flat fills). Side / three-quarter view facing right, with brows, two eyes and a bill that opens.
import React from 'react'

export type Mood = 'neutral' | 'wow' | 'determined' | 'ouch' | 'happy' | 'worried' | 'cheeky'

type Face = { browL: number; browR: number; browY: number; eyeRy: number; open: number; blush: boolean }
const FACES: Record<Mood, Face> = {
  neutral: { browL: 0, browR: 0, browY: 0, eyeRy: 14, open: 0, blush: false },
  wow: { browL: -14, browR: 14, browY: -9, eyeRy: 18, open: 1, blush: false },
  determined: { browL: 22, browR: -22, browY: 4, eyeRy: 9, open: 0.15, blush: false },
  ouch: { browL: -18, browR: 18, browY: -2, eyeRy: 0, open: 0.8, blush: false },
  happy: { browL: -8, browR: 8, browY: -6, eyeRy: 0, open: 0.75, blush: true },
  worried: { browL: -20, browR: 20, browY: -4, eyeRy: 12, open: 0.3, blush: false },
  cheeky: { browL: 10, browR: -16, browY: 0, eyeRy: 11, open: 0.35, blush: false },
}

export interface CharProps {
  width: number
  color?: string
  mood?: Mood
  look?: [number, number] // pupil offset, -1..1
  flap?: number // wing angle in degrees
  run?: number // phase for the feet; undefined = standing still
  blink?: boolean
  helmet?: { color: string; deco: 'stars' | 'flame'; number?: string }
  sparkle?: number // 0..1 star sparkles in the eyes
  style?: React.CSSProperties
}

export function StoryDuck({ width, color = '#FFC93C', mood = 'neutral', look = [0.3, 0], flap = 0, run, blink = false, helmet, sparkle = 0, style }: CharProps) {
  const f = FACES[mood]
  const eyeRy = blink ? 1.5 : f.eyeRy
  const px = look[0] * 4, py = look[1] * 4
  const lower = 6 + f.open * 14 // lower bill drop
  const stroke = '#000'
  const legA = run === undefined ? 0 : Math.sin(run) * 22
  const legB = run === undefined ? 0 : Math.sin(run + Math.PI) * 22
  const leg = (x: number, a: number) => (
    <g transform={`rotate(${a} ${x} 150)`}>
      <line x1={x} y1={150} x2={x} y2={170} stroke="#FF9F1C" strokeWidth={7} strokeLinecap="round" />
      <polygon points={`${x - 4},170 ${x + 16},170 ${x + 8},178 ${x - 4},178`} fill="#FF9F1C" stroke={stroke} strokeWidth={4} strokeLinejoin="round" />
    </g>
  )
  // Eyes: far eye (smaller, behind) at 126,58; near eye at 152,56.
  const eye = (cx: number, cy: number, rx: number, k: number) => {
    if (mood === 'ouch') {
      const s = rx * 0.7
      return <g stroke={stroke} strokeWidth={5} strokeLinecap="round"><line x1={cx - s} y1={cy - s} x2={cx + s} y2={cy + s} /><line x1={cx - s} y1={cy + s} x2={cx + s} y2={cy - s} /></g>
    }
    if (mood === 'happy' || eyeRy <= 0) {
      return <path d={`M${cx - rx} ${cy + 3} Q${cx} ${cy - rx * 1.1} ${cx + rx} ${cy + 3}`} fill="none" stroke={stroke} strokeWidth={5} strokeLinecap="round" />
    }
    const ry = eyeRy * k
    return (
      <g>
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#fff" stroke={stroke} strokeWidth={4} />
        {ry > 3 && <circle cx={cx + px * k} cy={cy + py * k} r={Math.min(rx, ry) * 0.55} fill="#000" />}
        {ry > 3 && <circle cx={cx + px * k + 2.5} cy={cy + py * k - 3} r={2.4 * k} fill="#fff" />}
        {sparkle > 0 && ry > 3 && <path d={starPath(cx + px * k - 2, cy + py * k + 1, 4 * k * sparkle)} fill="#FFC93C" />}
        {/* lids for determined / cheeky look */}
        {(mood === 'determined' || mood === 'cheeky') && <rect x={cx - rx - 2} y={cy - ry - 4} width={rx * 2 + 4} height={ry * 0.55 + 4} fill={color} />}
      </g>
    )
  }
  return (
    <svg viewBox="0 0 210 185" width={width} height={(width * 185) / 210} style={{ display: 'block', overflow: 'visible', ...style }}>
      {leg(78, legA)}
      {leg(104, legB)}
      {/* tail */}
      <polygon points="34,104 6,86 18,112 8,130 40,124" fill={color} stroke={stroke} strokeWidth={6} strokeLinejoin="round" />
      {/* body */}
      <ellipse cx={92} cy={118} rx={64} ry={42} fill={color} stroke={stroke} strokeWidth={6} />
      <ellipse cx={84} cy={104} rx={34} ry={12} fill="#fff" opacity={0.28} />
      {helmet?.number && (
        <g>
          <circle cx={70} cy={124} r={17} fill="#fff" stroke={stroke} strokeWidth={4} />
          <text x={70} y={131} textAnchor="middle" fontFamily="'Lilita One', sans-serif" fontSize={20} fill="#000">{helmet.number}</text>
        </g>
      )}
      {/* wing */}
      <g transform={`rotate(${-flap} 96 108)`}>
        <path d="M70 108 Q100 92 128 104 Q112 128 78 124 Z" fill={color} stroke={stroke} strokeWidth={5} strokeLinejoin="round" />
        <path d="M84 112 Q100 106 114 110" fill="none" stroke={stroke} strokeWidth={3} strokeLinecap="round" opacity={0.5} />
      </g>
      {/* head */}
      <circle cx={140} cy={62} r={40} fill={color} stroke={stroke} strokeWidth={6} />
      {helmet && (
        <g>
          <path d="M98 76 Q94 30 136 20 Q176 16 186 50 L176 54 Q160 34 134 38 Q112 44 108 78 Z" fill={helmet.color} stroke={stroke} strokeWidth={5} strokeLinejoin="round" />
          {helmet.deco === 'stars'
            ? [[124, 30, 6], [146, 24, 5], [112, 46, 4]].map(([x, y, r]) => <path key={x} d={starPath(x, y, r)} fill="#fff" stroke={stroke} strokeWidth={1.5} />)
            : <path d="M108 52 Q122 26 150 24 Q136 30 132 38 Q146 30 162 30 Q140 40 124 50 Z" fill="#FFC93C" stroke={stroke} strokeWidth={2.5} strokeLinejoin="round" />}
        </g>
      )}
      {/* eyes and brows */}
      {eye(124, 60, 9, 0.85)}
      {eye(152, 56, 12, 1)}
      <g stroke={stroke} strokeWidth={6} strokeLinecap="round">
        <line x1={116} y1={44 + f.browY} x2={132} y2={44 + f.browY} transform={`rotate(${f.browL} 124 ${44 + f.browY})`} />
        <line x1={142} y1={38 + f.browY} x2={162} y2={38 + f.browY} transform={`rotate(${f.browR} 152 ${38 + f.browY})`} />
      </g>
      {f.blush && <ellipse cx={160} cy={78} rx={8} ry={5} fill="#FF7AB6" opacity={0.8} />}
      {/* bill: lower jaw opens */}
      <polygon points={`166,${70 + lower * 0.3} 196,${74 + lower} 168,${82 + lower * 0.6}`} fill="#E07B10" stroke={stroke} strokeWidth={4.5} strokeLinejoin="round" />
      {f.open > 0.25 && <polygon points={`170,${72} 190,${76 + lower * 0.7} 170,${78 + lower * 0.5}`} fill="#7A1E2E" />}
      <polygon points="164,60 204,68 166,76" fill="#FF9F1C" stroke={stroke} strokeWidth={4.5} strokeLinejoin="round" />
    </svg>
  )
}

export function starPath(cx: number, cy: number, r: number) {
  let d = ''
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2
    const rr = i % 2 ? r * 0.45 : r
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`
  }
  return d + 'Z'
}
