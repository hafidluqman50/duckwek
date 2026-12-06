// Teaser v2 (plan 0019 §3.8): what DuckWek is, 20 s = 600 frames at 30 fps, cut on a 120 BPM grid (1 beat = 15 frames).
// egg 0–90 · drop + logo 90–180 · scan / sign / gas 180–300 · block = step 300–420 · cheer / titles 420–510 · soon 510–600.
// App shots are the real frontend captures (public/real/*.mp4, scripted data), so they carry the animation label.
import React from 'react'
import { AbsoluteFill, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { C, DUCK_COLORS, MONO } from '../theme'
import { Duck, Egg, MiniDuck } from '../duck'
import { Bg, Checker, fade, Logo, mono, Pill, pop, Stroke, usePortrait } from '../ui'

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

// A word that slams in on its beat: big → settles, slight tilt, short shake.
function Slam({ at, children, size, color = C.white, tilt = -3, from = 2.2 }: { at: number; children: React.ReactNode; size: number; color?: string; tilt?: number; from?: number }) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  if (frame < at) return null
  const s = pop(frame, fps, at, 12)
  const k = interpolate(s, [0, 1], [from, 1])
  const sh = frame - at < 6 ? Math.sin((frame - at) * 3) * (6 - (frame - at)) * 2 : 0
  return (
    <div style={{ transform: `translate(${sh}px, ${-sh / 2}px) scale(${k}) rotate(${tilt}deg)`, opacity: clamp((frame - at) / 3), transformOrigin: 'center' }}>
      <Stroke size={size} color={color} shadow={`0 ${size / 12}px 0 ${C.ink}`} style={{ whiteSpace: 'nowrap', textAlign: 'center' }}>{children}</Stroke>
    </div>
  )
}

// White flash on a cut.
function Flash({ at, len = 8, max = 0.9 }: { at: number; len?: number; max?: number }) {
  const frame = useCurrentFrame()
  const t = frame - at
  if (t < 0 || t > len) return null
  return <AbsoluteFill style={{ background: '#fff', opacity: max * (1 - t / len), zIndex: 90 }} />
}

// Expanding ring from the centre on a hit.
function Shock({ at, color = C.duck }: { at: number; color?: string }) {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()
  const t = frame - at
  if (t < 0 || t > 22) return null
  const r = easeOut(t / 22) * Math.max(width, height) * 0.8
  return <div style={{ position: 'absolute', left: width / 2 - r, top: height / 2 - r, width: r * 2, height: r * 2, borderRadius: '50%', border: `${24 * (1 - t / 22) + 2}px solid ${color}`, opacity: 1 - t / 22 }} />
}

// Scene enters with a whip (slide + skew) over 8 frames.
function Whip({ dir = 1, children }: { dir?: number; children: React.ReactNode }) {
  const frame = useCurrentFrame()
  const t = easeOut(clamp(frame / 8))
  return <AbsoluteFill style={{ transform: `translateX(${(1 - t) * 60 * dir}%) skewX(${(1 - t) * -18 * dir}deg)` }}>{children}</AbsoluteFill>
}

function Label() {
  const portrait = usePortrait()
  return <div style={{ position: 'absolute', right: portrait ? 36 : 40, top: portrait ? 40 : 32, zIndex: 80, padding: '6px 16px', background: 'rgba(18,11,46,.75)', color: C.lilac, border: '3px solid #000', borderRadius: 999, fontSize: portrait ? 22 : 20, fontWeight: 900, letterSpacing: 2 }}>GAMEPLAY ANIMATION</div>
}

function PhoneShot({ width, trim, rate = 1 }: { width: number; trim: number; rate?: number }) {
  const s = width / 430
  return (
    <div style={{ width, height: 904 * s, background: '#000', borderRadius: 64 * s, padding: 20 * s, boxSizing: 'border-box', boxShadow: `0 ${18 * s}px 0 rgba(0,0,0,.5)` }}>
      <div style={{ position: 'relative', width: 390 * s, height: 864 * s, borderRadius: 46 * s, overflow: 'hidden', background: C.monad }}>
        <OffthreadVideo src={staticFile('real/phone.mp4')} trimBefore={trim} playbackRate={rate} muted style={{ position: 'absolute', left: 0, top: 10 * s, width: 390 * s, height: 844 * s }} />
      </div>
    </div>
  )
}
function StageShot({ width, trim, rate = 1 }: { width: number; trim: number; rate?: number }) {
  const h = (width * 9) / 16
  return (
    <div style={{ width, height: h, border: '8px solid #000', borderRadius: 28, overflow: 'hidden', boxShadow: '0 16px 0 #000', background: C.night }}>
      <OffthreadVideo src={staticFile('real/stage.mp4')} trimBefore={trim} playbackRate={rate} muted style={{ width: '100%', height: '100%' }} />
    </div>
  )
}

