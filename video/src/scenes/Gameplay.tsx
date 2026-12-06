import React, { useMemo } from 'react'
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion'
import { C, DUCK_COLORS, DISPLAY, MONO, URL } from '../theme'
import { Duck, Egg, MiniDuck } from '../duck'
import { AnimLabel, Bg, Btn, Checker, ease, fade, Pill, pop, Stroke, usePortrait } from '../ui'
import { MotoGrid, Phone, TrackView } from '../shared'
import { kali } from '../tracks'
import { makeRace, type RaceScript } from '../race'

// 52 s = 1560 frames.
// 0 connect + sign · 180 join + hatch · 360 grid + countdown · 540 race · 1080 photo finish · 1320 result
export const G = { join: 180, grid: 360, race: 540, finish: 1080, result: 1320, end: 1560 }
export const PLAYER = 4
export const RACE_CHEERS = [110, 200, 300, 400] // race-local frames (also used by the SFX cue list)
const ROOM = 'WEK-7Q2'
const NAME = 'Gudeg Splash'

const pressAt = (frame: number, at: number) => (frame >= at && frame < at + 8 ? 1 - Math.abs(frame - at - 4) / 4 : 0)

function PhoneHeader({ dark = false }: { dark?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 18px 0' }}>
      <div style={{ fontFamily: DISPLAY, fontSize: 26, color: C.duck, WebkitTextStroke: '4px #000', paintOrder: 'stroke fill' }}>DUCKWEK</div>
      <span style={{ padding: '4px 12px', background: dark ? C.deep : '#fff', color: dark ? '#fff' : C.ink, border: '3px solid #000', borderRadius: 999, fontFamily: MONO, fontWeight: 700, fontSize: 15 }}>{ROOM}</span>
    </div>
  )
}

