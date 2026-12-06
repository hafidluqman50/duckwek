// Tutorial video (plan 0025): public/real/tut-phone.mp4 and tut-stage.mp4 are the frontend's own screens (tut-phone /
// tut-stage compositions) with the race computed by the real engine (backend/app/Engine/Race.ts). Same staging as the
// gameplay video (plan 0019 §3.7): camera, finger, callouts, CHEER hits. Wallet, payments and taps are scripted.
import React from 'react'
import { AbsoluteFill, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { C, DISPLAY, MONO } from '../theme'
import { Bg, Pill, Stroke, usePortrait } from '../ui'
import type { Shot } from '../real/camera'
import { TT } from '../tutorial/scenario'
import { SHOTS, TAPS, CALLOUTS, CHEER_PRESSES, BEATS } from '../tutorial/camera'
const T = TT
const LEAD_FRAME = -1000

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const easeIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

// World layout per ratio: where the phone and the projector sit before the camera moves.
function useLayout() {
  const { width: W, height: H } = useVideoConfig()
  const portrait = usePortrait()
  const stage = portrait ? { x: 40, y: 120, w: W - 80, h: Math.round(((W - 80) * 9) / 16) } : { x: 640, y: 100, w: 1180, h: 664 }
  const phoneW = portrait ? 500 : 470
  const phoneBox = portrait ? { x: 40, y: stage.y + stage.h + 90, w: phoneW } : { x: 110, y: 46, w: phoneW }
  const s = phoneW / 430 // phone frame scale; screen is 390·s wide
  const pt = (x: number, y: number) => ({ X: phoneBox.x + 20 * s + x * s, Y: phoneBox.y + 20 * s + 10 * s + y * s })
  return { W, H, portrait, stage, phoneBox, s, pt }
}

type Cam = { x: number; y: number; s: number }
function shotCam(shot: Shot, L: ReturnType<typeof useLayout>): Cam {
  if (shot.kind === 'all') return { x: L.W / 2, y: L.H / 2, s: 1 }
  if (shot.kind === 'stage') return { x: L.stage.x + L.stage.w / 2, y: L.stage.y + L.stage.h / 2, s: Math.min(L.W / L.stage.w, L.H / L.stage.h) * 0.97 }
  const p = L.pt(shot.x, shot.y)
  return { x: p.X, y: p.Y, s: shot.s }
}
function camAt(f: number, L: ReturnType<typeof useLayout>, i = SHOTS.filter(([at]) => at <= f).length - 1): Cam {
  const target = shotCam(SHOTS[Math.max(0, i)][1], L)
  if (i <= 0) return target
  const at = SHOTS[i][0], next = SHOTS[i + 1]?.[0] ?? Infinity
  const dur = Math.min(20, next - at)
  const from = camAt(at, L, i - 1)
  const t = easeIO(clamp((f - at) / dur))
  return { x: from.x + (target.x - from.x) * t, y: from.y + (target.y - from.y) * t, s: Math.exp(Math.log(from.s) + (Math.log(target.s) - Math.log(from.s)) * t) }
}
function PhoneFrame({ width }: { width: number }) {
  const s = width / 430
  return (
    <div style={{ width, height: 904 * s, background: '#000', borderRadius: 64 * s, padding: 20 * s, boxSizing: 'border-box', boxShadow: `0 ${18 * s}px 0 rgba(0,0,0,.45)` }}>
      <div style={{ position: 'relative', width: 390 * s, height: 864 * s, borderRadius: 46 * s, overflow: 'hidden', background: C.monad }}>
        <OffthreadVideo src={staticFile('real/tut-phone.mp4')} muted style={{ position: 'absolute', left: 0, top: 10 * s, width: 390 * s, height: 844 * s }} />
      </div>
    </div>
  )
}

// A cartoon hand (index finger up); fingertip at (29, 4) in a 64×84 box.
function Hand({ size }: { size: number }) {
  return (
    <svg width={size} height={(size * 84) / 64} viewBox="0 0 64 84" style={{ overflow: 'visible', filter: 'drop-shadow(0 6px 0 rgba(0,0,0,.35))' }}>
      <g fill="#fff" stroke={C.ink} strokeWidth={4} strokeLinejoin="round">
        <rect x={6} y={44} width={14} height={24} rx={7} transform="rotate(-28 13 56)" />
        <rect x={14} y={34} width={44} height={46} rx={15} />
        <rect x={22} y={2} width={15} height={50} rx={7.5} />
        <rect x={36} y={28} width={12} height={22} rx={6} />
        <rect x={46} y={32} width={11} height={20} rx={5.5} />
      </g>
    </svg>
  )
}

function Finger({ L }: { L: ReturnType<typeof useLayout> }) {
  const f = useCurrentFrame()
  const size = 64 * L.s * 1.1
  // Current tap: the next press within 26 frames, or the last press within 12 frames.
  let cur: [number, number, number] | null = null
  for (const tap of TAPS) if (f >= tap[0] - 26 && f <= tap[0] + 12) { cur = tap; if (f <= tap[0]) break }
  if (!cur) return null
  const [at, x, y] = cur
  const prev = TAPS[TAPS.indexOf(cur) - 1]
  const chained = prev && at - prev[0] <= 8 // second CHEER press: the finger is already there
  const inT = chained ? 1 : easeOut(clamp((f - (at - 26)) / 18))
  const outT = clamp((f - at - 4) / 8)
  const p = L.pt(x, y)
  const dx = (1 - inT) * 160 * L.s + outT * 120 * L.s, dy = (1 - inT) * 240 * L.s + outT * 200 * L.s
  const press = f >= at - 3 && f <= at + 3 ? 0.84 : 1
  const ripple = f - at
  return (
    <>
      {ripple >= 0 && ripple <= 14 && (
        <div style={{ position: 'absolute', left: p.X - 44 * L.s, top: p.Y - 44 * L.s, width: 88 * L.s, height: 88 * L.s, borderRadius: '50%', border: `${5 * L.s}px solid #fff`, background: 'rgba(255,255,255,.22)', transform: `scale(${0.4 + ripple / 12})`, opacity: 1 - ripple / 14 }} />
      )}
      <div style={{ position: 'absolute', left: p.X - (29 / 64) * size + dx, top: p.Y - (4 / 64) * size + dy, opacity: Math.min(inT * 2, 1 - outT), transform: `scale(${press})`, transformOrigin: `${(29 / 64) * 100}% 5%` }}>
        <Hand size={size} />
      </div>
    </>
  )
}

function Callouts({ L }: { L: ReturnType<typeof useLayout> }) {
  const f = useCurrentFrame()
  return (
    <>
      {CALLOUTS.map(([from, to, x, y, label, side]) => {
        if (f < from || f > to + 8) return null
        const t = easeOut(clamp((f - from) / 10)) * (1 - clamp((f - to) / 8))
        const p = L.pt(x, y)
        const len = 70 * L.s
        const ox = side === 'right' ? len : 0, oy = side === 'up' ? -len : 0
        const fs = 22 * L.s
        return (
          <div key={from} style={{ position: 'absolute', left: 0, top: 0, opacity: t }}>
            <div style={{ position: 'absolute', left: p.X - 9 * L.s, top: p.Y - 9 * L.s, width: 18 * L.s, height: 18 * L.s, borderRadius: '50%', background: C.duck, border: `${4 * L.s}px solid ${C.ink}`, transform: `scale(${t})` }} />
            <svg style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }} width={1} height={1}>
              <line x1={p.X} y1={p.Y} x2={p.X + ox * t} y2={p.Y + oy * t} stroke={C.ink} strokeWidth={6 * L.s} strokeLinecap="round" />
              <line x1={p.X} y1={p.Y} x2={p.X + ox * t} y2={p.Y + oy * t} stroke={C.duck} strokeWidth={3 * L.s} strokeLinecap="round" />
            </svg>
            <div style={{ position: 'absolute', left: p.X + ox, top: p.Y + oy, transform: `translate(${side === 'right' ? '0' : '-50%'}, ${side === 'up' ? '-100%' : '-50%'}) scale(${0.6 + 0.4 * t})`, transformOrigin: side === 'right' ? 'left center' : 'center bottom',
              background: C.duck, color: C.ink, fontFamily: DISPLAY, fontSize: fs, padding: `${fs * 0.3}px ${fs * 0.6}px`, borderRadius: fs * 0.6, border: `${4 * L.s}px solid ${C.ink}`, boxShadow: `0 ${5 * L.s}px 0 ${C.ink}`, whiteSpace: 'nowrap' }}>
              {label}
            </div>
          </div>
        )
      })}
    </>
  )
}