// Fingertip press with ripple, in the parent's coordinates.
function Tap({ at, x, y, size = 80 }: { at: number; x: number; y: number; size?: number }) {
  const frame = useCurrentFrame()
  const t = frame - at
  if (t < -10 || t > 14) return null
  const inT = easeOut(clamp((t + 10) / 8))
  return (
    <>
      {t >= 0 && <div style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: '50%', border: '6px solid #fff', background: 'rgba(255,255,255,.25)', transform: `scale(${0.4 + t / 10})`, opacity: 1 - t / 14 }} />}
      <div style={{ position: 'absolute', left: x - size * 0.22, top: y - size * 0.22, width: size * 0.44, height: size * 0.44, borderRadius: '50%', background: '#fff', border: `5px solid ${C.ink}`, boxShadow: '0 6px 0 rgba(0,0,0,.35)', opacity: inT * (1 - clamp((t - 6) / 8)), transform: `translate(${(1 - inT) * 90}px, ${(1 - inT) * 140}px) scale(${Math.abs(t) <= 2 ? 0.8 : 1})` }} />
    </>
  )
}

// ── 0–90: egg on the lane, slow push-in, words on the beat.
function EggBeat() {
  const frame = useCurrentFrame()
  const { fps, width, height } = useVideoConfig()
  const portrait = usePortrait()
  const laneH = portrait ? 360 : 300
  const drop = pop(frame, fps, 8, 9)
  const y = interpolate(drop, [0, 1], [-height * 0.6, 0])
  const wob = frame > 40 ? Math.sin((frame - 40) * 0.55) * Math.min(1, (frame - 40) / 20) * 9 + (frame > 75 ? Math.sin(frame * 2.2) * 6 : 0) : 0
  const crack = fade(frame, 70, 84)
  const push = 1 + easeOut(frame / 90) * 0.18
  const words: [number, string][] = [[30, 'SOMETHING'], [45, 'IS HATCHING'], [60, 'ON'], [75, 'MONAD']]
  return (
    <Bg>
      <AbsoluteFill style={{ transform: `scale(${push})` }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: height / 2 - laneH / 2, height: laneH, background: C.monad, borderTop: '8px solid #000', borderBottom: '8px solid #000' }}>
          <Checker cell={laneH / 10} style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: laneH / 5, borderLeft: '8px solid #000' }} />
          <div style={{ position: 'absolute', left: 60, right: laneH / 5 + 60, bottom: laneH * 0.18, borderTop: '6px dashed #1E1446' }} />
        </div>
        <div style={{ position: 'absolute', left: width / 2 - 90, top: height / 2 + laneH * 0.32 - 228, transform: `translateY(${y}px) rotate(${wob}deg)`, transformOrigin: '50% 95%' }}>
          <Egg width={180} crack={crack} />
        </div>
      </AbsoluteFill>
      <div style={{ position: 'absolute', left: 0, right: 0, top: portrait ? height * 0.14 : height * 0.08, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: portrait ? '0 28px' : '0 34px', padding: '0 60px' }}>
        {words.map(([at, w]) => <Slam key={w} at={at} size={portrait ? 110 : 100} color={w === 'MONAD' ? C.duck : C.white} tilt={0} from={1.8}>{w}</Slam>)}
      </div>
    </Bg>
  )
}

