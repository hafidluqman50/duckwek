import React, { useMemo } from 'react'
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame, useVideoConfig } from 'remotion'
import { C, DUCK_COLORS, URL, MONO } from '../theme'
import { Duck, Egg, MiniDuck } from '../duck'
import { Bg, Btn, Caption, Checker, ease, fade, Logo, mono, Pill, pop, Stroke, usePortrait } from '../ui'
import { MotoGrid, TrackView } from '../shared'
import { kali, merapi } from '../tracks'
import { makeRace } from '../race'

// 36 s = 1080 frames.
// 0 hero · 120 scan/sign/race · 300 block clock · 450 grid + race · 660 photo finish · 780 parts + host · 930 close

function Lane({ width, rows = 5, frame, rowH }: { width: number; rows?: number; frame: number; rowH: number }) {
  const lanes = [C.duck, C.teal, C.pink, C.white, C.lime].slice(0, rows)
  return (
    <div style={{ position: 'relative', width, padding: `${rowH * 0.2}px ${rowH * 0.7}px ${rowH * 0.2}px ${rowH * 0.25}px`, background: C.monad, border: '7px solid #000', borderRadius: 40, boxShadow: '0 14px 0 #000', overflow: 'hidden', boxSizing: 'border-box' }}>
      <Checker cell={rowH * 0.18} style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: rowH * 0.6, borderLeft: '6px solid #000' }} />
      {lanes.map((col, k) => {
        const x = ((frame * (2.2 + k * 0.35) + k * 140) % (width * 0.95)) - rowH
        return (
          <div key={k} style={{ position: 'relative', height: rowH, borderBottom: '4px dashed #1E1446' }}>
            <div style={{ position: 'absolute', left: Math.max(0, x), bottom: 4, transform: `translateY(${Math.sin((frame + k * 5) * 0.5) * 5}px)` }}>
              <MiniDuck color={col} width={rowH * 1.25} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Hero() {
  const frame = useCurrentFrame()
  const { fps, width } = useVideoConfig()
  const portrait = usePortrait()
  const words: [string, string][] = [['Every block,', C.white], ['every duck,', C.duck], ['one step.', C.white]]
  return (
    <Bg>
      <div style={{ position: 'absolute', left: portrait ? 64 : 110, top: portrait ? 150 : 150, display: 'flex', flexDirection: 'column', gap: 10, width: portrait ? width - 128 : 820 }}>
        <div style={{ opacity: fade(frame, 0, 10) }}><Pill bg={C.monad} fg={C.white} size={portrait ? 30 : 28}>LIVE ON MONAD MAINNET</Pill></div>
        {words.map(([t, col], k) => {
          const s = pop(frame, fps, 6 + k * 10, 11)
          return <div key={t} style={{ opacity: Math.min(1, s * 1.4), transform: `translateY(${(1 - s) * 40}px)` }}><Stroke size={portrait ? 128 : 124} color={col}>{t}</Stroke></div>
        })}
        <div style={{ marginTop: 18, opacity: fade(frame, 40, 55), fontSize: portrait ? 40 : 34, fontWeight: 800, color: C.lilac, lineHeight: 1.35 }}>Live duck racing for the whole room.</div>
      </div>
      <div style={{ position: 'absolute', left: portrait ? 64 : 1010, top: portrait ? 1000 : 230, transform: `scale(${pop(frame, fps, 20, 12)})`, transformOrigin: 'left top' }}>
        <Lane width={portrait ? width - 128 : 820} frame={frame} rowH={portrait ? 128 : 112} />
      </div>
    </Bg>
  )
}

function StepCard({ n, title, body, bg, at, children }: { n: number; title: string; body: string; bg: string; at: number; children: React.ReactNode }) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const portrait = usePortrait()
  const s = pop(frame, fps, at, 12)
  return (
    <div style={{ background: bg, color: C.ink, border: '6px solid #000', borderRadius: 36, boxShadow: '0 12px 0 #000', padding: portrait ? 30 : 30, display: 'flex', flexDirection: 'column', gap: 16, transform: `translateY(${(1 - s) * 120}px) scale(${0.9 + s * 0.1})`, opacity: Math.min(1, s * 1.5), flex: 1 }}>
      <div style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
        <div style={{ width: 70, height: 70, borderRadius: '50%', border: '5px solid #000', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Lilita One'", fontSize: 40 }}>{n}</div>
        <div style={{ fontFamily: "'Lilita One'", fontSize: portrait ? 56 : 50 }}>{title}</div>
      </div>
      <div style={{ fontSize: portrait ? 32 : 28, fontWeight: 800, lineHeight: 1.3 }}>{body}</div>
      <div style={{ position: 'relative', height: portrait ? 120 : 130, background: '#fff', border: '5px solid #000', borderRadius: 22, overflow: 'hidden' }}>{children}</div>
    </div>
  )
}

function Steps() {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const portrait = usePortrait()
  const check = pop(frame, fps, 34, 9)
  const crack = fade(frame, 88, 96)
  const wob = frame > 70 && frame < 96 ? Math.sin((frame - 70) * 0.9) * 10 : 0
  const run = ease(frame, 130, 175, 0, 1)
  return (
    <Bg color={C.surface}>
      <div style={{ position: 'absolute', left: portrait ? 60 : 110, top: portrait ? 110 : 70 }}>
        <div style={{ ...mono(portrait ? 30 : 26), letterSpacing: 6 }}>HOW IT WORKS</div>
        <Stroke size={portrait ? 110 : 96} color={C.duck}>Scan. Hatch. Race.</Stroke>
      </div>
      <div style={{ position: 'absolute', left: portrait ? 60 : 110, right: portrait ? 60 : 110, top: portrait ? 360 : 290, display: 'flex', flexDirection: portrait ? 'column' : 'row', gap: portrait ? 36 : 34 }}>
        <StepCard n={1} title="Scan the QR" body="Sign once. Gas on us." bg="#fff" at={0}>
          <div style={{ position: 'absolute', left: 30, top: 22, width: 70, height: 70, border: '5px solid #000', borderRadius: 10, background: 'repeating-conic-gradient(#1E1446 0 25%, #fff 0 50%) 0 0 / 20px 20px', transform: `scale(${1 + Math.sin(frame * 0.3) * 0.05})` }} />
          <div style={{ position: 'absolute', left: 130, right: 110, top: 58, borderTop: '5px dashed #1E1446' }} />
          <div style={{ position: 'absolute', right: 30, top: 24, width: 66, height: 66, borderRadius: '50%', border: '5px solid #000', background: C.lime, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40, fontWeight: 900, transform: `scale(${check})` }}>✓</div>
        </StepCard>
        <StepCard n={2} title="Hatch your duck" body="One duck per wallet." bg={C.duck} at={50}>
          <div style={{ position: 'absolute', left: '50%', bottom: 8, marginLeft: -40, transform: `rotate(${wob}deg)`, transformOrigin: '50% 95%' }}>
            <Egg width={80} crack={crack} split={fade(frame, 100, 112)} />
          </div>
          <div style={{ position: 'absolute', left: '50%', bottom: 10, marginLeft: -62, transform: `scale(${pop(frame, fps, 104, 8)})` }}><Duck width={124} /></div>
        </StepCard>
        <StepCard n={3} title="Race the room" body="0.10 USDC ticket. Tap CHEER." bg={C.monad} at={100}>
          <div style={{ position: 'absolute', inset: 0, background: C.ink }} />
          <div style={{ position: 'absolute', left: 16, right: 50, bottom: 22, borderTop: '5px dashed #C9B8FF' }} />
          <Checker cell={14} style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 36 }} />
          <div style={{ position: 'absolute', left: `calc(${run * 78}% + 10px)`, bottom: 18 }}><MiniDuck color={C.duck} width={84} /></div>
        </StepCard>
      </div>
      <Caption text="Players never hold MON. Gas is on us." at={120} until={178} />
    </Bg>
  )
}

function BlockClock() {
  const frame = useCurrentFrame()
  const { width } = useVideoConfig()
  const portrait = usePortrait()
  const n = Math.min(6, Math.floor(frame / 18) + 1)
  const labels = ['start', 'tick', 'tick', 'cheer', 'tick', 'tick']
  const cardW = portrait ? 150 : 200
  return (
    <Bg dots>
      <div style={{ position: 'absolute', left: portrait ? 60 : 110, top: portrait ? 140 : 90 }}>
        <div style={{ ...mono(portrait ? 30 : 26), letterSpacing: 6 }}>ON-CHAIN, REPLAYABLE</div>
        <Stroke size={portrait ? 118 : 110}>1 block = 1 step</Stroke>
      </div>
      <div style={{ position: 'absolute', left: portrait ? 60 : 110, top: portrait ? 470 : 330, display: 'flex', gap: portrait ? 14 : 24 }}>
        {labels.map((l, k) => {
          const x = ease(frame, k * 18, k * 18 + 12, 300, 0)
          return (
            <div key={k} style={{ width: cardW, padding: 16, background: l === 'cheer' ? C.duck : '#fff', color: C.ink, border: '5px solid #000', borderRadius: 22, boxShadow: '0 8px 0 #000', transform: `translateX(${x}px)`, opacity: k < n ? 1 : 0 }}>
              <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: 2 }}>BLOCK</div>
              <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: portrait ? 26 : 30 }}>+{k + 1}</div>
              <div style={{ fontSize: 22, fontWeight: 800 }}>{l}</div>
            </div>
          )
        })}
      </div>
      <div style={{ position: 'absolute', left: portrait ? 60 : 110, right: portrait ? 60 : 110, top: portrait ? 760 : 560, height: portrait ? 560 : 300 }}>
        {(portrait ? [0, 1, 2, 3, 4] : [0, 1, 2, 3]).map((k) => (
          <div key={k} style={{ position: 'relative', height: portrait ? 110 : 72, borderBottom: '4px dashed #3A2E70' }}>
            <div style={{ position: 'absolute', bottom: 4, left: 20 + ((k * 61) % 120) + (n - 1 + Math.min(1, (frame % 18) / 7)) * (portrait ? 110 : 170) * (0.85 + (k % 3) * 0.08) }}>
              <MiniDuck color={DUCK_COLORS[k * 2]} width={portrait ? 96 : 80} />
            </div>
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: portrait ? 0 : 110, right: portrait ? 0 : undefined, top: portrait ? undefined : 500, bottom: portrait ? 330 : undefined, textAlign: portrait ? 'center' : 'left', ...mono(portrait ? 34 : 30) }}>step = block.number − startBlock</div>
      <Caption text="The seed, the field and the cheers are on chain. Anyone can replay the race." at={70} until={148} bottom={portrait ? 150 : 50} />
    </Bg>
  )
}

