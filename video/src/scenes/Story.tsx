// Story video (plan 0021): "The duck who wanted to race". 30 s = 900 frames at 30 fps.
// room 0–120 · TV duel 120–270 · "one day" 270–360 · training 360–540 · into DuckWek 540–750 · win 750–840 · soon 840–900.
// Characters are original (no real riders). App shots are the real frontend captures (scripted data) → animation label.
import React from 'react'
import { AbsoluteFill, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { C, MONO } from '../theme'
import { Bg, Pill, pop, Stroke, usePortrait } from '../ui'
import { StoryDuck, starPath, type Mood } from '../story/Character'

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
const easeIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const HERO = '#FFC93C'
const BLUE = { body: '#5B8CFF', helmet: '#2747C9' }
const RED = { body: '#F25F5C', helmet: '#B3172B' }

function Title({ at, children, size, color = '#fff', y, left }: { at: number; children: React.ReactNode; size: number; color?: string; y: number; left?: number }) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  if (frame < at) return null
  const s = pop(frame, fps, at, 12)
  return (
    <div style={{ position: 'absolute', left: left ?? 0, right: left === undefined ? 0 : undefined, top: y, display: 'flex', justifyContent: 'center', zIndex: 70 }}>
      <div style={{ transform: `scale(${interpolate(s, [0, 1], [1.8, 1])}) rotate(-2deg)`, opacity: clamp((frame - at) / 4) }}>
        <Stroke size={size} color={color} shadow={`0 ${size / 12}px 0 ${C.ink}`} style={{ whiteSpace: 'nowrap', textAlign: 'center' }}>{children}</Stroke>
      </div>
    </div>
  )
}

function Flash({ at, len = 8 }: { at: number; len?: number }) {
  const frame = useCurrentFrame()
  const t = frame - at
  if (t < 0 || t > len) return null
  return <AbsoluteFill style={{ background: '#fff', opacity: 0.9 * (1 - t / len), zIndex: 90 }} />
}

function Label() {
  const portrait = usePortrait()
  return <div style={{ position: 'absolute', right: portrait ? 36 : 40, top: portrait ? 40 : 32, zIndex: 80, padding: '6px 16px', background: 'rgba(18,11,46,.75)', color: C.lilac, border: '3px solid #000', borderRadius: 999, fontSize: portrait ? 22 : 20, fontWeight: 900, letterSpacing: 2 }}>GAMEPLAY ANIMATION</div>
}

