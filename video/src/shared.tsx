import React from 'react'
import { C, DUCK_COLORS, DISPLAY } from './theme'
import { at, type Track } from './tracks'
import type { RaceScript } from './race'

// Inline duck glyph for SVG fields (centered at 0,0, facing +x, ~60 units long).
export function DuckGlyph({ color, glow = false }: { color: string; glow?: boolean }) {
  return (
    <g transform="translate(-30,-28) scale(0.5)">
      {glow && <ellipse cx="60" cy="55" rx="72" ry="52" fill="#FFC93C" opacity="0.45" />}
      <polygon points="10,60 30,40 70,38 100,50 95,75 60,88 25,84" fill={color} stroke="#000" strokeWidth="8" strokeLinejoin="round" />
      <polygon points="70,40 72,18 88,8 102,16 104,36 92,46" fill={color} stroke="#000" strokeWidth="8" strokeLinejoin="round" />
      <polygon points="102,20 119,27 102,34" fill="#FF9F1C" stroke="#000" strokeWidth="7" />
      <circle cx="91" cy="23" r="4.5" fill="#000" />
    </g>
  )
}

export function TrackView({ track, race, f, player, boost = 0, width, height, duckScale = 1, bg = C.monad }: { track: Track; race?: RaceScript; f: number; player?: number; boost?: number; width: number; height: number; duckScale?: number; bg?: string }) {
  const [vx, vy, vw, vh] = track.viewBox
  const road = vw / 16
  const ducks: React.ReactNode[] = []
  if (race) {
    const frame = Math.max(0, Math.min(race.frames - 1, Math.floor(f)))
    const row = race.progress[frame]
    const order = row.map((p, i) => i).sort((a, b) => (a === player ? 1 : b === player ? -1 : row[a] - row[b]))
    for (const i of order) {
      const p = row[i]
      const frac = track.closed ? p - Math.floor(p) : Math.min(p, 1)
      const done = p >= track.laps
      const pos = at(track, done ? (track.closed ? 0.999 : 1) : frac)
      const lane = ((i * 37) % 7 - 3) * road * 0.09
      const rad = (pos.angle * Math.PI) / 180
      const x = pos.x - Math.sin(rad) * lane
      const y = pos.y + Math.cos(rad) * lane
      const flip = Math.cos(rad) < 0
      const s = (vw / 900) * duckScale * (i === player ? 1.35 : 1)
      ducks.push(
        <g key={i} transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
          <DuckGlyph color={i === player ? C.duck : DUCK_COLORS[(i % (DUCK_COLORS.length - 1)) + 1]} glow={i === player && boost > 0} />
        </g>,
      )
    }
  }
  const start = at(track, 0)
  return (
    <div style={{ width, height, background: bg, position: 'relative', overflow: 'hidden' }}>
      <svg viewBox={`${vx - road} ${vy - road} ${vw + road * 2} ${vh + road * 2}`} width={width} height={height} preserveAspectRatio="xMidYMid meet">
        <path d={track.d} fill="none" stroke="#000" strokeWidth={road * 1.25} strokeLinejoin="round" strokeLinecap="round" />
        <path d={track.d} fill="none" stroke={C.ink} strokeWidth={road} strokeLinejoin="round" strokeLinecap="round" />
        <path d={track.d} fill="none" stroke={C.lilac} strokeWidth={road * 0.06} strokeDasharray={`${road * 0.5} ${road * 0.5}`} strokeDashoffset={-f * road * 0.08} />
        <g transform={`translate(${start.x},${start.y}) rotate(${start.angle})`}>
          {Array.from({ length: 8 }).map((_, k) => (
            <rect key={k} x={(k % 2) * road * 0.12 - road * 0.12} y={-road / 2 + Math.floor(k / 2) * (road / 4)} width={road * 0.12} height={road / 4} fill={(k + Math.floor(k / 2)) % 2 ? '#000' : '#fff'} />
          ))}
        </g>
        {ducks}
      </svg>
    </div>
  )
}