// ── 90–180: drop. Hatch, flock bursts out, DUCKWEK slams in.
function HatchBeat() {
  const frame = useCurrentFrame()
  const { fps, width, height } = useVideoConfig()
  const portrait = usePortrait()
  const split = fade(frame, 0, 14)
  const duckIn = pop(frame, fps, 4, 8)
  const cols = portrait ? 8 : 14
  const rows = portrait ? 14 : 7
  const cw = width / cols, rh = height / rows
  const shake = frame < 12 ? (12 - frame) * 1.6 : 0
  const flock: React.ReactNode[] = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c
    const dist = Math.hypot(c - cols / 2, r - rows / 2)
    const s = pop(frame, fps, 6 + dist * 2.5, 12)
    if (s <= 0.01) continue
    const ox = (c * cw + cw / 2 - width / 2) * (1 - s) * -0.6, oy = (r * rh + rh / 2 - height / 2) * (1 - s) * -0.6
    flock.push(<div key={i} style={{ position: 'absolute', left: c * cw + cw * 0.12 + (r % 2) * cw * 0.3, top: r * rh + rh * 0.15, transform: `translate(${ox}px, ${oy}px) scale(${s}) translateY(${Math.sin((frame + i * 7) * 0.5) * 6}px)` }}><MiniDuck color={DUCK_COLORS[(i * 5) % DUCK_COLORS.length]} width={cw * 0.66} /></div>)
  }
  const logoAt = 30
  const duckUp = easeOut(clamp((frame - logoAt) / 12))
  return (
    <Bg color={C.night}>
      <AbsoluteFill style={{ transform: `translate(${Math.sin(frame * 3) * shake}px, ${Math.cos(frame * 2.6) * shake}px)` }}>
        <AbsoluteFill style={{ opacity: 0.75 - duckUp * 0.35 }}>{flock}</AbsoluteFill>
        {frame < 20 && <div style={{ position: 'absolute', left: width / 2 - 90, top: height / 2 - 60 }}><Egg width={180} split={split} /></div>}
        <div style={{ position: 'absolute', left: width / 2 - 210, top: height / 2 - 170 - duckUp * (portrait ? 330 : 240), transform: `scale(${duckIn * (1 - duckUp * 0.35)}) translateY(${Math.sin(frame * 0.5) * 8}px)` }}>
          <Duck width={420} part="wings" flapDeg={Math.sin(frame * 1.1) * 14} />
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: height / 2 + (portrait ? -10 : 10), display: 'flex', flexDirection: 'column', alignItems: 'center', gap: portrait ? 26 : 18 }}>
          <Slam at={logoAt} size={portrait ? 170 : 210} color={C.duck} tilt={-4}>DUCKWEK</Slam>
          {frame >= logoAt + 20 && (
            <div style={{ transform: `scale(${pop(frame, fps, logoAt + 20, 10)})`, textAlign: 'center' }}>
              <Pill bg={C.white} size={portrait ? 44 : 44}>Live duck racing for the whole room</Pill>
            </div>
          )}
        </div>
      </AbsoluteFill>
      <Shock at={logoAt} />
      <Flash at={0} len={8} />
    </Bg>
  )
}

// ── 180–300: three cards, real app. Each beat: media slams in, word slams.
function StepCard({ word, sub, media, dir, tap }: { word: string; sub?: string; media: React.ReactNode; dir: number; tap?: React.ReactNode }) {
  const frame = useCurrentFrame()
  const { fps, width, height } = useVideoConfig()
  const portrait = usePortrait()
  const m = pop(frame, fps, 0, 11)
  return (
    <Bg color={dir > 0 ? C.monad : C.night} dots={dir > 0}>
      <Label />
      <div style={{ position: 'absolute', ...(portrait ? { left: 0, right: 0, top: 560, display: 'flex', justifyContent: 'center' } : { right: 120, top: 0, bottom: 0, display: 'flex', alignItems: 'center' }), transform: `translateX(${(1 - m) * 500 * dir}px) rotate(${(1 - m) * 12 * dir + 2 * dir}deg)` }}>
        <div style={{ position: 'relative' }}>{media}{tap}</div>
      </div>
      <div style={{ position: 'absolute', ...(portrait ? { left: 50, right: 50, top: 150, alignItems: 'center' } : { left: 120, width: 820, top: 0, bottom: 0, justifyContent: 'center' }), display: 'flex', flexDirection: 'column', gap: 24 }}>
        <Slam at={2} size={portrait ? 140 : 120} color={dir > 0 ? C.white : C.duck} tilt={-3 * dir}>{word}</Slam>
        {sub && frame >= 14 && <div style={{ transform: `scale(${pop(frame, fps, 14, 10)})`, alignSelf: portrait ? 'center' : 'flex-start' }}><Pill bg={C.duck} size={portrait ? 40 : 38}>{sub}</Pill></div>}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 10, background: C.duck, transform: `scaleX(${frame / 40})`, transformOrigin: 'left' }} />
    </Bg>
  )
}

