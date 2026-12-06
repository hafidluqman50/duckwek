// Renders each video's soundtrack offline from the same oscillator/noise recipes as frontend/lib/sound.ts.
// Output: public/audio/<video>.wav (48 kHz, stereo, 16-bit). Usage: node scripts/render-sfx.mjs [video ...]
// A cue with `score` also gets that video's own score (scripts/score-<video>.mjs) under the SFX.
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
import { mkdirSync, writeFileSync } from 'node:fs'
import { CUES, FPS } from './cues.mjs'
import { scoreKit } from './score-kit.mjs'
import { scoreTeaser } from './score-teaser.mjs'
import { scoreGameplay } from './score-gameplay.mjs'
import { scoreStory } from './score-story.mjs'
import { scoreTutorial } from './score-tutorial.mjs'

const SCORES = { teaser: scoreTeaser.toString(), gameplay: scoreGameplay.toString(), story: scoreStory.toString(), tutorial: scoreTutorial.toString() }

const RATE = 48000

const pageScript = async ({ cue, fps, rate, scoreSrc, kitSrc }) => {
  const seconds = cue.frames / fps
  const ctx = new OfflineAudioContext(1, Math.ceil(seconds * rate), rate)
  let seed = 7
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
  const master = ctx.createGain(); master.gain.value = 0.6; master.connect(ctx.destination)
  const sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9 * (cue.sfxGain ?? 1); sfxBus.connect(master)
  const musicBus = ctx.createGain(); musicBus.gain.value = 0.28; musicBus.connect(master)
  let now = 0
  const tone = (frequency, duration, type = 'square', level = 0.2, delay = 0, slideTo = 0, bus) => {
    const t = now + delay, o = ctx.createOscillator(), g = ctx.createGain()
    o.type = type; o.frequency.setValueAtTime(frequency, t)
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + duration)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    o.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + duration + 0.02)
  }
  const noise = (duration, level = 0.2, frequency = 1000, delay = 0, filterType = 'bandpass', bus, attack = 0.01) => {
    const t = now + delay, len = Math.max(1, Math.floor(rate * duration)), buf = ctx.createBuffer(1, len, rate), ch = buf.getChannelData(0)
    for (let i = 0; i < len; i++) ch[i] = random() * 2 - 1
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
    s.buffer = buf; f.type = filterType; f.frequency.value = frequency
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    s.connect(f); f.connect(g); g.connect(bus || sfxBus); s.start(t); s.stop(t + duration + 0.02)
  }
  const quack = (delay = 0, pitch = 1) => {
    const t = now + delay, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain()
    o.type = 'sawtooth'; o.frequency.setValueAtTime(560 * pitch, t); o.frequency.exponentialRampToValueAtTime(300 * pitch, t + 0.16)
    f.type = 'bandpass'; f.frequency.setValueAtTime(1300 * pitch, t); f.frequency.exponentialRampToValueAtTime(700 * pitch, t + 0.16); f.Q.value = 4
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18)
    o.connect(f); f.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.2)
  }
  const play = (name) => {
    switch (name) {
      case 'tap': return tone(720, 0.05, 'square', 0.05)
      case 'quack': quack(0, 1); return quack(0.2, 1.08)
      case 'shuffle': [523, 659, 784, 1047].forEach((fr, i) => tone(fr, 0.07, 'square', 0.08, i * 0.045)); return quack(0.2, 1.15)
      case 'sign': return [523, 659, 784].forEach((fr, i) => tone(fr, 0.16, 'triangle', 0.18, i * 0.07))
      case 'coin': tone(988, 0.08, 'square', 0.12); return tone(1319, 0.3, 'square', 0.12, 0.08)
      case 'sparkle': return [1568, 2093, 2637, 3136].forEach((fr, i) => tone(fr, 0.18, 'triangle', 0.1, i * 0.06))
      case 'beep': return tone(440, 0.18, 'square', 0.16)
      case 'go': tone(880, 0.45, 'square', 0.16); quack(0.05, 1.2); return noise(0.6, 0.12, 2500, 0, 'highpass')
      case 'splash': return noise(0.09, 0.05, 900 + random() * 700)
      case 'cheer': quack(0, 1.3); return tone(1200, 0.08, 'square', 0.06, 0.02)
      case 'join': return quack(0, 1.4)
      case 'shutter': noise(0.05, 0.4, 3500, 0, 'highpass'); return noise(0.07, 0.3, 2500, 0.09, 'highpass')
      case 'crowd': noise(2.6, 0.22, 900, 0, 'bandpass', undefined, 0.5); return noise(2.2, 0.12, 2200, 0.2, 'bandpass', undefined, 0.4)
      case 'fanfare': return [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36], [784, 0.6], [1047, 0.72]].forEach(([fr, d]) => { const nd = d >= 0.7 ? 0.9 : 0.14; tone(fr, nd, 'square', 0.13, d); tone(fr / 2, nd, 'triangle', 0.12, d) })
      case 'sting': return [392, 523, 659].forEach((fr, i) => tone(fr, 0.22, 'triangle', 0.14, i * 0.1))
    }
  }
  for (const [from, to, mode] of cue.music) {
    const race = mode === 'race', step = race ? 0.2 : 0.27
    const bass = race ? [82, 82, 98, 82, 110, 82, 123, 110] : [131, 0, 98, 0, 110, 0, 87, 0]
    const melody = race ? [659, 784, 988, 784, 659, 784, 1175, 988, 659, 784, 988, 1319, 1175, 988, 784, 659] : [523, 0, 659, 784, 0, 659, 587, 0, 523, 0, 659, 880, 784, 0, 659, 0]
    for (let k = 0, t = from / fps; t < to / fps - 0.05; k++, t += step) {
      now = t
      const b = bass[k % bass.length], m = melody[k % melody.length]
      if (b) tone(b, step * 0.9, 'triangle', 0.5, 0, 0, musicBus)
      if (m && (race || k % 2 === 0 || k % 3 === 0)) tone(m, step * 0.6, 'square', 0.12, 0, 0, musicBus)
      if (race) { noise(0.04, 0.12, 7000, 0, 'highpass', musicBus); if (k % 4 === 0) tone(150, 0.12, 'sine', 0.6, 0, 40, musicBus) }
    }
  }
  if (scoreSrc) { // a score written for this video (plan 0019 §3.6)
    const scoreBus = ctx.createGain(); scoreBus.gain.value = cue.scoreGain ?? 1; scoreBus.connect(master)
    const kit = new Function('return ' + kitSrc)()
    new Function('return ' + scoreSrc)()({ ctx, out: scoreBus, random, kit, marks: cue.marks || {} })
  }
  for (const [frame, name] of cue.sfx) { now = frame / fps; play(name) }
  const out = await ctx.startRendering()
  return Array.from(out.getChannelData(0))
}

const wav = (samples) => {
  const n = samples.length, buf = Buffer.alloc(44 + n * 4)
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12)
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(RATE, 24); buf.writeUInt32LE(RATE * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34)
  buf.write('data', 36); buf.writeUInt32LE(n * 4, 40)
  for (let i = 0; i < n; i++) { const v = Math.max(-1, Math.min(1, samples[i])) * 32767 | 0; buf.writeInt16LE(v, 44 + i * 4); buf.writeInt16LE(v, 46 + i * 4) }
  return buf
}

const browser = await chromium.launch()
const page = await browser.newPage()
mkdirSync('public/audio', { recursive: true })
const only = process.argv.slice(2)
for (const [name, cue] of Object.entries(CUES)) {
  if (only.length && !only.includes(name)) continue
  const samples = await page.evaluate(pageScript, { cue, fps: FPS, rate: RATE, scoreSrc: cue.score ? SCORES[cue.score] : null, kitSrc: scoreKit.toString() })
  writeFileSync(`public/audio/${name}.wav`, wav(samples))
  console.log(name, (samples.length / RATE).toFixed(2), 's')
}
await browser.close()
