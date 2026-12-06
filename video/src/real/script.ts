// Scripted data for the gameplay video (plan 0019 v1.5). The screens are the real frontend components;
// only this data is invented. Shapes follow frontend/lib/types.ts.
import type { Duck, Grid, GridEntrant, Me, RaceResult, RoomPlayer, RoomState, Settled, Tick, Track } from '@/lib/types'
import { makeRace } from '../race'

export const FPS = 30
export const T = { splash: 0, connect: 60, signIn: 120, sheet: 170, signed: 225, join: 240, paid: 290, hatch: 330, lobby: 450, countdown: 540, race: 690, photo: 1170, result: 1260, end: 1560 }
export const COUNTDOWN_SECONDS = 5
export const TICK_FRAMES = 12 // one Monad block ≈ 0.4 s
export const TICKS = Math.floor((T.photo - T.race) / TICK_FRAMES) // 40
export const CHEER_TICKS = [9, 17, 25, 32]
export const ME = '0x7a3f00000000000000000000000000000000d0c4'
export const ME_INDEX = 4
export const CODE = 'WEK-7Q2'

export const myDuck: Duck = {
  name: 'GudegMax', template: 'sprint', bodyColor: '#FFC93C', billColor: '#FF9F1C', cosmetics: { hat: false, shades: true, scarf: false },
  equippedPartTypeId: 0, partSlot: 'wings', partColor: '#FFFFFF', races: 0, titles: 0, bestRank: null, status: 'egg',
}
export const draft = { name: myDuck.name, template: myDuck.template, bodyColor: myDuck.bodyColor, billColor: myDuck.billColor, cosmetics: myDuck.cosmetics, equippedPartTypeId: null as number | null }

// Kali Code Sprint, backend/app/Engine/TrackGeometry.ts (bezier, 16 points per segment).
type Pt = [number, number]
const KALI_SEGMENTS: Pt[][] = [
  [[60, 930], [300, 1000], [520, 640], [860, 720]],
  [[860, 720], [1200, 800], [1380, 1000], [1600, 760]],
  [[1600, 760], [1820, 520], [1700, 300], [1340, 260]],
  [[1340, 260], [980, 220], [760, 340], [640, 140]],
]
const kaliPath: number[][] = []
KALI_SEGMENTS.forEach((s, si) => {
  for (let k = si ? 1 : 0; k <= 16; k++) {
    const t = k / 16, u = 1 - t
    kaliPath.push([Math.round(u * u * u * s[0][0] + 3 * u * u * t * s[1][0] + 3 * u * t * t * s[2][0] + t * t * t * s[3][0]), Math.round(u * u * u * s[0][1] + 3 * u * u * t * s[1][1] + 3 * u * t * t * s[2][1] + t * t * t * s[3][1])])
  }
})
export const track: Track = {
  id: 1, slug: 'kali-code-sprint', name: 'Kali Code Sprint', description: 'River sprint, 6 bends', rentPrice: '1000000', laps: 1, turns: 6, lengthM: 1800, closed: false,
  path: kaliPath, sectors: [], profile: { speed: 0.8, weight: 0.4, boost: 1, lapTicks: 35 }, platform: true, status: 'active',
}

const COLORS = ['#4ED1C5', '#FF7AB6', '#FFFFFF', '#7CC6FE', '#B8F35A', '#FF9F1C', '#C9B8FF', '#F25F5C', '#836EF9', '#9BE7FF', '#2B2B2B']
const PRE = ['Quack', 'Kite', 'Wek', 'Paddle', 'Bebek', 'Mallard', 'Splash', 'Feather', 'Bill', 'Tiki', 'Jogja', 'Merapi']
const SUF = ['Jr', 'King', 'Bro', 'X', '77', 'Boy', 'Pro', 'Zz', 'One', 'Max', 'Queen', 'Gang']
const FIELD = 24
const HUMANS = [0, 2, 7, 11] // other people in the room (besides me at index 4)

const look = (i: number) => ({ template: (['balanced', 'sprint', 'tank'] as const)[i % 3], bodyColor: COLORS[i % COLORS.length], billColor: '#FF9F1C', cosmetics: { hat: i % 4 === 0, shades: i % 5 === 0, scarf: false }, partTypeId: null, partSlot: null, partColor: null })

