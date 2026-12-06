// Shared synth kit for the video scores (plan 0019 §3.6/§3.7). Original sounds only: oscillators, filtered noise,
// a generated reverb impulse. Runs inside the page of render-sfx.mjs (stringified), so it must stay self-contained.
export function scoreKit({ ctx, out, random }) {
  const rate = ctx.sampleRate
  const B = 0.5 // one beat in seconds
  const N = { A1: 55, C2: 65.41, E2: 82.41, F1: 43.65, G1: 49, A2: 110, C3: 130.81, E3: 164.81, F2: 87.31, G2: 98, A3: 220, C4: 261.63, E4: 329.63, F3: 174.61, G3: 196, A4: 440, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99 }

  // Buses: dry and a reverb send (generated decaying-noise impulse).
  const dry = ctx.createGain(); dry.gain.value = 1; dry.connect(out)
  const verb = ctx.createConvolver()
  const irLen = Math.floor(rate * 2.2), ir = ctx.createBuffer(2, irLen, rate)
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < irLen; i++) d[i] = (random() * 2 - 1) * Math.pow(1 - i / irLen, 3.2) }
  verb.buffer = ir
  const verbOut = ctx.createGain(); verbOut.gain.value = 0.35; verb.connect(verbOut); verbOut.connect(out)
  const send = (node, amount) => { const g = ctx.createGain(); g.gain.value = amount; node.connect(g); g.connect(verb) }

  const env = (g, t, peak, attack, hold, release) => {
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack)
    g.gain.setValueAtTime(peak, t + attack + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release)
  }
  const noiseBuf = (sec) => { const len = Math.max(1, Math.floor(rate * sec)), b = ctx.createBuffer(1, len, rate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = random() * 2 - 1; return b }

  const osc = (type, f, t, dur, peak, { attack = 0.005, release = dur, slideTo = 0, detune = 0, filter, verbAmt = 0, hold = 0 } = {}) => {
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
    env(g, t, peak, attack, hold, release)
    let head = o
    if (filter) { const fl = ctx.createBiquadFilter(); fl.type = filter.type || 'lowpass'; fl.frequency.setValueAtTime(filter.from, t); if (filter.to) fl.frequency.exponentialRampToValueAtTime(filter.to, t + (filter.over || dur)); fl.Q.value = filter.q || 0.7; o.connect(fl); head = fl }
    head.connect(g); g.connect(dry); if (verbAmt) send(g, verbAmt)
    o.start(t); o.stop(t + attack + hold + release + 0.05)
  }
  const hiss = (t, dur, peak, { type = 'highpass', from = 6000, to = 0, q = 0.7, attack = 0.002, release = dur, verbAmt = 0, curve } = {}) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
    s.buffer = noiseBuf(dur + 0.05); f.type = type; f.frequency.setValueAtTime(from, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur); f.Q.value = q
    if (curve === 'swell') { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.02) }
    else env(g, t, peak, attack, 0, release)
    s.connect(f); f.connect(g); g.connect(dry); if (verbAmt) send(g, verbAmt)
    s.start(t); s.stop(t + dur + 0.05)
  }

  // Drums
  const kick = (t, lvl = 0.9) => { osc('sine', 150, t, 0.32, lvl, { slideTo: 42 }); osc('triangle', 900, t, 0.012, lvl * 0.25) }
  const heart = (t, lvl = 0.7) => { osc('sine', 70, t, 0.22, lvl, { slideTo: 38 }); osc('sine', 62, t + 0.16, 0.2, lvl * 0.6, { slideTo: 36 }) }
  const hat = (t, lvl = 0.12, open = false) => hiss(t, open ? 0.18 : 0.045, lvl, { from: 8000 })
  const clap = (t, lvl = 0.35) => { for (const d of [0, 0.011, 0.023]) hiss(t + d, 0.12, lvl, { type: 'bandpass', from: 1500, q: 1.2, verbAmt: 0.5 }) }
  const snare = (t, lvl = 0.3) => { hiss(t, 0.14, lvl, { type: 'bandpass', from: 2200, q: 0.8, verbAmt: 0.3 }); osc('triangle', 220, t, 0.08, lvl * 0.6, { slideTo: 160 }) }
  const crash = (t, lvl = 0.3) => hiss(t, 2.4, lvl, { from: 5000, release: 2.4, verbAmt: 0.6 })

  // Big moments
  const boom = (t, lvl = 1) => { osc('sine', 110, t, 1.6, lvl, { slideTo: 32, release: 1.6 }); hiss(t, 0.5, 0.5 * lvl, { type: 'lowpass', from: 3000, to: 200, verbAmt: 0.8 }) }
  const riser = (t, dur, lvl = 0.22) => { hiss(t, dur, lvl, { type: 'bandpass', from: 400, to: 7000, q: 2, curve: 'swell' }); osc('sawtooth', 110, t, dur, lvl * 0.35, { slideTo: 880, attack: dur * 0.9, release: 0.05, filter: { from: 300, to: 4000 } }) }
  const revCymbal = (t, dur, lvl = 0.25) => hiss(t, dur, lvl, { from: 3000, curve: 'swell' })
  const braam = (t, lvl = 0.16) => {
    for (const f of [N.A1, N.A2, N.C3, N.E3, N.A3]) for (const dt of [-14, 0, 13]) osc('sawtooth', f, t, 3.6, lvl, { attack: 0.03, hold: 0.4, release: 3.2, detune: dt, filter: { from: 2600, to: 220, over: 3.8 }, verbAmt: 0.5 })
  }
  // Duck voice: same shape as the app's quack, pitched to a note.
  const wek = (t, note, lvl = 0.5, verbAmt = 0.25) => {
    const p = note / 560, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain()
    o.type = 'sawtooth'; o.frequency.setValueAtTime(560 * p, t); o.frequency.exponentialRampToValueAtTime(300 * p, t + 0.16)
    f.type = 'bandpass'; f.frequency.setValueAtTime(1300 * p, t); f.frequency.exponentialRampToValueAtTime(700 * p, t + 0.16); f.Q.value = 4
    env(g, t, lvl, 0.012, 0, 0.17)
    o.connect(f); f.connect(g); g.connect(dry); if (verbAmt) send(g, verbAmt)
    o.start(t); o.stop(t + 0.22)
  }

  return { N, B, dry, send, env, noiseBuf, osc, hiss, kick, heart, hat, clap, snare, crash, boom, riser, revCymbal, braam, wek }
}
