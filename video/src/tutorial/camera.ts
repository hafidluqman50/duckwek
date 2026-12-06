// Plan 0025 v1.3: camera, finger, callouts and step captions for the ~32 s tutorial (phone points in 390×844 app
// coordinates, measured on stills of the tut-phone capture).
import type { Shot } from '../real/camera'
import { TT, TICK } from './scenario'
import { MY_CHEER_STEPS, MY_RANK, ranking } from './engine'

const all: Shot = { kind: 'all' }
const stage: Shot = { kind: 'stage' }
const phone = (x: number, y: number, s: number): Shot => ({ kind: 'phone', x, y, s })
const cheerAt = (step: number) => TT.race + step * TICK

export const CHEER_PRESSES = MY_CHEER_STEPS.flatMap((s) => [cheerAt(s) - 4, cheerAt(s) - 2])

export const SHOTS: [number, Shot][] = [
  [0, phone(195, 760, 1.35)], [TT.create, phone(195, 300, 1.3)], [TT.createTap - 14, phone(195, 760, 1.4)],
  [TT.hosted, stage], [TT.player - 10, all], [TT.connect, phone(198, 300, 1.35)], [TT.sheet, phone(195, 720, 1.35)],
  [TT.join, phone(250, 600, 1.3)], [TT.hatch, phone(214, 420, 1.3)], [TT.garage, phone(230, 300, 1.4)],
  [TT.lobby, stage], [TT.countdown, stage], [TT.race + 40, phone(200, 600, 1.2)], [TT.race + 80, stage],
  [cheerAt(30) - 24, phone(195, 700, 1.25)], [cheerAt(31) + 16, stage],
  [TT.photo, stage], [TT.result + 2, phone(195, 300, 1.3)], [TT.result + 60, all],
]

// Finger presses: [frame, x, y].
export const TAPS: [number, number, number][] = [
  [TT.hostTap, 195, 823], [TT.pickKali, 200, 245], [TT.pickMerapi, 200, 332], [TT.createTap, 195, 818],
  [TT.connectTap, 198, 257], [TT.signTap, 264, 828], [TT.payTap, 195, 817],
  [TT.keepTap, 195, 811], [TT.buyTap, 320, 245], [TT.equipTap - 6, 320, 245],
  ...CHEER_PRESSES.map((f) => [f, 195, 797] as [number, number, number]),
]

// Callouts pinned to real UI: [from, to, x, y, label, side].
export const CALLOUTS: [number, number, number, number, string, 'left' | 'right' | 'up'][] = [
  [TT.pickMerapi + 2, TT.createTap - 16, 200, 332, 'Pick a track', 'up'],
  [TT.sheet + 2, TT.signTap - 2, 130, 711, 'No gas · no MON', 'up'],
  [TT.join + 6, TT.payTap - 2, 330, 385, '0.10 USDC ticket', 'up'],
  [TT.garage + 4, TT.buyTap - 2, 150, 256, 'Parts change stats', 'up'],
]

const winner = ranking[0].name
export const BEATS: [number, string][] = [
  [0, 'Host: create a room'],
  [TT.create, 'Pick a track · Merapi Ring'],
  [TT.hosted, '1 USDC rent · the room QR is up'],
  [TT.player, 'Players scan and sign once'],
  [TT.join, '0.10 USDC ticket · meet your duck'],
  [TT.garage, 'Pick a part · 1 USDC'],
  [TT.lobby, '50 ducks fill the room'],
  [TT.race, '1 Monad block = 1 step · real engine'],
  [cheerAt(30) - 24, 'Tap CHEER to push your duck'],
  [TT.photo, `${winner} wins · GudegMax P${MY_RANK}`],
  [TT.result + 45, 'Titles land on-chain · soulbound'],
]