// "+BOOST" pops from the CHEER button on each press.
function BoostPops({ L }: { L: ReturnType<typeof useLayout> }) {
  const f = useCurrentFrame()
  return (
    <>
      {CHEER_PRESSES.map((at, i) => {
        const t = f - at
        if (t < 0 || t > 22) return null
        const p = L.pt(150 + (i % 2) * 90, 760)
        return <div key={at} style={{ position: 'absolute', left: p.X, top: p.Y - t * 4 * L.s, transform: `translate(-50%,-50%) scale(${0.6 + easeOut(clamp(t / 6)) * 0.6})`, opacity: 1 - clamp((t - 12) / 10) }}>
          <Stroke size={34 * L.s} color={C.duck}>+BOOST</Stroke>
        </div>
      })}
    </>
  )
}

function Hud({ L }: { L: ReturnType<typeof useLayout> }) {
  const f = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  let idx = 0
  BEATS.forEach(([at], i) => { if (f >= at) idx = i })
  const [at, text] = BEATS[idx]
  const k = easeOut(clamp((f - at) / 10))
  const P = L.portrait
  const flash = Math.max(0, ...CHEER_PRESSES.map((c) => (f >= c && f < c + 5 ? 0.22 * (1 - (f - c) / 5) : 0)))
  // Countdown 5..1 then GO, big over everything.
  const cdN = f >= T.countdown && f < T.race ? 2 - Math.floor((f - T.countdown) / 30) : f >= T.race && f < T.race + 24 ? 0 : -1
  const cdT = f >= T.race ? f - T.race : (f - T.countdown) % 30
  const lead = f - LEAD_FRAME
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', inset: 0, background: '#fff', opacity: flash }} />
      {cdN >= 0 && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 1 - clamp((cdT - 16) / 10) }}>
          <div style={{ transform: `scale(${0.5 + easeOut(clamp(cdT / 7)) * 0.7})` }}>
            <Stroke size={cdN ? (P ? 360 : 380) : (P ? 300 : 320)} color={cdN ? '#fff' : C.duck} shadow={`0 16px 0 ${C.ink}`}>{cdN || 'GO!'}</Stroke>
          </div>
        </div>
      )}
      {lead >= 0 && lead < 56 && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: P ? 760 : 430, height: P ? 170 : 190, background: C.duck, borderTop: `8px solid ${C.ink}`, borderBottom: `8px solid ${C.ink}`, transform: `translateX(${(1 - easeOut(clamp(lead / 10))) * -110 + easeIO(clamp((lead - 44) / 12)) * 110}%) skewY(-3deg)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Stroke size={P ? 84 : 110} color="#fff">GudegMax takes P1</Stroke>
        </div>
      )}
      <div style={{ position: 'absolute', left: P ? 36 : undefined, right: P ? undefined : 40, top: P ? 40 : 32, zIndex: 50, padding: '8px 18px', background: 'rgba(18,11,46,.82)', color: C.lilac, border: '3px solid #000', borderRadius: 999, fontSize: P ? 26 : 24, fontWeight: 900, letterSpacing: 2 }}>REAL ENGINE · SCRIPTED TAPS &amp; WALLET</div>
      <div style={{ position: 'absolute', left: P ? 40 : undefined, right: P ? 40 : 60, bottom: P ? 150 : 120, width: P ? undefined : 760, padding: '22px 30px 26px', borderRadius: 30, background: 'rgba(18,11,46,.88)', border: `5px solid ${C.ink}`, opacity: k, transform: `translateY(${(1 - k) * 30}px) scale(${0.94 + 0.06 * k})` }}>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: P ? 28 : 24, color: C.lilac, letterSpacing: 3 }}>STEP {idx + 1} / {BEATS.length}</div>
        <Stroke size={P ? 66 : 58} color="#fff" style={{ lineHeight: 1.05 }}>{text}</Stroke>
      </div>
      <div style={{ position: 'absolute', ...(P ? { left: 40, bottom: 60 } : { right: 60, bottom: 36 }) }}>
        <Pill bg={C.duck} size={P ? 30 : 26} style={{ fontFamily: MONO }}>duckwek-stage.vercel.app</Pill>
      </div>
      {f >= T.race && f < T.photo && <div style={{ position: 'absolute', left: P ? 40 : 60, top: P ? 110 : 32, padding: '10px 22px', borderRadius: 999, background: C.duck, color: C.ink, border: `5px solid ${C.ink}`, fontFamily: MONO, fontWeight: 700, fontSize: P ? 30 : 28 }}>⏩ 2.4× SPEED</div>}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 12, background: 'rgba(255,255,255,.12)' }}>
        <div style={{ height: '100%', width: `${(f / (durationInFrames - 1)) * 100}%`, background: C.duck }} />
        {BEATS.map(([b]) => <div key={b} style={{ position: 'absolute', left: `${(b / durationInFrames) * 100}%`, top: 0, width: 4, height: 12, background: C.ink }} />)}
      </div>
    </AbsoluteFill>
  )
}

// Small phone shown while the camera is on the full projector.
function Pip({ L, show }: { L: ReturnType<typeof useLayout>; show: number }) {
  if (show <= 0.01) return null
  const w = L.portrait ? 270 : 250
  const pos: React.CSSProperties = L.portrait ? { left: (L.W - w) / 2, top: 70 } : { left: 40, bottom: 40 }
  return (
    <div style={{ position: 'absolute', ...pos, opacity: show, transform: `translateY(${(1 - show) * 40}px) scale(${0.9 + 0.1 * show})`, transformOrigin: 'bottom left' }}>
      <PhoneFrame width={w} />
    </div>
  )
}

export function Tutorial() {
  const f = useCurrentFrame()
  const L = useLayout()
  const cam = camAt(f, L)
  // Shake on CHEER presses.
  const sh = CHEER_PRESSES.reduce((a, c) => (f >= c && f < c + 8 ? a + (8 - (f - c)) : a), 0)
  const shakeX = Math.sin(f * 2.7) * sh * 1.2, shakeY = Math.cos(f * 3.1) * sh * 1.0
  const tx = L.W / 2 - cam.x * cam.s + shakeX, ty = L.H / 2 - cam.y * cam.s + shakeY
  // PIP visibility follows how "stage" the current shot is.
  const i = SHOTS.filter(([at]) => at <= f).length - 1
  const onStage = SHOTS[i][1].kind === 'stage'
  const wasStage = i > 0 && SHOTS[i - 1][1].kind === 'stage'
  const pip = onStage ? (wasStage ? 1 : clamp((f - SHOTS[i][0] - 8) / 12)) : wasStage ? 1 - clamp((f - SHOTS[i][0]) / 8) : 0
  return (
    <Bg>
      <AbsoluteFill style={{ transform: `translate(${tx}px, ${ty}px) scale(${cam.s})`, transformOrigin: '0 0' }}>
        <div style={{ position: 'absolute', left: L.stage.x, top: L.stage.y, width: L.stage.w, height: L.stage.h, border: '7px solid #000', borderRadius: 30, overflow: 'hidden', boxShadow: '0 14px 0 #000' }}>
          <OffthreadVideo src={staticFile('real/tut-stage.mp4')} muted style={{ width: L.stage.w, height: L.stage.h }} />
        </div>
        <div style={{ position: 'absolute', left: L.stage.x, top: L.stage.y + L.stage.h + 22 }}>
          <Pill bg={C.ink} fg={C.lilac} size={L.portrait ? 24 : 22}>PROJECTOR</Pill>
        </div>
        <div style={{ position: 'absolute', left: L.phoneBox.x, top: L.phoneBox.y }}>
          <PhoneFrame width={L.phoneBox.w} />
        </div>
        <Callouts L={L} />
        <BoostPops L={L} />
        <Finger L={L} />
      </AbsoluteFill>
      <Pip L={L} show={pip} />
      <Hud L={L} />
    </Bg>
  )
}