/** MotoGP-style grid: rows of 3, staggered, pole at the right. camera 0 = pole visible, 1 = last row visible. */
export function MotoGrid({ count, width, height, camera, highlight, labels }: { count: number; width: number; height: number; camera: number; highlight?: number; labels?: Record<number, string> }) {
  const slotW = height * 0.2
  const slotH = height * 0.2
  const rowGap = slotW * 1.35
  const rows = Math.ceil(count / 3)
  const total = rows * rowGap
  const shift = Math.max(0, total - width * 0.8) * camera
  const items: React.ReactNode[] = []
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / 3)
    const col = i % 3
    const x = width * 0.82 - row * rowGap - col * slotW * 0.35 + shift
    if (x < -slotW || x > width + slotW) continue
    const y = height * 0.13 + col * (height * 0.27)
    const hi = i === highlight
    items.push(
      <div key={i} style={{ position: 'absolute', left: x - slotW, top: y, width: slotW, height: slotH }}>
        <div style={{ position: 'absolute', inset: 0, border: `${Math.max(3, height / 140)}px solid ${hi ? C.duck : '#fff'}`, borderRight: 'none', borderRadius: '6px 0 0 6px' }} />
        <div style={{ position: 'absolute', left: slotW * 0.06, bottom: 0, fontFamily: DISPLAY, fontSize: slotH * 0.32, color: C.lilac, opacity: 0.8 }}>{i + 1}</div>
        <svg viewBox="0 0 120 100" width={slotW * 0.62} style={{ position: 'absolute', left: slotW * 0.3, top: slotH * 0.2, overflow: 'visible' }}>
          <g transform="translate(60,50) scale(2)"><DuckGlyph color={hi ? C.duck : DUCK_COLORS[(i % (DUCK_COLORS.length - 1)) + 1]} glow={hi} /></g>
        </svg>
        {labels?.[i] && (
          <div style={{ position: 'absolute', left: slotW * 0.15, top: -slotH * 0.18, padding: '2px 12px', background: hi ? C.duck : '#fff', color: C.ink, border: '4px solid #000', borderRadius: 999, fontWeight: 900, fontSize: slotH * 0.14, whiteSpace: 'nowrap' }}>{labels[i]}</div>
        )}
      </div>,
    )
  }
  return (
    <div style={{ position: 'relative', width, height, overflow: 'hidden', background: C.deep, border: `${Math.max(4, height / 100)}px solid #000`, borderRadius: height * 0.06 }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: height * 0.04, background: `repeating-linear-gradient(90deg, ${C.coral} 0 ${height * 0.09}px, #fff ${height * 0.09}px ${height * 0.18}px)`, borderBottom: '4px solid #000' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: height * 0.04, background: `repeating-linear-gradient(90deg, #fff 0 ${height * 0.09}px, ${C.coral} ${height * 0.09}px ${height * 0.18}px)`, borderTop: '4px solid #000' }} />
      <div style={{ position: 'absolute', left: width * 0.86 + shift, top: height * 0.04, bottom: height * 0.04, width: height * 0.06, background: `repeating-conic-gradient(#fff 0 25%, #000 0 50%) 0 0 / ${height * 0.06}px ${height * 0.06}px` }} />
      {items}
    </div>
  )
}

/** Phone device frame; children are laid out in a 390×844 coordinate space. */
export function Phone({ width, children, bg = C.monad }: { width: number; children: React.ReactNode; bg?: string }) {
  const s = width / 430
  return (
    <div style={{ width, height: 904 * s, background: '#000', borderRadius: 64 * s, padding: 20 * s, boxSizing: 'border-box', boxShadow: `0 ${18 * s}px 0 rgba(0,0,0,.45)` }}>
      <div style={{ position: 'relative', width: 390 * s, height: 864 * s, borderRadius: 46 * s, overflow: 'hidden', background: bg }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: 390, height: 864, transform: `scale(${s})`, transformOrigin: '0 0' }}>{children}</div>
      </div>
    </div>
  )
}
