// Deterministic race script for the animation (not the engine). Same seed → same race on phone and stage.
const rnd = (seed: number) => {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

export interface RaceScript { field: number; frames: number; progress: number[][]; rank: number[][] } // progress[f][i] in laps

/**
 * field ducks, `frames` race frames, `laps` to finish. Duck `player` gets CHEER boosts at `cheers` frames
 * and is tuned to finish at `playerFinish` rank (1-based).
 */
export function makeRace(field: number, frames: number, laps: number, seed: number, player: number, cheers: number[], playerFinish = 1): RaceScript {
  const r = rnd(seed)
  const base = Array.from({ length: field }, () => 0.7 + r() * 0.6)
  const wob = Array.from({ length: field }, () => [r() * 0.05 + 0.02, r() * Math.PI * 2, r() * 0.35] as const)
  const raw: number[][] = []
  const acc = new Array(field).fill(0)
  for (let f = 0; f < frames; f++) {
    for (let i = 0; i < field; i++) {
      let v = base[i] + Math.sin(f * wob[i][0] + wob[i][1]) * wob[i][2]
      if (i === player) {
        for (const c of cheers) if (f >= c && f < c + 24) v += 0.55 * (1 - (f - c) / 24)
      }
      acc[i] += Math.max(0.2, v)
    }
    raw.push([...acc])
  }
  // Tune the player's final position: scale their curve so they end just at the target rank.
  const end = raw[frames - 1]
  const others = end.filter((_, i) => i !== player).sort((a, b) => b - a)
  const target = playerFinish === 1 ? others[0] * 1.012 : (others[playerFinish - 2] + others[playerFinish - 1]) / 2
  const k = target / end[player]
  const leader = Math.max(target, others[0])
  const progress = raw.map((row, f) => {
    const blend = f / (frames - 1)
    return row.map((p, i) => ((i === player ? p * (1 + (k - 1) * blend) : p) / leader) * laps)
  })
  const rank = progress.map((row) => {
    const order = row.map((p, i) => [p, i] as const).sort((a, b) => b[0] - a[0])
    const out = new Array(field)
    order.forEach(([, i], pos) => (out[i] = pos + 1))
    return out
  })
  return { field, frames, progress, rank }
}