export const entrants: GridEntrant[] = Array.from({ length: FIELD }, (_, i) => {
  if (i === ME_INDEX) return { i, name: myDuck.name, address: ME, human: true, color: myDuck.bodyColor, template: myDuck.template, bodyColor: myDuck.bodyColor, billColor: myDuck.billColor, cosmetics: myDuck.cosmetics, partTypeId: 0, partSlot: 'wings', partColor: '#FFFFFF' }
  const human = HUMANS.includes(i)
  return { i, name: PRE[(i * 5) % PRE.length] + SUF[(i * 7) % SUF.length], address: human ? `0x${(i + 16).toString(16).padStart(40, '0')}` : null, human, color: COLORS[i % COLORS.length], ...look(i) }
})

const player = (e: GridEntrant, host = false): RoomPlayer => ({ address: e.address!, name: e.name, host, template: e.template, bodyColor: e.bodyColor, billColor: e.billColor, cosmetics: e.cosmetics, partTypeId: e.partTypeId, partSlot: e.partSlot, partColor: e.partColor })
const others = HUMANS.map((i) => entrants[i])

const roomWith = (players: RoomPlayer[], status = 'open'): RoomState => ({ code: CODE, name: 'Demo room', host: players[0].address, hostName: players[0].name, track, maxDucks: FIELD, fillBots: true, status, players, count: players.length })
// Room states: host + people joining before me, then me (paid at T.paid), then racing.
export const roomBefore = [1, 2, 3, 4].map((n) => roomWith(others.slice(0, n).map((e, k) => player(e, k === 0))))
export const roomWithMe = roomWith([...others.map((e, k) => player(e, k === 0)), player(entrants[ME_INDEX])])
export const roomRacing = { ...roomWithMe, status: 'racing' }

export const grid: Grid = { raceId: 1, laps: 1, countdown: COUNTDOWN_SECONDS, entrants }

// Ticks: progress 0..10000. Me tuned to finish first with CHEER boosts.
const race = makeRace(FIELD, TICKS, 1, 5253, ME_INDEX, CHEER_TICKS, 1)
let leader = -1
export const ticks: Tick[] = race.progress.map((row, n) => {
  const p = row.map((v) => Math.min(10000, Math.round(v * 10000)))
  const top = p.indexOf(Math.max(...p))
  const ev: Tick['ev'] = []
  if (CHEER_TICKS.includes(n)) ev.push({ type: 'boost', name: myDuck.name, human: true })
  if (top !== leader && n > 2) ev.push({ type: 'leader', name: entrants[top].name, human: entrants[top].human })
  leader = top
  const en = p.map((_, i) => (i === ME_INDEX ? (CHEER_TICKS.some((c) => n >= c && n < c + 3) ? 80 : 12) : 0))
  return { raceId: 1, b: 116_250_000 + n, n, p, en, ev }
})

const final = ticks[ticks.length - 1].p
const order = final.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0])
const TITLES = (rank: number) => (rank === 1 ? 'ABSOLUTE MARVELOUS' : rank <= 3 ? 'PODIUM PADDLER' : rank <= 10 ? 'TOP TEN TORPEDO' : 'BRAVE LITTLE DUCK')
export const result: RaceResult = {
  raceId: 1, startBlock: 116_250_000, endBlock: 116_250_000 + TICKS, resultsRoot: '0x', field: FIELD,
  ranking: order.map(([v, i], k) => ({ rank: k + 1, name: entrants[i].name, address: entrants[i].address, human: entrants[i].human, progress: v, title: TITLES(k + 1), color: entrants[i].color, i })),
}
export const settled: Settled = { raceId: 1, tx: null, url: null, ok: true, titles: result.ranking.filter((r) => r.human).slice(0, 3).map((r) => ({ address: r.address!, rank: r.rank, title: r.title })) }

export const meSigned: Me = { address: ME, duck: null, usdc: '12400000', earnings: '0', session: { limit: '5000000', spent: '0', deadline: '0' }, parts: [0], titles: [], activity: [] }
export const mePaid: Me = { ...meSigned, usdc: '12300000', session: { limit: '5000000', spent: '100000', deadline: '0' } }
export const meHatched: Me = { ...mePaid, duck: { ...myDuck, status: 'egg' } }
export const meDone: Me = { ...mePaid, duck: { ...myDuck, status: 'hatched', races: 1, titles: 1, bestRank: 1 } }