function Steps() {
  const portrait = usePortrait()
  const pw = portrait ? 560 : 430, s = pw / 430
  const sw = portrait ? 960 : 900
  // phone point (390×844) → shot coordinates
  const pt = (x: number, y: number) => ({ x: 20 * s + x * s, y: 30 * s + y * s })
  const sign = pt(264, 796)
  return (
    <>
      <Sequence durationInFrames={40}><Whip dir={1}><StepCard dir={1} word="SCAN THE QR" sub="on the projector" media={<StageShot width={sw} trim={60} />} /></Whip></Sequence>
      <Sequence from={40} durationInFrames={40}><Whip dir={-1}><StepCard dir={-1} word="SIGN ONCE" sub="one signature, that's it" media={<PhoneShot width={pw} trim={170} />} tap={<Tap at={20} x={sign.x} y={sign.y} size={90 * s} />} /></Whip></Sequence>
      <Sequence from={80} durationInFrames={40}><Whip dir={1}><StepCard dir={1} word="GAS ON US" sub="no MON needed" media={<PhoneShot width={pw} trim={345} />} /></Whip></Sequence>
      <Flash at={0} len={5} max={0.5} />
    </>
  )
}

// ── 300–420: the race on the projector, sped up; block counter; the core rule word by word.
function BlockBeat() {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()
  const portrait = usePortrait()
  const t = easeOut(frame / 120)
  const block = 116_250_004 + Math.floor(frame / 6)
  const bump = 1 + (frame % 6 < 2 ? 0.06 : 0)
  // Follow the pack (bottom of the Kali track, moving left → right over this stretch of the capture).
  const sw = portrait ? width * 1.6 : width
  const sh = (sw * 9) / 16
  const tx = portrait ? (sw - width) / 2 - 0.15 * sw * t : 0
  const zoom = portrait ? 1 + t * 0.08 : 1.15 + t * 0.35
  return (
    <Bg>
      <Label />
      <div style={{ position: 'absolute', left: (width - sw) / 2, top: (height - sh) / 2, width: sw, height: sh, transform: `translateX(${tx}px) scale(${zoom})`, transformOrigin: portrait ? '30% 80%' : '45% 85%' }}>
        <OffthreadVideo src={staticFile('real/stage.mp4')} trimBefore={740} playbackRate={2} muted style={{ width: '100%', height: '100%' }} />
      </div>
      <AbsoluteFill style={{ background: portrait ? 'linear-gradient(180deg, rgba(18,11,46,.95) 0%, rgba(18,11,46,.6) 30%, rgba(18,11,46,0) 45%)' : 'radial-gradient(ellipse 60% 30% at 50% 42%, rgba(18,11,46,.75), rgba(18,11,46,0))' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, ...(portrait ? { bottom: 200 } : { top: 40 }), display: 'flex', justifyContent: 'center' }}>
        <div style={{ transform: `scale(${bump})` }}><Pill bg={C.ink} fg={C.duck} size={portrait ? 44 : 40} style={{ fontFamily: MONO }}>BLOCK #{block.toLocaleString('en-US')}</Pill></div>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: portrait ? 190 : 120, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
        <Slam at={0} size={portrait ? 110 : 130} tilt={0}>1 MONAD BLOCK</Slam>
        <Slam at={30} size={portrait ? 120 : 130} color={C.duck} tilt={-2}>= 1 STEP</Slam>
        <Slam at={60} size={portrait ? 90 : 96} tilt={0}>for every duck</Slam>
      </div>
      <Flash at={0} len={6} max={0.6} />
    </Bg>
  )
}

