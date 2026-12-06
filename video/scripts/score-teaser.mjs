// Original trailer score for the teaser (plan 0019 §3.6). Synthesized only (oscillators, filtered noise, a generated
// reverb impulse): no samples, no third-party audio. 120 BPM; the teaser cuts sit on this grid (1 beat = 15 frames):
// v2 (plan 0019 §3.8, 20 s): egg 0–3 s, drop + logo 3 s, steps 6–10 s, block = step 10–14 s, cheer/titles 14–16.75 s,
// half-beat stop, COMING SOON hit 17 s, ring-out to 20 s.
// Runs inside the page of render-sfx.mjs: `scoreTeaser({ ctx, out, random, kit })`; instruments from score-kit.mjs.
export function scoreTeaser({ ctx, out, random, kit }) {
  const { N, B, osc, hiss, kick, heart, hat, clap, snare, crash, boom, riser, revCymbal, braam, wek } = kit({ ctx, out, random })
  // ── 0–3 s: egg. Drone, riser, heartbeat speeding up, reversed cymbal into the drop.
  osc('sawtooth', N.A1, 0, 3, 0.12, { attack: 1.5, release: 0.1, hold: 1.4, filter: { from: 120, to: 900, over: 3 } })
  osc('sine', N.A1 / 2, 0, 3, 0.35, { attack: 1, hold: 1.9, release: 0.1 })
  riser(0.2, 2.8)
  revCymbal(1.6, 1.4)
  ;[0, 1, 2, 3].forEach((b) => heart(b * B * 1.5, 0.45 + b * 0.08))
  ;[6, 7, 8, 9, 10, 11].forEach((h) => heart(h * B * 0.5 + 0.0, 0.7))

  // ── 3 s: drop on the hatch.
  const DROP = 3
  boom(DROP); crash(DROP, 0.25); wek(DROP + 0.02, N.E5, 0.7, 0.6); wek(DROP + 0.22, N.A4, 0.6, 0.6)

  // ── 3–16.75 s: groove (Am F C G, two beats each), bass in eighths, chopped-quack hook.
  const chords = [[N.A1, N.A2], [N.F1, N.F2], [N.C2, N.C3], [N.G1, N.G2]]
  const hook = [N.A4, 0, N.C5, N.E5, 0, N.D5, N.C5, 0] // per eighth, over two beats
  const GROOVE_END = 16.75
  for (let b = 0; DROP + B + b * B < GROOVE_END; b++) {
    const t = DROP + B + b * B // groove starts one beat after the drop (boom breathes)
    const building = t >= 16
    if (!building) kick(t, 0.85)
    hat(t + B / 2, 0.11)
    if (b % 2 === 1 && !building) clap(t)
    const [lo, hi] = chords[Math.floor(b / 2) % 4]
    const open = Math.min(1, Math.max(0, (t - 6) / 6)) // filter opens through the steps and the race
    for (const e of [0, 1]) osc('square', e ? hi : lo, t + e * B / 2, B / 2 * 0.9, 0.14, { filter: { from: 500 + open * 2500 }, release: B / 2 * 0.85 })
    if (t >= 4.5) for (const e of [0, 1]) { const n = hook[(b % 2) * 2 + e + (Math.floor(b / 2) % 2) * 4]; if (n) wek(t + e * B / 2, n, 0.32 + open * 0.08) }
    if (t >= 6) osc('triangle', hi * 4, t + B * 0.75, 0.08, 0.05 + open * 0.04, { verbAmt: 0.3 }) // arp blip
  }
  // Whooshes on each cut (steps 6 / 7.33 / 8.67, race 10, cheer 14, titles 15, no prize pool 16).
  ;[6, 7.33, 8.67, 10, 14, 15, 16].forEach((t) => hiss(t - 0.25, 0.4, 0.18, { type: 'bandpass', from: 600, to: 5000, q: 1.5, curve: 'swell' }))
  // Word hits on the race rule (10 / 11 / 12 s).
  ;[10, 11, 12].forEach((t, i) => { crash(t, 0.1); osc('sine', 90, t, 0.3, 0.5, { slideTo: 40 }); osc('square', [N.A3, N.C4, N.E4][i], t, 0.15, 0.06) })
  // Build 16.0–16.75: snare roll accelerating, riser.
  for (let i = 0; i < 12; i++) snare(16 + i * 0.0625, 0.12 + i * 0.02)
  riser(15, 1.75, 0.25)
  // Tape-stop on the bass, then half a beat of air.
  osc('square', N.G2, 16.5, 0.25, 0.12, { slideTo: 30, filter: { from: 1200, to: 150 } })

  // ── 17 s: DUCKWEK · COMING SOON.
  const HIT = 17
  boom(HIT, 1.1); braam(HIT); crash(HIT, 0.32); kick(HIT, 1)
  wek(HIT + 0.4, N.E5, 0.5, 0.8); wek(19.5, N.A4, 0.45, 0.8)
  // Soft pulse under the ring-out, fading.
  for (let b = 2; b < 7; b++) heart(HIT + b * B, 0.3 - b * 0.035)
}
