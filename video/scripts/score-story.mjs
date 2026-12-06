// Score + SFX for the story video (plan 0021 §3.3, v1.3). One continuous piece in DuckWek's own musical language:
// the app's lobby and race themes and its square/triangle timbres (frontend/lib/sound.ts, as ported in
// render-sfx.mjs), on ONE grid for the whole video (eighth-note step 0.25 s = 120 BPM) and one key family
// (C major / A minor), so tempo, notes and continuity hold from start to end. Synthesized only, no samples.
//   0–9 s   lo-fi version of the lobby theme (half-time, swung, soft keys, low-passed, tape wobble); the TV plays the
//           race theme muffled on top while the heroes battle.
//   9–12 s  lobby theme on a music box ("one day…").
//  12–18 s  lobby theme full band in the app timbre (training); comic stop on the fall (13.0–13.5).
//  19–25 s  race theme in the app timbre (the DuckWek race); impact at 18.87, CHEER at 22.87 / 23.0.
//  25 s     photo finish stop; 26.33 s the app's own fanfare; 28 s lobby theme tag to the end.
export function scoreStory({ ctx, out, random, kit }) {
  // Warm master EQ (owner: v1 was "terlalu treble").
  const lowShelf = ctx.createBiquadFilter(); lowShelf.type = 'lowshelf'; lowShelf.frequency.value = 140; lowShelf.gain.value = 0
  const highShelf = ctx.createBiquadFilter(); highShelf.type = 'highshelf'; highShelf.frequency.value = 3200; highShelf.gain.value = -7
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 8000; lp.Q.value = 0.5
  lowShelf.connect(highShelf); highShelf.connect(lp); lp.connect(out)
  out = lowShelf
  const k = kit({ ctx, out, random })
  const { send, hiss, hat, clap, snare, crash } = k
  const kick = (t, l) => k.kick(t, l * 0.7) // keep the low end from swallowing the melody
  const rate = ctx.sampleRate

  const bus = (gain, filter) => {
    const g = ctx.createGain(); g.gain.value = gain
    if (!filter) { g.connect(out); return g }
    const f = ctx.createBiquadFilter(); f.type = filter.type; f.frequency.value = filter.freq; f.Q.value = filter.q || 0.7
    g.connect(f); f.connect(out); return g
  }
  const main = bus(1)
  const lofi = bus(1, { type: 'lowpass', freq: 2400, q: 0.6 }) // lo-fi: dark, soft
  const tv = bus(0.9, { type: 'bandpass', freq: 1300, q: 0.8 }) // through the TV speaker

  const tone = (t, f, dur, lvl, { type = 'sine', dest = main, attack = 0.005, slideTo = 0, vib = 0, wobble = 0, verb = 0 } = {}) => {
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = type; o.frequency.setValueAtTime(f, t)
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
    if (vib || wobble) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = vib ? 6 : 0.7; lg.gain.value = f * (vib || wobble); l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05) }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(lvl, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g); g.connect(dest); if (verb) send(g, verb)
    o.start(t); o.stop(t + dur + 0.05)
  }
  const whoosh = (t, dur = 0.4, lvl = 0.2) => hiss(t, dur, lvl * 0.8, { type: 'bandpass', from: 300, to: 2500, q: 1.2, curve: 'swell' })
  const engine = (t, dur, f0, f1, lvl, dest) => { const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + dur); fl.type = 'lowpass'; fl.frequency.value = 900; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(lvl, t + 0.08); g.gain.setValueAtTime(lvl, t + dur - 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(fl); fl.connect(g); g.connect(dest); o.start(t); o.stop(t + dur) }
  const crowd = (t, dur, lvl) => hiss(t, dur, lvl, { type: 'bandpass', from: 550, q: 0.7, attack: 0.4, release: dur })
  const honk = (t, f = 520) => { const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'square'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.8, t + 0.18); fl.type = 'bandpass'; fl.frequency.value = 1200; fl.Q.value = 2; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(fl); fl.connect(g); g.connect(main); o.start(t); o.stop(t + 0.25) }
  const boing = (t) => { tone(t, 420, 0.5, 0.3, { slideTo: 140, vib: 0.08 }); tone(t, 110, 0.25, 0.4, { slideTo: 50 }) }
  const musicBox = (t, f, lvl = 0.1) => { tone(t, f, 1.0, lvl, { verb: 0.5 }); tone(t, f * 2, 0.4, lvl * 0.1) }

  // ── DuckWek themes (frontend/lib/sound.ts): lobby in C major, race transposed down a fifth to A minor.
  const S = 0.25 // one step (eighth note) everywhere
  const LOBBY_BASS = [131, 0, 98, 0, 110, 0, 87, 0]
  const LOBBY_MEL = [523, 0, 659, 784, 0, 659, 587, 0, 523, 0, 659, 880, 784, 0, 659, 0]
  const fifthDown = (f) => f * Math.pow(2, -7 / 12)
  const RACE_BASS = [82, 82, 98, 82, 110, 82, 123, 110].map((f) => f * Math.pow(2, 5 / 12)) // E → A
  const RACE_MEL = [659, 784, 988, 784, 659, 784, 1175, 988, 659, 784, 988, 1319, 1175, 988, 784, 659].map(fifthDown)
  const CHORD = { 131: [262, 330, 392], 98: [196, 247, 294], 110: [220, 262, 330], 87: [175, 220, 262] } // C G Am F
  const rootAt = (step) => LOBBY_BASS[Math.floor((step % 8) / 2) * 2]

  // ── 0–9 s: lo-fi lobby theme (steps 0–35), swung, half-time drums; TV race theme muffled from 4 s.
  for (let st = 0; st < 36; st++) {
    const t = st * S + (st % 2 ? 0.045 : 0) // swing
    const r = rootAt(st)
    if (st % 4 === 0) CHORD[r].forEach((f, i) => tone(t + i * 0.015, f, S * 4.2, 0.06, { type: 'triangle', dest: lofi, attack: 0.02, wobble: 0.004, verb: 0.35 }))
    if (st % 4 === 0) { tone(t, r / 2, S * 3.6, 0.2, { dest: lofi, attack: 0.01 }); tone(t, r, S * 3.2, 0.12, { type: 'triangle', dest: lofi }) }
    const m = LOBBY_MEL[st % 16]
    if (m && st >= 4) tone(t, m / 2, S * 1.6, 0.15, { type: 'triangle', dest: lofi, attack: 0.012, wobble: 0.005, verb: 0.3 })
    if (st % 16 === 0 || st % 16 === 10) kick(t, 0.55)
    if (st % 16 === 8) snare(t + 0.02, 0.14)
    if (st % 2 === 0) hat(t, 0.02); else hat(t, 0.012)
  }
  crowd(0, 4, 0.012); engine(0.6, 1.4, 160, 240, 0.02, tv); engine(2.3, 1.5, 170, 250, 0.02, tv)
  // TV duel: the broadcast plays the race theme (muffled) over the lo-fi, plus engines, overtakes, crowd.
  for (let st = 16; st < 36; st++) {
    const t = st * S
    tone(t, RACE_MEL[st % 16], S * 0.6, 0.08, { type: 'square', dest: tv })
    if (st % 2 === 0) tone(t, RACE_BASS[(st / 2) % 8], S * 0.9, 0.08, { type: 'triangle', dest: tv })
  }
  crowd(4, 5.2, 0.035)
  engine(4.0, 2.4, 180, 260, 0.05, main); engine(4.3, 2.2, 200, 280, 0.04, main)
  whoosh(6.1, 0.45, 0.26); engine(6.3, 1.4, 240, 340, 0.06, main) // Red passes (6.33 s)
  whoosh(7.45, 0.45, 0.28); engine(7.6, 1.4, 250, 360, 0.07, main); crash(7.67, 0.15) // Blue retakes (7.67 s)
  crowd(7.6, 1.6, 0.07)

  // ── 9–12 s: lobby theme on a music box (steps 36–47), held C under it.
  for (let st = 36; st < 48; st++) { const m = LOBBY_MEL[st % 16]; if (m) musicBox(st * S, m, 0.09) }
  tone(9, 131 / 2, 3, 0.18, { attack: 0.05 }); CHORD[131].forEach((f) => tone(9, f, 3, 0.03, { type: 'triangle', attack: 0.2, verb: 0.4 }))
  ;[9.4, 9.7, 10.0].forEach((t, i) => tone(t, 1568 * (1 + i * 0.25), 0.3, 0.04, { type: 'triangle', verb: 0.6 }))

  // ── 12–18 s: lobby theme full band, app timbre (steps 48–71). Comic stop on the fall.
  for (let st = 48; st < 72; st++) {
    const t = st * S
    if (t >= 13.0 && t < 13.5) continue
    const r = rootAt(st), b = LOBBY_BASS[st % 8], m = LOBBY_MEL[st % 16]
    if (b) tone(t, b / 2, S * 0.9, 0.24, { type: 'triangle' })
    if (!b) tone(t, r, S * 0.5, 0.12, { type: 'triangle' })
    if (m) tone(t, m, S * 0.7, t >= 14 ? 0.12 : 0.1, { type: 'square', verb: 0.15 })
    if (m && t >= 14) tone(t, m / 2, S * 0.7, 0.05, { type: 'square' })
    if (st % 2 === 0) kick(t, 0.6)
    if (st % 4 === 2) { snare(t, 0.18); clap(t, 0.1) }
    hat(t + S / 2, t >= 16 ? 0.03 : 0.02)
  }
  boing(13.0); hiss(13.05, 0.12, 0.3, { type: 'lowpass', from: 600 })
  ;[13.25, 13.35, 13.45].forEach((t, i) => tone(t, 1319 + i * 175, 0.12, 0.04, { type: 'triangle' }))
  tone(14, 784, 0.06, 0.15, { type: 'square' }); tone(14.25, 300, 0.55, 0.12, { slideTo: 1200, vib: 0.012 }) // get up: slide whistle
  tone(16, 784, 0.06, 0.15, { type: 'square' }); whoosh(16.2, 0.5, 0.18); whoosh(17.1, 0.5, 0.2)
  k.riser(17, 1.87, 0.16)

  // ── 18–19 s dive into the TV, impact at 18.87; 19–25 s race theme in the app timbre (steps 76–99).
  hiss(18, 0.87, 0.22, { type: 'bandpass', from: 200, to: 3000, q: 1.2, curve: 'swell' })
  const GO = 18.87
  kick(GO, 1); crash(GO, 0.28); tone(GO, 880, 0.45, 0.12, { type: 'square' }); tone(GO, 440, 0.45, 0.1, { type: 'triangle' }) // app "go"
  for (let st = 76; st < 100; st++) {
    const t = st * S
    tone(t, RACE_BASS[st % 8] / 2, S * 0.9, 0.24, { type: 'triangle' })
    tone(t, RACE_MEL[st % 16], S * 0.6, 0.11, { type: 'square', verb: 0.15 })
    if (st % 2 === 0) kick(t, 0.7)
    if (st % 4 === 2) clap(t, 0.16)
    hat(t, 0.02); hat(t + S / 2, 0.015)
  }
  ;[22.87, 23.0].forEach((t, i) => { whoosh(t - 0.2, 0.3, 0.18); honk(t, 520 * (1 + i * 0.12)) })
  crowd(23, 2, 0.04)
  hiss(24.2, 0.8, 0.16, { type: 'bandpass', from: 200, to: 3000, q: 1.2, curve: 'swell' })

  // ── 25 s photo finish: stop, shutter, heartbeats; 26.33 s the app's fanfare; crowd.
  hiss(25, 0.05, 0.35, { from: 3500 }); hiss(25.09, 0.07, 0.25, { from: 2500 })
  tone(25.02, 90, 0.5, 0.45, { slideTo: 40 })
  ;[25.5, 26.0].forEach((t) => tone(t, 70, 0.22, 0.3, { slideTo: 40 }))
  const WIN = 26.33
  crash(WIN, 0.25); kick(WIN, 0.9)
  ;[[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36], [784, 0.6], [1047, 0.72]].forEach(([fr, d]) => { const nd = d >= 0.7 ? 0.9 : 0.14; tone(WIN + d, fr, nd, 0.12, { type: 'square', verb: 0.25 }); tone(WIN + d, fr / 2, nd, 0.12, { type: 'triangle' }) })
  crowd(WIN, 1.8, 0.06)

  // ── 28–30 s: lobby theme tag (steps 112–119) on soft keys + music box, final C.
  kick(28, 0.7)
  tone(28, 131 / 2, 2, 0.28, { attack: 0.01 }); CHORD[131].forEach((f) => tone(28, f, 2, 0.04, { type: 'triangle', verb: 0.4 }))
  for (let st = 112; st < 120; st++) { const m = LOBBY_MEL[st % 16]; if (m) { musicBox(st * S, m, 0.08); tone(st * S, m / 2, S * 1.5, 0.06, { type: 'triangle', dest: lofi }) } }
  honk(29.6, 620)
}
