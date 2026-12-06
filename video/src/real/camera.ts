// Camera, finger and callout keyframes for the gameplay video (plan 0019 §3.7). Phone points are in the app's
// 390×844 CSS coordinates (measured on frames of public/real/phone.mp4).
import { T, TICK_FRAMES, CHEER_TICKS } from './script'

export type Shot = { kind: 'all' } | { kind: 'stage' } | { kind: 'phone'; x: number; y: number; s: number }
const all: Shot = { kind: 'all' }
const stage: Shot = { kind: 'stage' }
const phone = (x: number, y: number, s: number): Shot => ({ kind: 'phone', x, y, s })

export const CHEER_PRESSES = CHEER_TICKS.flatMap((c) => [T.race + c * TICK_FRAMES + 2, T.race + c * TICK_FRAMES + 6])
export const LEAD_FRAME = T.race + 35 * TICK_FRAMES // GudegMax takes P1 (tick 35 of src/real/script.ts)

export const SHOTS: [number, Shot][] = [
  [0, all], [30, phone(195, 700, 1.45)], [62, phone(198, 330, 1.35)], [112, phone(195, 450, 1.2)],
  [165, phone(190, 680, 1.45)], [222, phone(195, 420, 1.15)], [244, phone(250, 560, 1.45)], [296, all],
  [326, phone(214, 330, 1.4)], [412, phone(195, 720, 1.4)], [T.lobby, all],
  [T.countdown, stage], [556, phone(198, 470, 1.4)], [612, stage],
  [742, phone(200, 560, 1.25)], [850, stage],
  [884, phone(195, 700, 1.35)], [915, stage], [980, phone(195, 700, 1.35)], [1012, stage],
  [1064, phone(195, 700, 1.35)], [1095, stage],
  [T.result + 2, all], [1286, phone(197, 300, 1.4)], [1385, all],
]

// Finger presses: [frame, x, y].
export const TAPS: [number, number, number][] = [
  [48, 195, 758], [100, 198, 239], [T.sheet + 20, 264, 796], [T.paid - 12, 195, 792], [T.lobby - 12, 195, 793],
  ...CHEER_PRESSES.map((f) => [f, 195, 796] as [number, number, number]),
]

// Callouts pinned to real UI: [from, to, x, y, label, side].
export const CALLOUTS: [number, number, number, number, string, 'left' | 'right' | 'up'][] = [
  [174, 214, 110, 574, 'No gas · no MON', 'up'],
  [250, 292, 310, 356, '0.10 USDC ticket', 'up'],
  [342, 410, 214, 246, 'Your duck', 'right'],
  [562, 608, 198, 497, 'P5 · that is you', 'up'],
  [750, 846, 226, 368, 'Your position', 'up'],
  [1292, 1380, 197, 219, 'Soulbound title', 'up'],
]
