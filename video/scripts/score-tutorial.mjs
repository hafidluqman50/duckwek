// Score + SFX for the tutorial (plan 0025), in the story video's DuckWek palette (score-story.mjs, plan 0021 v1.3):
// the app's lobby theme as lo-fi under the setup, countdown stabs, the race theme at the app's own race tempo
// (eighth = 0.2 s, so every Monad block of 0.4 s lands on a beat), the app's fanfare at the result.
// Times come from cues.mjs `marks` (frames at 30 fps). Synthesized only, no samples.
export function scoreTutorial({ ctx, out, random, kit, marks }) {
  const F = (frame) => frame / 30
  const lowShelf = ctx.createBiquadFilter(); lowShelf.type = 'lowshelf'; lowShelf.frequency.value = 140; lowShelf.gain.value = 0
  const highShelf = ctx.createBiquadFilter(); highShelf.type = 'highshelf'; highShelf.frequency.value = 3200; highShelf.gain.value = -7
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 8000; lp.Q.value = 0.5
  lowShelf.connect(highShelf); highShelf.connect(lp); lp.connect(out)
  out = lowShelf
  const k = kit({ ctx, out, random })
  const { send, hiss, hat, clap, snare, crash } = k
  const kick = (t, l) => k.kick(t, l * 0.7)
  const bus = (gain, filter) => { const g = ctx.createGain(); g.gain.value = gain; if (!filter) { g.connect(out); return g } const f = ctx.createBiquadFilter(); f.type = filter.type; f.frequency.value = filter.freq; f.Q.value = filter.q || 0.7; g.connect(f); f.connect(out); return g }
  const main = bus(1)
  const lofi = bus(1, { type: 'lowpass', freq: 2400, q: 0.6 })
  const tone = (t, f, dur, lvl, { type = 'sine', dest = main, attack = 0.005, slideTo = 0, vib = 0, wobble = 0, verb = 0 } = {}) => {
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = type; o.frequency.setValueAtTime(f, t)
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
    if (vib || wobble) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = vib ? 6 : 0.7; lg.gain.value = f * (vib || wobble); l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05) }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(lvl, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g); g.connect(dest); if (verb) send(g, verb)
    o.start(t); o.stop(t + dur + 0.05)
  }
  const pop = (t) => { tone(t, 1100, 0.07, 0.3, { slideTo: 480 }); hiss(t, 0.02, 0.12, { from: 5000 }) }
  const coin = (t) => { tone(t, 988, 0.08, 0.1, { type: 'square' }); tone(t + 0.08, 1319, 0.4, 0.1, { type: 'square', verb: 0.3 }) }
  const chime = (t, notes, lvl = 0.09) => notes.forEach((n, i) => tone(t + i * 0.07, n, 0.6, lvl, { type: 'triangle', verb: 0.5 }))
  const honk = (t, f = 520) => { const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'square'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.8, t + 0.18); fl.type = 'bandpass'; fl.frequency.value = 1200; fl.Q.value = 2; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(fl); fl.connect(g); g.connect(main); o.start(t); o.stop(t + 0.25) }
  const whoosh = (t, dur = 0.4, lvl = 0.16) => hiss(t, dur, lvl, { type: 'bandpass', from: 300, to: 2500, q: 1.2, curve: 'swell' })

  // DuckWek themes (frontend/lib/sound.ts): lobby in C major; race transposed to A minor.
  const LOBBY_BASS = [131, 0, 98, 0, 110, 0, 87, 0]
  const LOBBY_MEL = [523, 0, 659, 784, 0, 659, 587, 0, 523, 0, 659, 880, 784, 0, 659, 0]
  const RACE_BASS = [82, 82, 98, 82, 110, 82, 123, 110].map((f) => f * Math.pow(2, 5 / 12))
  const RACE_MEL = [659, 784, 988, 784, 659, 784, 1175, 988, 659, 784, 988, 1319, 1175, 988, 784, 659].map((f) => f * Math.pow(2, -7 / 12))
  const CHORD = { 131: [262, 330, 392], 98: [196, 247, 294], 110: [220, 262, 330], 87: [175, 220, 262] }

  // ── Setup (0 → countdown): lo-fi lobby theme, swung, half-time drums; a little brighter once the player joins.
  const S = 0.25, CD = F(marks.countdown)
  for (let st = 0; st * S < CD - 0.05; st++) {
    const t = st * S + (st % 2 ? 0.045 : 0)
    const r = LOBBY_BASS[Math.floor((st % 8) / 2) * 2]
    const lift = t >= F(marks.player) ? 1 : 0.8
    if (st % 4 === 0) { CHORD[r].forEach((f, i) => tone(t + i * 0.015, f, S * 4.2, 0.055 * lift, { type: 'triangle', dest: lofi, attack: 0.02, wobble: 0.004, verb: 0.35 })); tone(t, r / 2, S * 3.6, 0.2, { dest: lofi, attack: 0.01 }); tone(t, r, S * 3.2, 0.1, { type: 'triangle', dest: lofi }) }
    const m = LOBBY_MEL[st % 16]
    if (m && st >= 8) tone(t, m / 2, S * 1.6, 0.13 * lift, { type: 'triangle', dest: lofi, attack: 0.012, wobble: 0.005, verb: 0.3 })
    if (st % 16 === 0 || st % 16 === 10) kick(t, 0.55)
    if (st % 16 === 8) snare(t + 0.02, 0.13)
    hat(t, st % 2 ? 0.012 : 0.02)
  }
  // ── Countdown: a stab and a pulse on each second, riser into GO.
  const beats = Math.max(1, Math.round((marks.race - marks.countdown) / 30))
  for (let i = 0; i < beats; i++) { const t = CD + i; tone(t, 440, 0.14, 0.09, { type: 'square' }); [220, 262, 330].forEach((f) => tone(t, f * Math.pow(2, i / 12), 0.45, 0.04, { type: 'sawtooth', verb: 0.3 })); kick(t, 0.6) }
  k.riser(CD, F(marks.race) - CD, 0.16)
  const GO = F(marks.race)
  kick(GO, 1); crash(GO, 0.25); tone(GO, 880, 0.45, 0.12, { type: 'square' }); tone(GO, 440, 0.45, 0.1, { type: 'triangle' })

  // ── Race: race theme at the app's tempo (eighth 0.2 s = half a block).
  const R = (marks.blockFrames || 6) / 30, PHOTO = F(marks.photo) // one block per eighth
  for (let st = 2; GO + st * R < PHOTO - 0.3; st++) {
    const t = GO + st * R
    tone(t, RACE_BASS[st % 8] / 2, R * 0.9, 0.22, { type: 'triangle' })
    tone(t, RACE_MEL[st % 16], R * 0.6, 0.1, { type: 'square', verb: 0.15 })
    if (st % 2 === 0) kick(t, 0.65)
    if (st % 4 === 2) clap(t, 0.14)
    hat(t, 0.018)
  }
  marks.cheers.forEach((frame, i) => { const t = F(frame); whoosh(t - 0.15, 0.25, 0.14); honk(t, 520 * (1 + (i % 2) * 0.12)) })
  k.revCymbal(PHOTO - 1, 1, 0.25)

  // ── Photo + result: shutter, held breath, the app's fanfare, outro tag.
  hiss(PHOTO, 0.05, 0.35, { from: 3500 }); hiss(PHOTO + 0.09, 0.07, 0.25, { from: 2500 }); tone(PHOTO + 0.02, 90, 0.5, 0.4, { slideTo: 40 })
  const RES = F(marks.result)
  crash(RES, 0.22); kick(RES, 0.9)
  ;[[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36], [784, 0.6], [1047, 0.72]].forEach(([fr, d]) => { const nd = d >= 0.7 ? 0.9 : 0.14; tone(RES + d, fr, nd, 0.11, { type: 'square', verb: 0.25 }); tone(RES + d, fr / 2, nd, 0.11, { type: 'triangle' }) })
  hiss(RES, 3, 0.05, { type: 'bandpass', from: 550, q: 0.7, attack: 0.4, release: 3 })
  const END = F(marks.end)
  for (let st = 0; RES + 1 + st * S < END - 0.3; st++) {
    const t = RES + 1 + st * S, fade = Math.max(0.05, Math.min(1, (END - 0.3 - t) / 1.5))
    const m = LOBBY_MEL[st % 16]
    if (m) tone(t, m / 2, S * 1.5, 0.1 * fade, { type: 'triangle', dest: lofi, verb: 0.3 })
    if (st % 4 === 0) tone(t, LOBBY_BASS[Math.floor((st % 8) / 2) * 2] / 2, S * 3.6, 0.18 * fade, { dest: lofi })
  }

  // ── UI SFX on the scripted taps and payments.
  marks.taps.forEach((frame) => pop(F(frame)))
  marks.coins.forEach((frame) => coin(F(frame)))
  chime(F(marks.sign), [523, 659, 784])
  ;[0, 0.2].forEach((d, i) => { const t = F(marks.hatch) + d; const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); const p = 1 + i * 0.08; o.type = 'sawtooth'; o.frequency.setValueAtTime(560 * p, t); o.frequency.exponentialRampToValueAtTime(300 * p, t + 0.16); fl.type = 'bandpass'; fl.frequency.setValueAtTime(1300 * p, t); fl.frequency.exponentialRampToValueAtTime(700 * p, t + 0.16); fl.Q.value = 4; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); o.connect(fl); fl.connect(g); g.connect(main); o.start(t); o.stop(t + 0.2) })
  chime(F(marks.equip), [1047, 1319, 1568], 0.06)
  whoosh(F(marks.hosted) - 0.2, 0.4); whoosh(F(marks.player) - 0.2, 0.4)
}