function PhoneScreen({ frame, race }: { frame: number; race: RaceScript }) {
  const { fps } = useVideoConfig()
  // 1 · connect + sign
  if (frame < G.join) {
    const sheet = ease(frame, 55, 75, 1, 0)
    const signed = frame >= 140
    return (
      <div style={{ position: 'absolute', inset: 0, background: C.monad }}>
        <PhoneHeader />
        <div style={{ padding: '60px 26px 0', display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'center', textAlign: 'center' }}>
          <Duck width={220} />
          <div style={{ fontFamily: DISPLAY, fontSize: 44, color: '#fff', WebkitTextStroke: '6px #000', paintOrder: 'stroke fill', lineHeight: 1 }}>Scan. Hatch. Race.</div>
          <div style={{ fontWeight: 800, fontSize: 18, color: C.ink }}>Room {ROOM} · Kali Code Sprint</div>
        </div>
        <div style={{ position: 'absolute', left: 22, right: 22, bottom: 36 }}><Btn h={70} size={26} pressed={pressAt(frame, 30)} style={{ width: '100%', boxSizing: 'border-box' }}>Connect to play</Btn></div>
        {frame >= 50 && (
          <div style={{ position: 'absolute', inset: 0, background: `rgba(0,0,0,${0.55 * (1 - sheet)})` }}>
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, transform: `translateY(${sheet * 100}%)`, background: '#15102E', color: '#fff', borderTop: '5px solid #000', borderRadius: '30px 30px 0 0', padding: '22px 22px 30px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ fontSize: 20, fontWeight: 900 }}>Signature request</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: C.lilac }}>One signature for this session · no gas, no MON</div>
              <div style={{ fontFamily: DISPLAY, fontSize: 34 }}>Sign in to DuckWek</div>
              <div style={{ background: '#221A47', borderRadius: 18, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 9, fontSize: 16, fontWeight: 700 }}>
                {[['Spend limit', '5 USDC'], ['Session', '24 h'], ['Pays gas', 'DuckWek relayer']].map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: C.lilac }}>{k}</span><span>{v}</span></div>
                ))}
              </div>
              {signed ? (
                <div style={{ height: 66, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 900, color: C.lime, transform: `scale(${pop(frame, fps, 140, 9)})` }}>Signed ✓</div>
              ) : (
                <Btn h={66} size={24} pressed={pressAt(frame, 128)} style={{ width: '100%', boxSizing: 'border-box' }}>Sign</Btn>
              )}
            </div>
          </div>
        )}
      </div>
    )
  }
  // 2 · join + hatch
  if (frame < G.grid) {
    const f = frame - G.join
    const paid = f >= 58
    const wob = f > 70 && f < 112 ? Math.sin((f - 70) * 0.8) * 12 : 0
    return (
      <div style={{ position: 'absolute', inset: 0, background: C.monad }}>
        <PhoneHeader />
        {f < 70 ? (
          <div style={{ padding: '40px 22px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ background: '#fff', border: '5px solid #000', borderRadius: 26, boxShadow: '0 8px 0 #000', padding: 20, color: C.ink, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 14, fontWeight: 900, letterSpacing: 2, color: C.violet }}>JOIN THE RACE</div>
              <div style={{ fontFamily: DISPLAY, fontSize: 36 }}>Demo room</div>
              <div style={{ fontSize: 17, fontWeight: 800 }}>Kali Code Sprint · 1 lap</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 900, marginTop: 6 }}><span>Ticket</span><span>0.10 USDC</span></div>
            </div>
            {paid ? (
              <div style={{ textAlign: 'center', fontSize: 26, fontWeight: 900, color: '#fff', transform: `scale(${pop(f, fps, 58, 9)})` }}>Paid · 0.10 USDC</div>
            ) : (
              <Btn h={70} size={26} pressed={pressAt(f, 46)} style={{ width: '100%', boxSizing: 'border-box' }}>Pay 0.10 USDC</Btn>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, paddingTop: 110 }}>
            <div style={{ position: 'relative', width: 240, height: 230 }}>
              <div style={{ position: 'absolute', left: 70, bottom: 0, transform: `rotate(${wob}deg)`, transformOrigin: '50% 95%' }}><Egg width={100} crack={fade(f, 96, 104)} split={fade(f, 112, 124)} /></div>
              <div style={{ position: 'absolute', left: 0, bottom: 0, transform: `scale(${pop(f, fps, 116, 8)})` }}><Duck width={240} part="wings" flapDeg={Math.sin(f * 0.8) * 10} /></div>
            </div>
            <div style={{ opacity: fade(f, 126, 136), textAlign: 'center' }}>
              <div style={{ fontSize: 16, fontWeight: 900, letterSpacing: 2, color: C.ink }}>MEET YOUR DUCK</div>
              <div style={{ fontFamily: DISPLAY, fontSize: 46, color: '#fff', WebkitTextStroke: '6px #000', paintOrder: 'stroke fill' }}>{NAME}</div>
              <div style={{ marginTop: 10 }}><Pill bg="#fff" size={18}>Sprint · Layangan Wings</Pill></div>
            </div>
          </div>
        )}
      </div>
    )
  }
  // 3 · grid slot + countdown
  if (frame < G.race) {
    const f = frame - G.grid
    const count = 5 - Math.floor(Math.max(0, f - 30) / 30)
    return (
      <div style={{ position: 'absolute', inset: 0, background: C.surface, color: '#fff' }}>
        <PhoneHeader dark />
        <div style={{ padding: '24px 22px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 900, letterSpacing: 2, color: C.lilac }}>YOUR GRID SLOT</div>
            <div style={{ fontFamily: DISPLAY, fontSize: 80, color: C.duck, WebkitTextStroke: '6px #000', paintOrder: 'stroke fill', lineHeight: 1 }}>P5</div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>Row 2 · middle</div>
          </div>
          <div style={{ width: 120, height: 120, borderRadius: '50%', background: C.duck, color: C.ink, border: '6px solid #000', boxShadow: '0 8px 0 #000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: DISPLAY, fontSize: count > 0 ? 70 : 46 }}>{count > 0 ? count : 'GO'}</div>
        </div>
        <div style={{ position: 'relative', margin: '24px 22px 0', height: 520, background: C.deep, border: '5px solid #000', borderRadius: 30, overflow: 'hidden' }}>
          <Checker cell={16} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 32, borderBottom: '4px solid #000' }} />
          {Array.from({ length: 9 }).map((_, i) => {
            const r = Math.floor(i / 3)
            const c = i % 3
            const me = i === 4
            return (
              <div key={i} style={{ position: 'absolute', left: 16 + c * 112, top: 64 + r * 150 + c * 26, width: 100, height: 104, border: `4px solid ${me ? C.duck : '#fff'}`, borderBottom: 'none', borderRadius: '8px 8px 0 0' }}>
                <div style={{ position: 'absolute', right: 6, bottom: 2, fontFamily: DISPLAY, fontSize: 26, color: C.lilac }}>{i + 1}</div>
                <div style={{ position: 'absolute', left: 18, top: 22, transform: 'rotate(-90deg)' }}><MiniDuck color={me ? C.duck : DUCK_COLORS[i + 1]} width={me ? 66 : 56} /></div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }
  // 4 · race + CHEER
  if (frame < G.finish) {
    const rf = Math.min(race.frames - 1, frame - G.race)
    const rank = race.rank[rf][PLAYER]
    const prog = Math.min(1, race.progress[rf][PLAYER])
    const order = race.rank[rf].map((r, i) => [r, i]).sort((a, b) => a[0] - b[0]).slice(0, 5)
    const cheering = RACE_CHEERS.find((c) => rf >= c && rf < c + 24)
    return (
      <div style={{ position: 'absolute', inset: 0, background: C.surface, color: '#fff' }}>
        <PhoneHeader dark />
        <div style={{ padding: '22px 22px 0', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 900, letterSpacing: 2, color: C.lilac }}>KALI CODE SPRINT · LIVE</div>
            <div style={{ fontFamily: DISPLAY, fontSize: 104, lineHeight: 1, color: C.duck, WebkitTextStroke: '7px #000', paintOrder: 'stroke fill' }}>P{rank}</div>
          </div>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 15, color: C.lilac, paddingBottom: 12 }}>step {Math.floor(rf / 3)}</div>
        </div>
        <div style={{ margin: '14px 22px 0', height: 24, background: C.night, border: '4px solid #000', borderRadius: 999, overflow: 'hidden' }}><div style={{ width: `${prog * 100}%`, height: '100%', background: C.duck }} /></div>
        <div style={{ margin: '18px 22px 0', background: '#fff', color: C.ink, border: '4px solid #000', borderRadius: 22, padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {order.map(([r, i]) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 18, fontWeight: 900, background: i === PLAYER ? C.duck : 'transparent', borderRadius: 10, padding: '2px 6px' }}>
              <span style={{ width: 30, fontFamily: DISPLAY, fontSize: 22 }}>{r}</span>
              <span style={{ width: 18, height: 18, borderRadius: '50%', border: '3px solid #000', background: i === PLAYER ? C.duck : DUCK_COLORS[(i % 11) + 1] }} />
              <span>{i === PLAYER ? NAME : `#${String(i + 3).padStart(2, '0')}`}</span>
            </div>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 22, right: 22, bottom: 32 }}>
          <div style={{ textAlign: 'center', fontSize: 15, fontWeight: 900, color: C.lilac, marginBottom: 10 }}>TAP TO BOOST</div>
          <div style={{ position: 'relative' }}>
            {cheering !== undefined && <div style={{ position: 'absolute', left: '50%', top: '50%', width: 200, height: 200, marginLeft: -100, marginTop: -100, borderRadius: '50%', border: '6px solid #FFC93C', transform: `scale(${0.6 + (rf - cheering) / 12})`, opacity: 1 - (rf - cheering) / 24 }} />}
            <Btn h={130} size={58} pressed={cheering !== undefined ? pressAt(rf, cheering) : 0} style={{ width: '100%', boxSizing: 'border-box', fontFamily: DISPLAY, fontWeight: 400 }}>CHEER</Btn>
            {cheering !== undefined && <div style={{ position: 'absolute', right: 20, top: -40 - (rf - cheering) * 3, fontFamily: DISPLAY, fontSize: 34, color: C.duck, WebkitTextStroke: '5px #000', paintOrder: 'stroke fill', opacity: 1 - (rf - cheering) / 24 }}>+boost</div>}
          </div>
        </div>
      </div>
    )
  }
  // 5 · waiting for the photo finish
  if (frame < G.result) {
    const f = frame - G.finish
    return (
      <div style={{ position: 'absolute', inset: 0, background: C.surface, color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
        <div style={{ fontFamily: DISPLAY, fontSize: 52, color: C.duck, WebkitTextStroke: '6px #000', paintOrder: 'stroke fill', opacity: 0.6 + 0.4 * Math.abs(Math.sin(f * 0.12)) }}>PHOTO FINISH</div>
        <div style={{ fontSize: 18, fontWeight: 800, color: C.lilac }}>Look at the projector</div>
        <div style={{ transform: `translateY(${Math.sin(f * 0.3) * 8}px)` }}><Duck width={200} part="wings" /></div>
      </div>
    )
  }
  // 6 · result
  const f = frame - G.result
  return (
    <div style={{ position: 'absolute', inset: 0, background: C.monad, color: C.ink }}>
      <PhoneHeader />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, paddingTop: 50 }}>
        <div style={{ transform: `scale(${pop(f, fps, 0, 8)})`, fontFamily: DISPLAY, fontSize: 150, lineHeight: 1, color: '#fff', WebkitTextStroke: '10px #000', paintOrder: 'stroke fill' }}>P1</div>
        <div style={{ transform: `translateY(${Math.sin(f * 0.3) * 6}px)` }}><Duck width={200} part="wings" /></div>
        <div style={{ transform: `scale(${pop(f, fps, 14, 9)})`, textAlign: 'center', background: '#fff', border: '5px solid #000', borderRadius: 24, boxShadow: '0 8px 0 #000', padding: '14px 20px' }}>
          <div style={{ fontSize: 14, fontWeight: 900, letterSpacing: 2, color: C.violet }}>TITLE · SOULBOUND</div>
          <div style={{ fontFamily: DISPLAY, fontSize: 36 }}>Absolute Marvelous</div>
        </div>
      </div>
      <div style={{ position: 'absolute', left: 22, right: 22, bottom: 36, display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center', opacity: fade(f, 30, 40) }}>
        <Btn h={70} size={26} style={{ width: '100%', boxSizing: 'border-box' }}>Race again</Btn>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 18, color: C.ink }}>{URL}</div>
      </div>
    </div>
  )
}

function StageScreen({ frame, race, w, h }: { frame: number; race: RaceScript; w: number; h: number }) {
  const { fps } = useVideoConfig()
  const u = h / 1080
  if (frame < G.grid) {
    const joined = Math.min(48, Math.floor(frame / 7))
    const me = frame >= G.join + 58
    return (
      <div style={{ position: 'relative', width: w, height: h, background: C.surface, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: 90 * u, top: 70 * u }}>
          <Pill bg={C.duck} size={34 * u} style={{ fontFamily: MONO }}>{ROOM}</Pill>
          <div style={{ fontFamily: DISPLAY, fontSize: 120 * u, color: '#fff', textShadow: `0 ${10 * u}px 0 ${C.monad}`, marginTop: 14 * u }}>Demo room</div>
          <div style={{ fontFamily: DISPLAY, fontSize: 56 * u, color: C.duck }}>Kali Code Sprint</div>
        </div>
        <div style={{ position: 'absolute', right: 110 * u, top: 80 * u, background: '#fff', border: `${7 * u}px solid #000`, borderRadius: 30 * u, padding: 24 * u, boxShadow: `0 ${12 * u}px 0 #000` }}>
          <div style={{ width: 360 * u, height: 360 * u, background: `repeating-conic-gradient(#1E1446 0 25%, #fff 0 50%) 0 0 / ${48 * u}px ${48 * u}px` }} />
          <div style={{ textAlign: 'center', fontFamily: MONO, fontWeight: 700, fontSize: 26 * u, color: C.ink, marginTop: 10 * u }}>{URL}</div>
        </div>
        <div style={{ position: 'absolute', left: 90 * u, right: 90 * u, bottom: 60 * u }}>
          <div style={{ fontSize: 26 * u, fontWeight: 900, letterSpacing: 4 * u, color: C.lilac, marginBottom: 14 * u }}>DUCKS IN THE ROOM · {joined + (me ? 1 : 0)}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 * u, height: 210 * u, overflow: 'hidden' }}>
            {me && <div style={{ padding: `${4 * u}px ${14 * u}px`, background: C.duck, color: C.ink, border: `${4 * u}px solid #000`, borderRadius: 999, fontWeight: 900, fontSize: 24 * u, transform: `scale(${pop(frame, fps, G.join + 58, 9)})` }}>{NAME}</div>}
            {Array.from({ length: joined }).map((_, i) => (
              <div key={i} style={{ transform: `scale(${pop(frame, fps, i * 7, 12)})` }}><MiniDuck color={DUCK_COLORS[(i % 11) + 1]} width={64 * u} /></div>
            ))}
          </div>
        </div>
      </div>
    )
  }
  if (frame < G.race) {
    const f = frame - G.grid
    const cam = interpolate(f, [10, 90, 120, 160], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    const count = 5 - Math.floor(Math.max(0, f - 30) / 30)
    return (
      <div style={{ position: 'relative', width: w, height: h, background: C.surface, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: 70 * u, top: 50 * u, fontFamily: DISPLAY, fontSize: 96 * u, color: C.duck, textShadow: `0 ${8 * u}px 0 ${C.monad}` }}>STARTING GRID</div>
        <div style={{ position: 'absolute', right: 80 * u, top: 40 * u, width: 160 * u, height: 160 * u, borderRadius: '50%', background: C.duck, color: C.ink, border: `${6 * u}px solid #000`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: DISPLAY, fontSize: 96 * u }}>{count > 0 ? count : 'GO'}</div>
        <div style={{ position: 'absolute', left: 50 * u, top: 230 * u }}><MotoGrid count={49} width={w - 100 * u} height={h - 290 * u} camera={cam} highlight={PLAYER} labels={{ 0: 'P1', [PLAYER]: `P5 · ${NAME}` }} /></div>
      </div>
    )
  }
  if (frame < G.finish) {
    const rf = Math.min(race.frames - 1, frame - G.race)
    const top3 = race.rank[rf].map((r, i) => [r, i]).sort((a, b) => a[0] - b[0]).slice(0, 3)
    return (
      <div style={{ position: 'relative', width: w, height: h }}>
        <TrackView track={kali} race={race} f={rf} player={PLAYER} boost={RACE_CHEERS.some((c) => rf >= c && rf < c + 24) ? 1 : 0} width={w} height={h} duckScale={1.25} />
        <div style={{ position: 'absolute', left: 30 * u, top: 26 * u, background: C.surface, border: `${5 * u}px solid #000`, borderRadius: 26 * u, padding: `${12 * u}px ${22 * u}px`, color: '#fff' }}>
          <div style={{ fontSize: 20 * u, fontWeight: 900, letterSpacing: 3 * u, color: C.lilac }}>{ROOM} · KALI CODE SPRINT</div>
          <div style={{ fontFamily: DISPLAY, fontSize: 44 * u, color: C.duck }}>LIVE · step {Math.floor(rf / 3)}</div>
        </div>
        <div style={{ position: 'absolute', right: 30 * u, top: 26 * u, width: 360 * u, background: '#fff', color: C.ink, border: `${5 * u}px solid #000`, borderRadius: 26 * u, overflow: 'hidden' }}>
          {top3.map(([r, i]) => (
            <div key={i} style={{ display: 'flex', gap: 12 * u, alignItems: 'center', padding: `${8 * u}px ${16 * u}px`, fontSize: 26 * u, fontWeight: 900, background: i === PLAYER ? C.duck : 'transparent', borderBottom: `${3 * u}px solid #EEE8FF` }}>
              <span style={{ fontFamily: DISPLAY, width: 30 * u }}>{r}</span>
              <span>{i === PLAYER ? NAME : `#${String(i + 3).padStart(2, '0')}`}</span>
            </div>
          ))}
        </div>
      </div>
    )
  }
  if (frame < G.result) {
    const f = frame - G.finish
    const slow = ease(f, 10, 170, 0, 1)
    const flash = f >= 150 && f < 160 ? 1 - (f - 150) / 10 : 0
    return (
      <div style={{ position: 'relative', width: w, height: h, background: C.monad, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: 70 * u, top: 40 * u, fontFamily: DISPLAY, fontSize: 96 * u, color: C.duck, textShadow: `0 ${8 * u}px 0 ${C.ink}` }}>PHOTO FINISH</div>
        <Checker cell={30 * u} style={{ position: 'absolute', left: w * 0.68, top: 0, bottom: 0, width: 60 * u, borderLeft: `${6 * u}px solid #000`, borderRight: `${6 * u}px solid #000` }} />
        {[0, 1, 2].map((k) => (
          <div key={k} style={{ position: 'absolute', left: w * (0.2 + slow * 0.46) - k * 60 * u * (1 - slow * 0.6), top: h * 0.27 + k * 230 * u }}>
            <Duck width={260 * u} color={[C.duck, C.teal, C.pink][k]} part={k === 0 ? 'wings' : null} flapDeg={Math.sin(f * 0.3) * 10} />
          </div>
        ))}
        <div style={{ position: 'absolute', inset: 0, background: '#fff', opacity: flash }} />
      </div>
    )
  }
  const f = frame - G.result
  return (
    <div style={{ position: 'relative', width: w, height: h, background: C.monad, overflow: 'hidden', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 30 * u }}>
      <div style={{ padding: `${10 * u}px ${28 * u}px`, background: C.ink, color: '#fff', borderRadius: 999, fontSize: 30 * u, fontWeight: 900, letterSpacing: 4 * u }}>{ROOM} · KALI CODE SPRINT</div>
      <div style={{ transform: `scale(${pop(f, fps, 0, 8)}) rotate(-2deg)` }}><Stroke size={150 * u} color="#fff" stroke={12 * u}>{NAME.toUpperCase()}</Stroke></div>
      <div style={{ display: 'flex', alignItems: 'flex-end' }}>
        {[[C.teal, '2', 120], [C.duck, '1', 190], [C.pink, '3', 90]].map(([col, l, ph], k) => (
          <div key={k} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <MiniDuck color={col as string} width={(k === 1 ? 200 : 150) * u} />
            <div style={{ width: 200 * u, height: (ph as number) * u, background: k === 1 ? '#fff' : k === 0 ? C.lilac : C.orange, border: `${6 * u}px solid #000`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: DISPLAY, fontSize: 80 * u, color: C.ink }}>{l as string}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

const BEATS: [number, string][] = [
  [0, 'Scan the room QR'],
  [50, 'Sign once · no gas, no MON'],
  [G.join, 'Join · 0.10 USDC ticket'],
  [G.join + 70, 'Your duck hatches'],
  [G.grid, 'Grid slot P5 · countdown'],
  [G.race, '1 block = 1 step for every duck'],
  [G.race + 100, 'Tap CHEER to push your duck'],
  [G.finish, 'Photo finish on the projector'],
  [G.result, 'Soulbound title · cannot be bought'],
]

function Beat() {
  const frame = useCurrentFrame()
  const portrait = usePortrait()
  let idx = 0
  BEATS.forEach(([at], i) => { if (frame >= at) idx = i })
  const [at, text] = BEATS[idx]
  const s = Math.min(1, (frame - at) / 10)
  return (
    <div style={{ opacity: s, transform: `translateY(${(1 - s) * 20}px)` }}>
      <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: portrait ? 28 : 26, color: C.lilac, letterSpacing: 3 }}>STEP {idx + 1} / {BEATS.length}</div>
      <Stroke size={portrait ? 70 : 64} color="#fff" style={{ lineHeight: 1.05 }}>{text}</Stroke>
    </div>
  )
}

export function Gameplay() {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()
  const portrait = usePortrait()
  const race = useMemo(() => makeRace(24, G.finish - G.race, 1, 5253, PLAYER, RACE_CHEERS, 1), [])
  const stageW = portrait ? width - 80 : 1180
  const stageH = Math.round((stageW * 9) / 16)
  const phoneW = portrait ? 500 : 470
  return (
    <Bg>
      <AnimLabel />
      <div style={{ position: 'absolute', left: portrait ? 40 : 640, top: portrait ? 120 : 100, border: '7px solid #000', borderRadius: 30, overflow: 'hidden', boxShadow: '0 14px 0 #000' }}>
        <StageScreen frame={frame} race={race} w={stageW} h={stageH} />
      </div>
      <div style={{ position: 'absolute', left: portrait ? 40 : 640, top: portrait ? 120 + stageH + 22 : 100 + stageH + 24 }}>
        <Pill bg={C.ink} fg={C.lilac} size={portrait ? 24 : 22}>PROJECTOR · /stage</Pill>
      </div>
      <div style={{ position: 'absolute', left: portrait ? 40 : 110, top: portrait ? 120 + stageH + 90 : 46 }}>
        <Phone width={phoneW}><PhoneScreen frame={frame} race={race} /></Phone>
      </div>
      <div style={{ position: 'absolute', left: portrait ? 580 : 640, right: portrait ? 40 : 110, top: portrait ? 120 + stageH + 150 : 100 + stageH + 90 }}>
        <Beat />
      </div>
      {portrait && (
        <div style={{ position: 'absolute', left: 580, right: 40, bottom: 70 }}>
          <Pill bg={C.duck} size={30} style={{ fontFamily: MONO }}>{URL}</Pill>
        </div>
      )}
    </Bg>
  )
}