// ── 420–510: CHEER, photo finish, title. Quick cuts.
function CheerBeat() {
  const frame = useCurrentFrame()
  const { fps, width, height } = useVideoConfig()
  const portrait = usePortrait()
  const pw = portrait ? 600 : 470, s = pw / 430
  const cheer = { x: 20 * s + 195 * s, y: 30 * s + 796 * s }
  const shake = [10, 14].reduce((a, c) => (frame >= c && frame < c + 7 ? a + (7 - (frame - c)) * 2 : a), 0)
  const shotW = portrait ? 1000 : 1300
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={30}>
        <Bg color={C.night}>
          <Label />
          <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: portrait ? 'center' : 'flex-end', paddingRight: portrait ? 0 : 160, paddingTop: portrait ? 360 : 0, transform: `translate(${Math.sin(frame * 3) * shake}px, ${Math.cos(frame * 2.5) * shake}px)` }}>
            <div style={{ position: 'relative' }}>
              <PhoneShot width={pw} trim={790} />
              <Tap at={10} x={cheer.x} y={cheer.y} size={100 * s} />
              <Tap at={14} x={cheer.x} y={cheer.y} size={100 * s} />
              {[10, 14].map((c, i) => frame >= c && frame < c + 16 && (
                <div key={c} style={{ position: 'absolute', left: cheer.x + (i ? 80 : -110) * s, top: cheer.y - 70 * s - (frame - c) * 5, opacity: 1 - clamp((frame - c - 8) / 8) }}><Stroke size={40 * s} color={C.duck}>+BOOST</Stroke></div>
              ))}
            </div>
          </AbsoluteFill>
          <div style={{ position: 'absolute', ...(portrait ? { left: 0, right: 0, top: 150, display: 'flex', justifyContent: 'center' } : { left: 140, top: 0, bottom: 0, display: 'flex', alignItems: 'center' }) }}>
            <Slam at={0} size={portrait ? 170 : 180} color={C.duck} tilt={-5}>TAP CHEER</Slam>
          </div>
        </Bg>
      </Sequence>
      <Sequence from={30} durationInFrames={30}>
        <Whip dir={-1}>
          <Bg color={C.monad} dots>
            <Label />
            <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ transform: `rotate(-2deg) scale(${1 + fade(frame, 30, 60) * 0.08})` }}><StageShot width={shotW} trim={1300} /></div>
            </AbsoluteFill>
            <div style={{ position: 'absolute', left: 0, right: 0, top: portrait ? 230 : 40, display: 'flex', justifyContent: 'center' }}>
              {portrait ? <div><Slam at={2} size={120} tilt={2}>WIN SOULBOUND</Slam><Slam at={6} size={130} color={C.duck} tilt={-2}>TITLES</Slam></div> : <Slam at={2} size={110} tilt={2}>WIN SOULBOUND TITLES</Slam>}
            </div>
          </Bg>
        </Whip>
      </Sequence>
      <Sequence from={60} durationInFrames={22}>
        <Whip dir={1}>
          <Bg color={C.night}>
            <AbsoluteFill style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
              <Slam at={0} size={portrait ? 120 : 150} tilt={-3}>NO PRIZE POOL</Slam>
              <Slam at={8} size={portrait ? 110 : 120} color={C.duck} tilt={2}>USDC ONLY</Slam>
            </AbsoluteFill>
          </Bg>
        </Whip>
      </Sequence>
      <Sequence from={82} durationInFrames={8}><AbsoluteFill style={{ background: '#000' }} /></Sequence>
      <Flash at={0} len={5} max={0.5} />
    </AbsoluteFill>
  )
}

// ── 510–600: the hit. Logo, COMING SOON (no domain yet: owner, launch not announced).
function SoonBeat() {
  const frame = useCurrentFrame()
  const { fps, width, height } = useVideoConfig()
  const portrait = usePortrait()
  const breathe = 1 + Math.sin(frame * 0.21) * 0.015
  const rays = frame * 0.6
  return (
    <Bg color={C.monad} dots>
      <AbsoluteFill style={{ background: `repeating-conic-gradient(from ${rays}deg at 50% 50%, rgba(255,255,255,.10) 0 10deg, transparent 10deg 20deg)` }} />
      <AbsoluteFill style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: portrait ? 40 : 26, transform: `scale(${breathe})` }}>
        <Slam at={0} size={portrait ? 170 : 220} color={C.duck} tilt={-4} from={3}>DUCKWEK</Slam>
        <Slam at={12} size={portrait ? 130 : 170} tilt={3}>COMING SOON</Slam>
        {frame >= 28 && <div style={{ transform: `scale(${pop(frame, fps, 28, 10)})` }}><Pill bg={C.ink} fg={C.white} size={portrait ? 42 : 40}>ON MONAD</Pill></div>}
      </AbsoluteFill>
      {[0, 1, 2, 3, 4].map((k) => {
        const s = pop(frame, fps, 6 + k * 4, 10)
        return <div key={k} style={{ position: 'absolute', left: width * (0.08 + k * 0.2), bottom: portrait ? 110 : 50, transform: `scale(${s}) translateY(${-Math.abs(Math.sin((frame + k * 7) * 0.26)) * 34}px)` }}><MiniDuck color={[C.teal, C.pink, C.duck, C.white, C.lime][k]} width={portrait ? 130 : 120} /></div>
      })}
      <Shock at={0} color="#fff" />
      <Flash at={0} len={10} />
    </Bg>
  )
}

export function Teaser() {
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={90}><EggBeat /></Sequence>
      <Sequence from={90} durationInFrames={90}><HatchBeat /></Sequence>
      <Sequence from={180} durationInFrames={120}><Steps /></Sequence>
      <Sequence from={300} durationInFrames={120}><BlockBeat /></Sequence>
      <Sequence from={420} durationInFrames={90}><CheerBeat /></Sequence>
      <Sequence from={510} durationInFrames={90}><SoonBeat /></Sequence>
    </AbsoluteFill>
  )
}