// ── The TV broadcast: two fictional legends battle on the last lap.
// Local timeline (0–150): Blue leads → Red alongside (40) → Red passes (70–95) → Blue fights back and retakes (110–135).
function Broadcast({ w, h, f, muffle = false }: { w: number; h: number; f: number; muffle?: boolean }) {
  const lead = interpolate(f, [0, 40, 70, 95, 110, 135, 150], [0.12, 0.06, 0, -0.1, -0.06, 0.1, 0.12], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) // blue minus red
  const leanB = Math.sin(f * 0.09) * 8 + (f > 108 && f < 135 ? -10 : 0)
  const leanR = Math.sin(f * 0.09 + 0.6) * 8 + (f > 68 && f < 95 ? -10 : 0)
  // camera: wide / close on red / close on blue
  const shot = f < 30 ? 'wide' : f < 60 ? 'blue' : f < 95 ? 'red' : f < 120 ? 'wide' : 'blue'
  const zoom = shot === 'wide' ? 1 : 1.7
  const focusX = shot === 'blue' ? 0.5 + lead * 0.5 : shot === 'red' ? 0.5 - lead * 0.5 : 0.5
  const dw = w * 0.15
  const scroll = (f * 38) % 160
  const blueMood: Mood = f > 70 && f < 110 ? 'determined' : f >= 135 ? 'happy' : 'cheeky'
  const redMood: Mood = f > 60 && f < 105 ? 'cheeky' : f >= 120 ? 'ouch' : 'determined'
  return (
    <div style={{ position: 'relative', width: w, height: h, overflow: 'hidden', background: '#2B2156' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${zoom})`, transformOrigin: `${focusX * 100}% 62%` }}>
        {/* stands + crowd */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: h * 0.36, background: '#1E1446' }}>
          {Array.from({ length: 60 }, (_, i) => (
            <div key={i} style={{ position: 'absolute', left: ((i * 37 + scroll * 0.4) % (w + 40)) - 20, top: h * (0.08 + (i % 4) * 0.065) - Math.abs(Math.sin(f * 0.4 + i)) * h * 0.02, width: h * 0.045, height: h * 0.045, borderRadius: '50%', background: ['#C9B8FF', '#FF7AB6', '#4ED1C5', '#FFC93C', '#5B8CFF', '#F25F5C'][i % 6] }} />
          ))}
        </div>
        {/* curbs */}
        <div style={{ position: 'absolute', left: -160, right: -160, top: h * 0.36, height: h * 0.05, background: 'repeating-linear-gradient(90deg, #F25F5C 0 40px, #fff 40px 80px)', transform: `translateX(${-scroll}px)` }} />
        <div style={{ position: 'absolute', left: -160, right: -160, bottom: 0, height: h * 0.05, background: 'repeating-linear-gradient(90deg, #F25F5C 0 40px, #fff 40px 80px)', transform: `translateX(${-scroll}px)` }} />
        {/* track + speed lines */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: h * 0.41, bottom: h * 0.05, background: '#4A3F7A' }}>
          {[0.3, 0.7].map((y) => <div key={y} style={{ position: 'absolute', left: -160, right: -160, top: `${y * 100}%`, borderTop: '6px dashed rgba(255,255,255,.35)', transform: `translateX(${-scroll * 1.5}px)` }} />)}
        </div>
        {/* racers */}
        <div style={{ position: 'absolute', left: w * (0.4 + lead) - dw / 2, top: h * 0.38, transform: `rotate(${leanB}deg)` }}>
          <StoryDuck width={dw} color={BLUE.body} mood={blueMood} run={f * 0.9} helmet={{ color: BLUE.helmet, deco: 'stars', number: '7' }} look={[1, 0]} />
        </div>
        <div style={{ position: 'absolute', left: w * (0.4 - lead) - dw / 2, top: h * 0.64, transform: `rotate(${leanR}deg)` }}>
          <StoryDuck width={dw} color={RED.body} mood={redMood} run={f * 0.9 + 1.4} helmet={{ color: RED.helmet, deco: 'flame', number: '21' }} look={[1, -0.3]} />
        </div>
      </div>
      {/* broadcast graphics */}
      <div style={{ position: 'absolute', left: w * 0.03, top: h * 0.04, padding: `${h * 0.012}px ${h * 0.03}px`, background: '#F25F5C', border: '4px solid #000', borderRadius: 10, fontFamily: MONO, fontWeight: 800, fontSize: h * 0.045, color: '#fff' }}>LAST LAP</div>
      <div style={{ position: 'absolute', left: w * 0.03, bottom: h * 0.08, display: 'flex', gap: h * 0.02, fontWeight: 900, fontSize: h * 0.04 }}>
        <span style={{ background: BLUE.helmet, color: '#fff', padding: `${h * 0.01}px ${h * 0.025}px`, border: '3px solid #000', borderRadius: 8 }}>{lead >= 0 ? '1' : '2'} · BLUE FLASH</span>
        <span style={{ background: RED.helmet, color: '#fff', padding: `${h * 0.01}px ${h * 0.025}px`, border: '3px solid #000', borderRadius: 8 }}>{lead < 0 ? '1' : '2'} · RED COMET</span>
      </div>
      {muffle && <AbsoluteFill style={{ background: 'repeating-linear-gradient(0deg, rgba(0,0,0,.18) 0 3px, transparent 3px 6px)' }} />}
    </div>
  )
}

// ── Living room at night: TV on the right (top in portrait), hero on the sofa.
function Room({ f, heroMood, stand = 0, flap = 0, tvZoom = 1, tvContent }: { f: number; heroMood: Mood; stand?: number; flap?: number; tvZoom?: number; tvContent: React.ReactNode }) {
  const { width: W, height: H } = useVideoConfig()
  const P = usePortrait()
  const tv = P ? { x: 90, y: 250, w: 900, h: 540 } : { x: 900, y: 150, w: 880, h: 520 }
  const hero = P ? { x: 170, y: 1140, w: 560 } : { x: 170, y: 520, w: 520 }
  const glow = 0.25 + Math.abs(Math.sin(f * 0.37)) * 0.15
  const tvCx = tv.x + tv.w / 2, tvCy = tv.y + tv.h / 2
  const hop = stand ? Math.abs(Math.sin(f * 0.35)) * 40 * stand : 0
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, #0D0822, #1E1446)', transform: `scale(${tvZoom})`, transformOrigin: `${(tvCx / W) * 100}% ${(tvCy / H) * 100}%` }}>
      {/* window + moon */}
      <div style={{ position: 'absolute', left: P ? 640 : 120, top: P ? 60 : 70, width: 260, height: 170, border: '8px solid #000', borderRadius: 12, background: '#2A1D5E', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', right: 40, top: 30, width: 60, height: 60, borderRadius: '50%', background: '#FFF4C2', boxShadow: '0 0 40px #FFF4C2' }} />
        {[[30, 40], [90, 110], [150, 50]].map(([x, y]) => <div key={x} style={{ position: 'absolute', left: x, top: y, width: 6, height: 6, background: '#fff', borderRadius: 3, opacity: 0.5 + Math.sin(f * 0.2 + x) * 0.4 }} />)}
      </div>
      {/* TV glow on the room */}
      <div style={{ position: 'absolute', left: tvCx - 900, top: tvCy - 700, width: 1800, height: 1400, background: `radial-gradient(circle, rgba(91,140,255,${glow}) 0%, rgba(91,140,255,0) 60%)` }} />
      {/* TV */}
      <div style={{ position: 'absolute', left: tv.x - 24, top: tv.y - 24, width: tv.w + 48, height: tv.h + 48, background: '#111', border: '8px solid #000', borderRadius: 26 }}>
        <div style={{ position: 'absolute', left: 16, top: 16, width: tv.w, height: tv.h, overflow: 'hidden', borderRadius: 10 }}>{tvContent}</div>
      </div>
      <div style={{ position: 'absolute', left: tvCx - 80, top: tv.y + tv.h + 24, width: 160, height: 40, background: '#111', border: '6px solid #000', borderTop: 'none' }} />
      {/* sofa */}
      <div style={{ position: 'absolute', left: P ? 40 : 60, top: P ? 1430 : 760, width: P ? 1000 : 820, height: P ? 300 : 260, background: '#6B4FD8', border: '8px solid #000', borderRadius: 50 }} />
      <div style={{ position: 'absolute', left: P ? 40 : 60, top: P ? 1290 : 620, width: P ? 1000 : 820, height: 190, background: '#5A3FC4', border: '8px solid #000', borderRadius: 50, zIndex: 0 }} />
      <div style={{ position: 'absolute', left: hero.x, top: hero.y - hop - stand * 60, zIndex: 2 }}>
        <StoryDuck width={hero.w} color={HERO} mood={heroMood} look={P ? [0.8, -1] : [1, -0.6]} flap={flap} sparkle={heroMood === 'wow' ? 1 : 0} blink={!stand && f % 70 > 66} />
      </div>
      <div style={{ position: 'absolute', left: P ? 40 : 60, top: P ? 1500 : 820, width: P ? 1000 : 820, height: P ? 230 : 200, background: '#6B4FD8', border: '8px solid #000', borderRadius: 40, zIndex: 3 }} />
    </AbsoluteFill>
  )
}

function RoomBeat() {
  const f = useCurrentFrame()
  const P = usePortrait()
  const tv = P ? { w: 900, h: 540 } : { w: 880, h: 520 }
  return <Room f={f} heroMood={f < 60 ? 'neutral' : 'worried'} tvZoom={1 + easeIO(clamp(f / 120)) * 0.12} tvContent={<Broadcast w={tv.w} h={tv.h} f={f * 0.4} muffle />} />
}

function DuelBeat() {
  const f = useCurrentFrame()
  const { width: W, height: H } = useVideoConfig()
  const P = usePortrait()
  const shake = (f > 68 && f < 80) || (f > 110 && f < 122) ? Math.sin(f * 3) * 6 : 0
  const bw = W
  const bh = P ? 900 : H
  return (
    <Bg color="#000">
      <div style={{ position: 'absolute', left: (W - bw) / 2 + shake, top: (H - bh) / 2 }}>
        <Broadcast w={bw} h={bh} f={f} />
      </div>
      <AbsoluteFill style={{ boxShadow: 'inset 0 0 200px rgba(0,0,0,.8)', background: 'repeating-linear-gradient(0deg, rgba(0,0,0,.12) 0 3px, transparent 3px 6px)' }} />
      <Title at={6} size={P ? 120 : 110} y={P ? 200 : 60}>His heroes.</Title>
      {P && f > 40 && <div style={{ position: 'absolute', left: 0, right: 0, bottom: 260, textAlign: 'center' }}><Pill bg={C.ink} fg={C.lilac} size={38}>LAST-LAP BATTLE</Pill></div>}
    </Bg>
  )
}

function OneDayBeat() {
  const f = useCurrentFrame()
  const P = usePortrait()
  const tv = P ? { w: 900, h: 540 } : { w: 880, h: 520 }
  const stand = easeOut(clamp((f - 8) / 10))
  return (
    <AbsoluteFill>
      <Room f={f} heroMood={f < 8 ? 'worried' : 'wow'} stand={stand} flap={stand ? Math.sin(f * 1.2) * 30 : 0} tvContent={<Broadcast w={tv.w} h={tv.h} f={140 + f * 0.1} muffle />} />
      {f > 10 && [0, 1, 2, 3, 4].map((k) => {
        const t = (f - 10 + k * 6) % 30
        return <svg key={k} width={60} height={60} style={{ position: 'absolute', left: (P ? 420 : 560) + Math.cos(k * 1.3) * 200, top: (P ? 1050 : 400) - t * 6 + Math.sin(k) * 80, opacity: 1 - t / 30, zIndex: 20 }}><path d={starPath(30, 30, 24)} fill="#FFC93C" stroke="#000" strokeWidth={3} /></svg>
      })}
      <Title at={24} size={P ? 140 : 130} y={P ? 860 : 820}>One day…</Title>
    </AbsoluteFill>
  )
}

// ── Training montage: three panels, "Day 1 / Day 9 / Day 30".
function TrainPanel({ day, kind }: { day: string; kind: 'fall' | 'retry' | 'fast' }) {
  const f = useCurrentFrame()
  const { width: W, height: H } = useVideoConfig()
  const P = usePortrait()
  const groundY = H * (P ? 0.66 : 0.72)
  const dw = P ? 520 : 440
  let x = 0, rot = 0, y = 0, mood: Mood = 'determined', run: number | undefined = f * 0.8, stars = false
  if (kind === 'fall') {
    x = interpolate(f, [0, 30], [-0.1, 0.42], { extrapolateRight: 'clamp' }) * W
    if (f > 30) { rot = easeOut(clamp((f - 30) / 8)) * 80; y = easeOut(clamp((f - 30) / 8)) * dw * 0.25; mood = 'ouch'; run = undefined; stars = true }
  } else if (kind === 'retry') {
    const up = easeOut(clamp(f / 14))
    rot = (1 - up) * 80; mood = f < 14 ? 'worried' : 'determined'; run = f < 18 ? undefined : f * 1.1
    x = (0.3 + (f > 18 ? (f - 18) * 0.012 : 0)) * W
  } else {
    x = interpolate(f, [0, 60], [-0.15, 1.05]) * W; run = f * 1.8; mood = f > 30 ? 'happy' : 'determined'; rot = -6
  }
  const speed = kind === 'fast' ? 2.6 : kind === 'retry' && f > 18 ? 1.4 : 0.7
  return (
    <Bg color={kind === 'fast' ? '#6B4FD8' : '#836EF9'} dots>
      <div style={{ position: 'absolute', left: 0, right: 0, top: groundY, bottom: 0, background: '#4ED1C5', borderTop: '8px solid #000' }}>
        <div style={{ position: 'absolute', left: -200, right: -200, top: 50, borderTop: '8px dashed #fff', transform: `translateX(${-(f * 20 * speed) % 120}px)` }} />
      </div>
      {kind === 'fast' && Array.from({ length: 9 }, (_, i) => <div key={i} style={{ position: 'absolute', left: ((i * 271 - f * 60) % (W + 400)) + W * 0.2, top: groundY - 80 - (i % 4) * 90, width: 240, height: 10, borderRadius: 5, background: 'rgba(255,255,255,.6)' }} />)}
      <div style={{ position: 'absolute', left: x - dw / 2, top: groundY - dw * 0.86 + y, transform: `rotate(${rot}deg)`, transformOrigin: '50% 90%' }}>
        <StoryDuck width={dw} color={HERO} mood={mood} run={run} flap={kind === 'fast' ? Math.sin(f * 1.5) * 25 : 0} look={[1, 0]} />
      </div>
      {stars && [0, 1, 2].map((k) => {
        const a = f * 0.3 + (k * Math.PI * 2) / 3
        return <svg key={k} width={50} height={50} style={{ position: 'absolute', left: x + dw * 0.2 + Math.cos(a) * 90, top: groundY - dw * 0.5 + Math.sin(a) * 30 }}><path d={starPath(25, 25, 20)} fill="#FFC93C" stroke="#000" strokeWidth={3} /></svg>
      })}
      <div style={{ position: 'absolute', left: P ? 50 : 80, top: P ? 160 : 60 }}><Pill bg={C.ink} fg={C.duck} size={P ? 52 : 46} style={{ fontFamily: MONO }}>{day}</Pill></div>
    </Bg>
  )
}

function TrainBeat() {
  const P = usePortrait()
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={60}><TrainPanel day="DAY 1" kind="fall" /></Sequence>
      <Sequence from={60} durationInFrames={60}><TrainPanel day="DAY 9" kind="retry" /></Sequence>
      <Sequence from={120} durationInFrames={60}><TrainPanel day="DAY 30" kind="fast" /></Sequence>
      <Title at={4} size={P ? 140 : 130} y={P ? 300 : 160}>Practice.</Title>
      <Flash at={60} len={4} />
      <Flash at={120} len={4} />
    </AbsoluteFill>
  )
}

// ── Into DuckWek: dive into the TV, real app footage, hero reacting in the corner.
function Inset({ mood }: { mood: Mood }) {
  const f = useCurrentFrame()
  const P = usePortrait()
  const s = P ? 300 : 260
  return (
    <div style={{ position: 'absolute', left: P ? 40 : 40, bottom: P ? 140 : 40, width: s, height: s, borderRadius: '50%', background: C.duck, border: '8px solid #000', overflow: 'hidden', zIndex: 60, boxShadow: '0 10px 0 #000' }}>
      <div style={{ position: 'absolute', left: -s * 0.55, top: s * 0.12 + Math.sin(f * 0.5) * 4 }}><StoryDuck width={s * 1.5} color={HERO} mood={mood} look={[1, -0.2]} /></div>
    </div>
  )
}

function Stage({ trim, rate = 1 }: { trim: number; rate?: number }) {
  const { width: W, height: H } = useVideoConfig()
  const P = usePortrait()
  const sw = P ? W * 1.25 : W
  const sh = (sw * 9) / 16
  return (
    <AbsoluteFill style={{ background: C.night, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: sw, height: sh, flex: 'none' }}><OffthreadVideo src={staticFile('real/stage.mp4')} trimBefore={trim} playbackRate={rate} muted style={{ width: '100%', height: '100%' }} /></div>
    </AbsoluteFill>
  )
}

function PhoneCheer() {
  const f = useCurrentFrame()
  const P = usePortrait()
  const pw = P ? 640 : 480, s = pw / 430
  const cx = 20 * s + 195 * s, cy = 30 * s + 796 * s
  return (
    <Bg color={C.night}>
      <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ position: 'relative', width: pw, height: 904 * s, background: '#000', borderRadius: 64 * s, padding: 20 * s, boxSizing: 'border-box', transform: `rotate(${Math.sin(f * 0.2) * 2}deg)` }}>
          <div style={{ position: 'relative', width: 390 * s, height: 864 * s, borderRadius: 46 * s, overflow: 'hidden' }}>
            <OffthreadVideo src={staticFile('real/phone.mp4')} trimBefore={790} muted style={{ position: 'absolute', left: 0, top: 10 * s, width: 390 * s, height: 844 * s }} />
          </div>
          {[10, 14].map((c) => f >= c && f < c + 14 && <div key={c} style={{ position: 'absolute', left: cx - 50 * s, top: cy - 50 * s, width: 100 * s, height: 100 * s, borderRadius: '50%', border: '6px solid #fff', transform: `scale(${0.4 + (f - c) / 10})`, opacity: 1 - (f - c) / 14 }} />)}
          {[10, 14].map((c, i) => f >= c && f < c + 18 && <div key={'b' + c} style={{ position: 'absolute', left: cx + (i ? 60 : -150) * s, top: cy - 80 * s - (f - c) * 5 }}><Stroke size={44 * s} color={C.duck}>+BOOST</Stroke></div>)}
        </div>
      </AbsoluteFill>
    </Bg>
  )
}

function IntoBeat() {
  const f = useCurrentFrame()
  const P = usePortrait()
  const tv = P ? { w: 900, h: 540 } : { w: 880, h: 520 }
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={26}>
        <Room f={f} heroMood="determined" tvZoom={1 + Math.pow(clamp(f / 26), 3) * 6} tvContent={<OffthreadVideo src={staticFile('real/stage.mp4')} trimBefore={545} muted style={{ width: tv.w, height: tv.h }} />} />
      </Sequence>
      <Sequence from={26} durationInFrames={50}><Stage trim={571} /><Label /><Inset mood="determined" /></Sequence>
      <Sequence from={76} durationInFrames={60}><Stage trim={770} rate={1.5} /><Label /><Inset mood="determined" /></Sequence>
      <Sequence from={136} durationInFrames={40}><PhoneCheer /><Label /><Inset mood="wow" /></Sequence>
      <Sequence from={176} durationInFrames={34}><Stage trim={1090} rate={1.2} /><Label /><Inset mood="cheeky" /></Sequence>
      <Flash at={26} len={8} />
      <Title at={30} size={P ? 120 : 110} y={P ? 220 : 905}>Now it's his race.</Title>
    </AbsoluteFill>
  )
}

function WinBeat() {
  const f = useCurrentFrame()
  const P = usePortrait()
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={40}><Stage trim={1172} /><Label /><Inset mood="worried" /></Sequence>
      <Sequence from={40} durationInFrames={50}><Stage trim={1300} /><Label /><Inset mood="happy" /></Sequence>
      <Flash at={40} len={8} />
      <Title at={42} size={P ? 140 : 110} y={P ? 260 : 540} left={P ? undefined : 40} color={C.duck}>He did it.</Title>
    </AbsoluteFill>
  )
}

function SoonBeat() {
  const f = useCurrentFrame()
  const { fps, width: W, height: H } = useVideoConfig()
  const P = usePortrait()
  return (
    <Bg color={C.monad} dots>
      <AbsoluteFill style={{ background: `repeating-conic-gradient(from ${f * 0.6}deg at 50% 50%, rgba(255,255,255,.10) 0 10deg, transparent 10deg 20deg)` }} />
      <div style={{ position: 'absolute', left: P ? W / 2 - 300 : 160, top: P ? 1050 : 300, transform: `scale(${pop(f, fps, 0, 10)}) translateY(${-Math.abs(Math.sin(f * 0.3)) * 30}px)` }}>
        <StoryDuck width={P ? 600 : 560} color={HERO} mood="happy" flap={Math.sin(f * 1.1) * 30} />
        <svg width={120} height={140} style={{ position: 'absolute', left: P ? 230 : 210, top: P ? 300 : 280 }}><line x1={60} y1={0} x2={60} y2={50} stroke="#F25F5C" strokeWidth={14} /><circle cx={60} cy={90} r={40} fill="#FFC93C" stroke="#000" strokeWidth={6} /><path d={starPath(60, 90, 22)} fill="#fff" stroke="#000" strokeWidth={3} /></svg>
      </div>
      <div style={{ position: 'absolute', ...(P ? { left: 0, right: 0, top: 280 } : { right: 120, top: 0, bottom: 0, width: 960 }), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 24 }}>
        <div style={{ transform: `scale(${pop(f, fps, 4, 10)}) rotate(-4deg)` }}><Stroke size={P ? 170 : 200} color={C.duck} shadow={`0 14px 0 ${C.ink}`}>DUCKWEK</Stroke></div>
        <div style={{ transform: `scale(${pop(f, fps, 14, 10)}) rotate(2deg)` }}><Stroke size={P ? 120 : 140} color="#fff" shadow={`0 12px 0 ${C.ink}`} style={{ whiteSpace: 'nowrap' }}>COMING SOON</Stroke></div>
        {f >= 26 && <div style={{ transform: `scale(${pop(f, fps, 26, 10)})` }}><Pill bg={C.ink} fg="#fff" size={P ? 42 : 40}>ON MONAD</Pill></div>}
      </div>
      <Flash at={0} len={10} />
    </Bg>
  )
}

export function Story() {
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={120}><RoomBeat /></Sequence>
      <Sequence from={120} durationInFrames={150}><DuelBeat /></Sequence>
      <Sequence from={270} durationInFrames={90}><OneDayBeat /></Sequence>
      <Sequence from={360} durationInFrames={180}><TrainBeat /></Sequence>
      <Sequence from={540} durationInFrames={210}><IntoBeat /></Sequence>
      <Sequence from={750} durationInFrames={90}><WinBeat /></Sequence>
      <Sequence from={840} durationInFrames={60}><SoonBeat /></Sequence>
    </AbsoluteFill>
  )
}