function GridAndRace({ race }: { race: ReturnType<typeof makeRace> }) {
  const frame = useCurrentFrame()
  const { fps, width, height } = useVideoConfig()
  const portrait = usePortrait()
  const gridPhase = frame < 100
  const cam = interpolate(frame, [5, 45, 70, 95], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const count = 3 - Math.floor(Math.max(0, frame - 70) / 10)
  const rf = frame - 100
  const tw = portrait ? width - 80 : width - 160
  const th = portrait ? tw * 0.75 : height - 230
  const cheerAt = [40, 70]
  return (
    <Bg color={C.surface}>
      {gridPhase ? (
        <>
          <div style={{ position: 'absolute', left: portrait ? 50 : 80, top: portrait ? 170 : 60 }}>
            <div style={{ ...mono(portrait ? 30 : 26), letterSpacing: 4 }}>MERAPI RING · STARTING GRID</div>
            <Stroke size={portrait ? 104 : 92} color={C.duck}>Up to 200 ducks</Stroke>
          </div>
          <div style={{ position: 'absolute', left: portrait ? 40 : 80, top: portrait ? 470 : 260 }}>
            <MotoGrid count={60} width={portrait ? width - 80 : width - 160} height={portrait ? 900 : 680} camera={cam} highlight={4} labels={{ 0: 'P1', 4: 'P5 · You' }} />
          </div>
          {frame >= 70 && (
            <div style={{ position: 'absolute', right: portrait ? 60 : 110, top: portrait ? 1450 : 70, width: 200, height: 200, borderRadius: '50%', background: C.duck, color: C.ink, border: '8px solid #000', boxShadow: '0 12px 0 #000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Lilita One'", fontSize: 130, transform: `scale(${0.8 + 0.2 * pop((frame - 70) % 10, fps, 0, 9)})` }}>{count > 0 ? count : 'GO'}</div>
          )}
        </>
      ) : (
        <>
          <div style={{ position: 'absolute', left: portrait ? 40 : 80, top: portrait ? 330 : 150, border: '8px solid #000', borderRadius: 44, overflow: 'hidden', boxShadow: '0 16px 0 #000' }}>
            <TrackView track={merapi} race={race} f={rf * 1.8} player={4} boost={cheerAt.some((c) => rf >= c && rf < c + 24) ? 1 : 0} width={tw} height={th} />
          </div>
          <div style={{ position: 'absolute', left: portrait ? 50 : 110, top: portrait ? 140 : 40, display: 'flex', gap: 20, alignItems: 'center' }}>
            <Pill bg={C.ink} fg={C.duck} size={portrait ? 42 : 38}>LAP {Math.min(2, Math.floor((race.progress[Math.min(race.frames - 1, Math.floor(rf * 1.8))][race.rank[Math.min(race.frames - 1, Math.floor(rf * 1.8))].indexOf(1)])) + 1)} / 2</Pill>
            <Pill bg="#fff" size={portrait ? 34 : 30}>YOU · P{race.rank[Math.min(race.frames - 1, Math.floor(rf * 1.8))][4]}</Pill>
          </div>
          {cheerAt.map((c) => rf >= c && rf < c + 22 && (
            <div key={c} style={{ position: 'absolute', right: portrait ? 70 : 140, bottom: portrait ? 330 : 120, transform: `scale(${pop(rf, fps, c, 8)}) rotate(-6deg)` }}><Btn h={portrait ? 130 : 110} size={portrait ? 64 : 54}>CHEER!</Btn></div>
          ))}
        </>
      )}
    </Bg>
  )
}

function PhotoFinish() {
  const frame = useCurrentFrame()
  const { fps, width, height } = useVideoConfig()
  const portrait = usePortrait()
  const slow = ease(frame, 0, 70, 0, 1)
  const flash = frame >= 52 && frame < 60 ? 1 - (frame - 52) / 8 : 0
  const podium = frame >= 64
  return (
    <Bg color={C.monad}>
      {!podium ? (
        <>
          <Stroke size={portrait ? 120 : 110} color={C.duck} shadow={`0 10px 0 ${C.ink}`} style={{ position: 'absolute', left: portrait ? 60 : 110, top: portrait ? 160 : 60 }}>PHOTO FINISH</Stroke>
          <Checker cell={30} style={{ position: 'absolute', left: width * 0.62, top: 0, bottom: 0, width: 60, borderLeft: '6px solid #000', borderRight: '6px solid #000' }} />
          {[0, 1, 2].map((k) => (
            <div key={k} style={{ position: 'absolute', left: width * (0.18 + slow * 0.44) - k * (portrait ? 40 : 70) * (1 - slow * 0.3) + (k === 0 ? 10 : 0), top: height * (portrait ? 0.38 : 0.3) + k * (portrait ? 260 : 220) }}>
              <Duck width={portrait ? 300 : 280} color={[C.duck, C.teal, C.pink][k]} part={k === 0 ? 'wings' : null} flapDeg={Math.sin(frame * 0.4) * 10} />
            </div>
          ))}
        </>
      ) : (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 40 }}>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            {[[C.teal, 200, '2', 150], [C.duck, 280, '1', 230], [C.pink, 180, '3', 110]].map(([col, w, label, h], k) => (
              <div key={k} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `translateY(${(1 - pop(frame, fps, 64 + k * 4, 10)) * 300}px)` }}>
                <MiniDuck color={col as string} width={(w as number) * (portrait ? 0.9 : 0.8)} />
                <div style={{ width: portrait ? 230 : 220, height: h as number, background: k === 1 ? '#fff' : k === 0 ? C.lilac : C.orange, border: '7px solid #000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Lilita One'", fontSize: 90, color: C.ink }}>{label as string}</div>
              </div>
            ))}
          </div>
          <div style={{ transform: `scale(${pop(frame, fps, 80, 9)})` }}><Pill bg={C.ink} fg="#fff" size={portrait ? 40 : 38}>TITLE · SOULBOUND · CANNOT BE BOUGHT</Pill></div>
        </div>
      )}
      <AbsoluteFill style={{ background: '#fff', opacity: flash }} />
    </Bg>
  )
}

const PARTS = [
  { name: 'Layangan Wings', stat: 'Wings · Speed +2', bg: C.sky, part: 'wings' as const },
  { name: 'Turbo Tail', stat: 'Tail · Speed +1 · Weight +1', bg: C.pink, part: 'tail' as const },
  { name: 'Iron Bill', stat: 'Bill · Boost +2', bg: C.lime, part: 'bill' as const },
]

function PartsHost() {
  const frame = useCurrentFrame()
  const { fps, width } = useVideoConfig()
  const portrait = usePortrait()
  const host = frame >= 80
  return (
    <Bg>
      {!host ? (
        <>
          <div style={{ position: 'absolute', left: portrait ? 60 : 110, top: portrait ? 140 : 70 }}>
            <div style={{ ...mono(portrait ? 30 : 26), letterSpacing: 6 }}>GARAGE</div>
            <Stroke size={portrait ? 112 : 100} color={C.duck}>Tune your duck.</Stroke>
          </div>
          <div style={{ position: 'absolute', left: portrait ? 60 : 110, right: portrait ? 60 : 110, top: portrait ? 420 : 300, display: 'flex', flexDirection: portrait ? 'column' : 'row', gap: 30 }}>
            {PARTS.map((p, k) => {
              const s = pop(frame, fps, k * 8, 11)
              return (
                <div key={p.name} style={{ flex: 1, background: '#fff', color: C.ink, border: '6px solid #000', borderRadius: 32, boxShadow: '0 12px 0 #000', padding: 22, display: 'flex', flexDirection: portrait ? 'row' : 'column', gap: 18, alignItems: portrait ? 'center' : 'stretch', transform: `scale(${s})` }}>
                  <div style={{ height: portrait ? 190 : 230, width: portrait ? 260 : 'auto', flex: 'none', background: p.bg, border: '5px solid #000', borderRadius: 24, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Duck width={portrait ? 200 : 230} part={p.part} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontFamily: "'Lilita One'", fontSize: portrait ? 50 : 46 }}>{p.name}</div>
                    <div style={{ fontSize: portrait ? 28 : 26, fontWeight: 800, color: C.violet }}>{p.stat}</div>
                    <Pill bg={C.duck} size={26} style={{ alignSelf: 'flex-start' }}>1 USDC license</Pill>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      ) : (
        <>
          <div style={{ position: 'absolute', left: portrait ? 60 : 110, top: portrait ? 140 : 70 }}>
            <div style={{ ...mono(portrait ? 30 : 26), letterSpacing: 6 }}>FOR HOSTS</div>
            <Stroke size={portrait ? 108 : 100}>Rent a track. 1 USDC.</Stroke>
          </div>
          <div style={{ position: 'absolute', left: portrait ? 60 : 110, right: portrait ? 60 : 110, top: portrait ? 430 : 300, display: 'flex', flexDirection: portrait ? 'column' : 'row', gap: 34 }}>
            {[kali, merapi].map((t, k) => (
              <div key={t.name} style={{ flex: 1, background: '#fff', color: C.ink, border: '6px solid #000', borderRadius: 32, boxShadow: '0 12px 0 #000', padding: 22, transform: `scale(${pop(frame, fps, 80 + k * 8, 11)})` }}>
                <div style={{ border: '5px solid #000', borderRadius: 22, overflow: 'hidden' }}>
                  <TrackView track={t} f={frame} width={portrait ? width - 220 : 780} height={portrait ? 400 : 380} bg={k ? C.teal : C.monad} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
                  <div style={{ fontFamily: "'Lilita One'", fontSize: 48 }}>{t.name}</div>
                  <Pill bg={C.duck} size={26}>1 USDC rent</Pill>
                </div>
              </div>
            ))}
          </div>
          <Caption text="Put the race on the projector. Up to 200 slots." at={96} until={148} />
        </>
      )}
    </Bg>
  )
}

function Close() {
  const frame = useCurrentFrame()
  const { fps, width } = useVideoConfig()
  const portrait = usePortrait()
  return (
    <Bg color={C.duck}>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: portrait ? 50 : 34, color: C.ink, textAlign: 'center' }}>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center', maxWidth: portrait ? 900 : 1600, transform: `scale(${pop(frame, fps, 0, 11)})` }}>
          <Pill bg="#fff" size={portrait ? 38 : 36}>USDC only</Pill>
          <Pill bg="#fff" size={portrait ? 38 : 36}>Gas on us</Pill>
          <Pill bg={C.coral} size={portrait ? 38 : 36}>No prize pool</Pill>
        </div>
        <div style={{ transform: `scale(${pop(frame, fps, 10, 9)})` }}><Stroke size={portrait ? 150 : 150} color="#fff" stroke={12}>Your duck<br />is waiting.</Stroke></div>
        <div style={{ transform: `scale(${pop(frame, fps, 24, 10)})` }}><Pill bg={C.ink} fg="#fff" size={portrait ? 36 : 34}>LIVE ON MONAD MAINNET</Pill></div>
        <div style={{ transform: `scale(${pop(frame, fps, 34, 10)})` }}><Btn bg={C.ink} fg={C.duck} h={portrait ? 130 : 120} size={portrait ? 60 : 56}>Play at {URL}</Btn></div>
      </div>
      <div style={{ position: 'absolute', left: 50, top: 50 }}><Logo size={portrait ? 80 : 72} /></div>
      {[0, 1, 2].map((k) => (
        <div key={k} style={{ position: 'absolute', left: width * (0.12 + k * 0.33), bottom: portrait ? 80 : 30, transform: `translateY(${Math.sin((frame + k * 7) * 0.3) * 8}px)` }}><MiniDuck color={[C.teal, '#fff', C.pink][k]} width={portrait ? 120 : 100} /></div>
      ))}
    </Bg>
  )
}

export function Launch() {
  const race = useMemo(() => makeRace(18, 216, 2, 1129, 4, [72, 126], 1), [])
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={120}><Hero /></Sequence>
      <Sequence from={120} durationInFrames={180}><Steps /></Sequence>
      <Sequence from={300} durationInFrames={150}><BlockClock /></Sequence>
      <Sequence from={450} durationInFrames={210}><GridAndRace race={race} /></Sequence>
      <Sequence from={660} durationInFrames={120}><PhotoFinish /></Sequence>
      <Sequence from={780} durationInFrames={150}><PartsHost /></Sequence>
      <Sequence from={930} durationInFrames={150}><Close /></Sequence>
    </AbsoluteFill>
  )
}
