// Original score + designed SFX for the gameplay video (plan 0019 §3.7). Replaces the game SFX for this video.
// 120 BPM; the capture's screens fall on beats: hatch 11 s, lobby 15 s, countdown 18 s, race 23 s, photo 39 s,
// result 42 s (src/real/script.ts T). Taps and CHEERs below are the frames the finger presses in GameplayReal.tsx.
export function scoreGameplay({ ctx, out, random, kit }) {
  const k = kit({ ctx, out, random })
  const { N, B, osc, hiss, hat, clap, snare, crash, riser, revCymbal, braam, wek } = k
  // Sub-heavy hits carry peak but little loudness; keep them lower so the mix reads loud without clipping.
  const SUB = 0.5
  const kick = (t, l) => k.kick(t, l * SUB), heart = (t, l) => k.heart(t, l * SUB), boom = (t, l = 1) => k.boom(t, l * SUB)
  const F = (frame) => frame / 30
  const C = { C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98, A2: 110, C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196, A3: 220, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5 }

  // ── designed SFX
  const pop = (t, lvl = 0.35) => { osc('sine', 1100, t, 0.07, lvl, { slideTo: 480 }); hiss(t, 0.02, lvl * 0.5, { from: 5000 }) }
  const whoosh = (t, dur = 0.35, lvl = 0.2) => hiss(t, dur, lvl, { type: 'bandpass', from: 500, to: 6000, q: 1.4, curve: 'swell' })
  const chime = (t, notes, lvl = 0.12, gap = 0.07) => notes.forEach((n, i) => osc('triangle', n, t + i * gap, 0.6, lvl, { verbAmt: 0.5 }))
  const coin = (t) => { osc('square', C.B4 * 2, t, 0.08, 0.1); osc('square', C.E5 * 2, t + 0.08, 0.45, 0.1, { verbAmt: 0.4 }); hiss(t + 0.05, 0.6, 0.06, { from: 9000, verbAmt: 0.5 }) }
  const crack = (t) => { [0, 0.05, 0.09, 0.16].forEach((d, i) => hiss(t + d, 0.04, 0.35 - i * 0.05, { from: 2500 + i * 800 })); osc('triangle', 300, t, 0.08, 0.2, { slideTo: 120 }) }
  const bubble = (t, lvl = 0.18) => osc('sine', 320, t, 0.12, lvl, { slideTo: 1100 })
  const shutter = (t) => { hiss(t, 0.05, 0.45, { from: 3500 }); hiss(t + 0.09, 0.07, 0.35, { from: 2500 }) }
  const thump = (t, lvl = 0.9) => osc('sine', 90, t, 0.5, lvl * SUB, { slideTo: 38 })
  const stab = (t, notes, lvl = 0.07, dur = 0.5) => notes.forEach((n) => [-12, 0, 12].forEach((dt) => osc('sawtooth', n, t, dur, lvl, { detune: dt, release: dur, filter: { from: 3000, to: 400, over: dur }, verbAmt: 0.4 })))
  const pluck = (t, n, lvl = 0.07) => osc('triangle', n, t, 0.25, lvl, { verbAmt: 0.3 })
  const pad = (t, dur, notes, lvl = 0.05) => notes.forEach((n) => [-8, 8].forEach((dt) => osc('sawtooth', n, t, dur, lvl, { attack: 0.6, hold: dur - 1.2, release: 0.6, detune: dt, filter: { from: 700 } })))
  const bassNote = (t, n, dur, lvl = 0.16, type = 'triangle') => osc(type, n, t, dur, lvl, { release: dur, filter: { from: 900 } })

  // ── 0–15 s onboarding: light groove, C major (C Am F G, one chord per 2 beats).
  const majorProg = [[C.C2, [C.C4, C.E4, C.G4]], [C.A2 / 2 * 2, [C.A3, C.C4, C.E4]], [C.F2, [C.F3, C.A3, C.C4]], [C.G2, [C.G3, C.B3, C.D4]]]
  for (let b = 0; b < 30; b++) {
    const t = b * B, fadeIn = Math.min(1, 0.35 + b / 6)
    const [root, triad] = majorProg[Math.floor(b / 2) % 4]
    if (b % 2 === 0) kick(t, 0.45 * fadeIn)
    for (let s = 0; s < 4; s++) hat(t + s * B / 4, (s % 2 ? 0.035 : 0.05) * fadeIn)
    bassNote(t, root, B * 0.9, 0.17 * fadeIn)
    triad.forEach((n, i) => pluck(t + B / 2 + i * 0.03, n, 0.05 * fadeIn))
    if (b >= 8 && b % 4 === 3) clap(t, 0.15)
  }
  pop(F(48)); whoosh(F(52), 0.3, 0.12)                    // Connect to play
  pop(F(100)); chime(F(104), [C.G4, C.C5], 0.07)           // Connect a wallet
  whoosh(F(162), 0.4, 0.16)                                // sign sheet slides up
  pop(F(190)); chime(F(215), [C.C5, C.E5, C.G5], 0.11)     // Sign → signed in
  ;[70, 140, 210].forEach((f) => bubble(F(f), 0.12))       // people joining the room
  pop(F(278)); coin(F(290)); bubble(F(292), 0.14)          // Join · paid
  riser(F(300), F(330) - F(300), 0.12)
  crack(F(330)); thump(F(331), 0.8); wek(F(334), C.E5, 0.6, 0.5); wek(F(342), C.C5, 0.5, 0.5)  // hatch
  pop(F(438)); whoosh(F(442), 0.3, 0.12)                   // Keep this duck

  // ── 15–18 s lobby: pads + ticking hat.
  pad(15, 1.6, [C.F3, C.A3, C.C4]); pad(16.5, 1.6, [C.G3, C.B3, C.D4])
  for (let e = 0; e < 6; e++) hat(15 + e * B, 0.05)
  bassNote(15, C.F2, 1.4, 0.12); bassNote(16.5, C.G2, 1.4, 0.12)

  // ── 18–23 s countdown: pulse doubling, riser, braam stab on each number, GO impact.
  riser(18, 5, 0.18)
  for (let t = 18; t < 20; t += B) heart(t, 0.55)
  for (let t = 20; t < 22; t += B / 2) kick(t, 0.6)
  for (let t = 22; t < 23; t += B / 4) snare(t, 0.08 + (t - 22) * 0.2)
  ;[18, 19, 20, 21, 22].forEach((t, i) => { stab(t, [N.A2, N.C3, N.E3].map((n) => n * Math.pow(2, i / 12)), 0.05, 0.45); osc('square', 440, t, 0.12, 0.08) })
  const GO = 23
  boom(GO); crash(GO, 0.3); kick(GO, 1); osc('square', 880, GO, 0.4, 0.09); wek(GO + 0.05, C.A4 * 1.2, 0.5, 0.4)

  // ── 23–39 s race: driving A-minor groove, offbeat bass, arp, chopped-quack hook.
  const minorProg = [[N.A1, N.A2], [N.F1, N.F2], [N.C2, N.C3], [N.G1, N.G2]]
  const hook = [N.A4, 0, N.C5, N.E5, 0, N.D5, N.C5, 0]
  const arp = [N.A3, N.C4, N.E4, N.A4]
  const RACE_END = 38.5
  for (let b = 0; GO + B + b * B < RACE_END; b++) {
    const t = GO + B + b * B
    const [lo, hi] = minorProg[Math.floor(b / 2) % 4]
    kick(t, 0.8)
    for (let s = 0; s < 4; s++) hat(t + s * B / 4, s === 2 ? 0.1 : 0.05)
    if (b % 2 === 1) clap(t, 0.3)
    osc('square', hi, t + B / 2, B / 2 * 0.85, 0.13, { filter: { from: 1400 } })
    osc('sine', lo, t, B * 0.45, 0.25 * SUB)
    arp.forEach((n, i) => osc('triangle', (Math.floor(b / 2) % 4 === 1 ? n * 0.8 : n) * 2, t + i * B / 4, 0.09, 0.035, { verbAmt: 0.3 }))
    if (t >= 25) for (const e of [0, 1]) { const n = hook[(b % 2) * 2 + e + (Math.floor(b / 2) % 2) * 4]; if (n) wek(t + e * B / 2, n, 0.28) }
  }
  // CHEER presses (two per cheer tick): whoosh + pitched wek + bass drop.
  ;[9, 17, 25, 32].forEach((c, i) => {
    const t = F(690 + c * 12 + 2)
    whoosh(t - 0.2, 0.3, 0.2); wek(t, C.A5 * (1 + i * 0.06), 0.55, 0.4); wek(t + F(4), C.A5 * (1.12 + i * 0.06), 0.5, 0.4)
    osc('sine', 120, t, 0.45, 0.6 * SUB, { slideTo: 40 })
  })
  // GudegMax takes P1 (tick 35 → frame 1110).
  const LEAD = F(1110)
  whoosh(LEAD - 0.4, 0.45, 0.28); stab(LEAD, [N.A3, N.C4, N.E4, N.A4], 0.045, 0.7); crash(LEAD, 0.18)
  riser(37, 1.9, 0.2)

  // ── 39 s photo finish: hard stop, reverse swell into the shutter, freeze thump, suspense to 42 s.
  revCymbal(38, 1, 0.3)
  const PHOTO = 39
  shutter(PHOTO); thump(PHOTO + 0.02, 1); hiss(PHOTO, 0.6, 0.25, { type: 'lowpass', from: 2500, to: 200, verbAmt: 0.8 })
  osc('sawtooth', N.A1, PHOTO + 0.3, 2.7, 0.08, { attack: 1.2, hold: 1, release: 0.5, filter: { from: 200, to: 900, over: 2.7 } })
  for (let t = PHOTO + 0.5; t < 42; t += B * 1.5) heart(t, 0.35)
  riser(40.5, 1.5, 0.14)

  // ── 42–52 s result: victory stab, title sparkle + braam, bright outro groove, crowd, fade.
  const RES = 42
  boom(RES, 0.9); crash(RES, 0.3); stab(RES, [C.C3, C.E3, C.G3, C.C4, C.E4], 0.05, 1.6)
  chime(RES + 0.3, [C.C5, C.E5, C.G5, C.C6], 0.09, 0.06)
  hiss(RES, 5.5, 0.07, { type: 'bandpass', from: 1100, q: 0.5, attack: 0.6, release: 4.5 }) // crowd bed
  hiss(RES + 0.2, 4.5, 0.04, { type: 'bandpass', from: 2400, q: 0.6, attack: 0.5, release: 3.8 })
  braam(RES + F(60), 0.05) // titles land (settled at result + 60 frames)
  chime(RES + F(60), [C.G5, C.C6], 0.07)
  for (let b = 0; RES + 1 + b * B < 51.5; b++) {
    const t = RES + 1 + b * B, fade = Math.min(1, (51.5 - t) / 2.5)
    const [root, triad] = majorProg[Math.floor(b / 2) % 4]
    kick(t, 0.6 * fade)
    for (let s = 0; s < 4; s++) hat(t + s * B / 4, 0.045 * fade)
    if (b % 2 === 1) clap(t, 0.22 * fade)
    bassNote(t + B / 2, root * 2, B * 0.45, 0.16 * fade, 'square')
    triad.forEach((n, i) => pluck(t + i * B / 3, n * 2, 0.05 * fade))
  }
  wek(50.5, C.C5, 0.4, 0.8)
}
