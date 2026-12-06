// Plan 0025: the tutorial's race is computed by the real engine (backend/app/Engine, imported, not copied).
// Tracks are built exactly as backend/app/Chain/CatalogSync.ts builds them from the on-chain layout
// (segments from smart-contract/script/Deploy.s.sol), and the field exactly as RaceService.ts fills it.
import { keccak256, toHex, type Hex } from 'viem'
import { Race, statsFor, botName, titleFor, PALETTE, type Entrant, type Template, type Taps } from '@Engine/Race'
import { bytesOf, layoutPath, profileOf, sectorsOf, turnsAndLength } from '@Engine/Segments'
import type { Grid, GridEntrant, Part, RaceResult, RoomPlayer, Settled, Tick, Track } from '@/lib/types'

// Deploy.s.sol: KALI = hex"0f4c3d4c3d4c3d" (1 lap), MERAPI = hex"0a45092a2b0d4c2c2c" (2 laps); rent 1 USDC.
const LAYOUTS = [
  { id: 1, name: 'Kali Code Sprint', slug: 'kali-code-sprint', segments: '0x0f4c3d4c3d4c3d', laps: 1 },
  { id: 2, name: 'Merapi Ring', slug: 'merapi-ring', segments: '0x0a45092a2b0d4c2c2c', laps: 2 },
]

const trackOf = (layout: (typeof LAYOUTS)[number]): Track => {
  const segmentBytes = bytesOf(layout.segments)
  const { turns, lengthM } = turnsAndLength(segmentBytes)
  const { path, closed } = layoutPath(segmentBytes)
  return {
    id: layout.id, slug: layout.slug, name: layout.name,
    description: `${turns} turns · ${lengthM} m · ${layout.laps} ${layout.laps === 1 ? 'lap' : 'laps'}`,
    rentPrice: '1000000', laps: layout.laps, turns, lengthM, closed, path, sectors: sectorsOf(path.length),
    profile: profileOf(segmentBytes), platform: true, status: 'active',
  }
}
export const TRACKS: Track[] = LAYOUTS.map(trackOf)
export const MERAPI = TRACKS[1]
const MERAPI_SEGMENTS = LAYOUTS[1].segments

// Parts as Deploy.s.sol creates them; fit as CatalogService.fitFor scores them against each track profile.
const fitFor = (part: { speed: number; weight: number; boost: number }, profile: Track['profile']) => {
  const score = part.speed * profile.speed + part.weight * profile.weight + part.boost * profile.boost
  return score >= 1 ? 3 : score >= 0.4 ? 2 : 1
}
const PART_DEFS = [
  { typeId: 0, name: 'Layangan Wings', slot: 'wings' as const, speed: 2, weight: 0, boost: -1, color: '#FFFFFF' },
  { typeId: 1, name: 'Turbo Tail', slot: 'tail' as const, speed: 1, weight: 1, boost: 0, color: '#FF9F1C' },
  { typeId: 2, name: 'Iron Bill', slot: 'bill' as const, speed: -1, weight: 1, boost: 2, color: '#9AA3B8' },
]
export const PARTS: Part[] = PART_DEFS.map((part) => ({
  ...part, stats: { speed: part.speed, weight: part.weight, boost: part.boost }, creator: '0x0000000000000000000000000000000000000000',
  price: '1000000', platform: true, status: 'active', fit: Object.fromEntries(TRACKS.map((track) => [track.slug, fitFor(part, track.profile)])),
}))

export const CODE = 'WEK-M3R'
export const ME = '0x7a3f00000000000000000000000000000000d0c4'
export const SEED = keccak256(toHex('duckwek-tutorial-merapi-1')) as Hex
export const ME_DUCK = { name: 'GudegMax', template: 'sprint' as Template, bodyColor: '#FFC93C', billColor: '#FF9F1C', partTypeId: 0 }

// People in the room, in join order: a full room of 50 players (plan 0025 v1.3), the host first.
// Names, looks and builds are scripted; their stats come from the engine's own statsFor().
const FIRST = ['Quack', 'Jogja', 'Merapi', 'Feather', 'Bebek', 'Gudeg', 'Malioboro', 'Kali', 'Tugu', 'Bakpia', 'Lava', 'Kite', 'Paddle', 'Splash', 'Wek', 'Monad', 'Block', 'Sate', 'Kopi', 'Angkringan']
const LAST = ['Jr', 'Bro', 'King', 'Queen', 'Max', 'X', 'Pro', 'Zz', 'One', 'Gang', '77', 'Boy', 'Girl', 'Kid', 'Sis']
const LOOKS = ['#4ED1C5', '#FFFFFF', '#F25F5C', '#7CC6FE', '#FF7AB6', '#B8F35A', '#C9B8FF', '#FF9F1C', '#9BE7FF', '#FFE59A', '#836EF9']
const FIELD = 50
export const ME_INDEX = 20
const HUMANS: { name: string; address: string; template: Template; bodyColor: string; partTypeId: number | null }[] = Array.from({ length: FIELD }, (_, i) => {
  if (i === ME_INDEX) return { name: ME_DUCK.name, address: ME, template: ME_DUCK.template, bodyColor: ME_DUCK.bodyColor, partTypeId: ME_DUCK.partTypeId }
  if (i === 0) return { name: 'QuackJr', address: '0x0000000000000000000000000000000000000a00', template: 'balanced', bodyColor: '#4ED1C5', partTypeId: 1 }
  const name = FIRST[(i * 7) % FIRST.length] + LAST[(i * 11) % LAST.length] + (i % 4 === 0 ? String(i) : '')
  const templates: Template[] = ['balanced', 'sprint', 'tank']
  return { name, address: `0x${(0xa00 + i).toString(16).padStart(40, '0')}`, template: templates[(i * 5) % 3], bodyColor: LOOKS[(i * 3) % LOOKS.length], partTypeId: i % 3 === 0 ? (i / 3) % 3 : null }
})

const partOf = (typeId: number | null) => PARTS.find((part) => part.typeId === typeId) || null
const engineEntrants: Entrant[] = []
export const gridEntrants: GridEntrant[] = []
HUMANS.forEach((human, i) => {
  const part = partOf(human.partTypeId)
  engineEntrants.push({ id: human.address, name: human.name, color: human.bodyColor, human: true, address: human.address, stats: statsFor(human.template, part), build: `${human.template}:${part?.name ?? '-'}` })
  gridEntrants.push({ i, name: human.name, address: human.address, human: true, color: human.bodyColor, template: human.template, bodyColor: human.bodyColor, billColor: '#FF9F1C', cosmetics: { hat: false, shades: i === ME_INDEX, scarf: false }, partTypeId: part ? part.typeId : null, partSlot: part ? part.slot : null, partColor: part ? part.color : null } as GridEntrant)
})
for (let botIndex = HUMANS.length; botIndex < FIELD; botIndex++) {
  const template = BOT_TEMPLATES[botIndex % 3]
  const color = PALETTE[(botIndex * 7) % PALETTE.length]
  const name = botName(botIndex) + (botIndex % 9)
  engineEntrants.push({ id: `bot:${botIndex}`, name, color, human: false, address: null, stats: statsFor(template, null), build: `${template}:bot` })
  gridEntrants.push({ i: botIndex, name, address: null, human: false, color, template, bodyColor: color, billColor: '#FF9F1C', cosmetics: { hat: botIndex % 5 === 0, shades: botIndex % 7 === 1, scarf: false }, partTypeId: null, partSlot: null, partColor: null } as GridEntrant)
}

// CHEER taps (scripted, like a player would tap): step → { duckIndex: taps }.
export const MY_CHEER_STEPS = [14, 15, 30, 31, 46, 47, 60, 61]
const TAPS: Record<number, Taps> = {}
MY_CHEER_STEPS.forEach((step) => { TAPS[step] = { ...(TAPS[step] || {}), [ME_INDEX]: 3 } })
;[[20, 0, 2], [38, 2, 3], [52, 0, 2], [55, 3, 2]].forEach(([step, duck, taps]) => { TAPS[step] = { ...(TAPS[step] || {}), [duck]: taps } })

// Run the engine once: one tick per Monad block.
const START_BLOCK = 117_320_000
const race = new Race({ raceId: 1, seed: SEED, entrants: engineEntrants.map((entrant) => ({ ...entrant })), profile: { lapTicks: MERAPI.profile.lapTicks }, laps: MERAPI.laps, segments: MERAPI_SEGMENTS })
export const ticks: Tick[] = [{ raceId: 1, b: START_BLOCK, n: 0, p: race.positions(), en: race.boost(), ev: [] } as Tick]
while (!race.done && race.step < 400) {
  const ev = race.advanceTo(race.step + 1, (step) => TAPS[step])
  ticks.push({ raceId: 1, b: START_BLOCK + race.step, n: race.step, p: race.positions(), en: race.boost(), ev } as Tick)
}
export const STEPS = race.step
export const ranking = race.ranking()
export const MY_RANK = ranking.findIndex((duck) => duck.index === ME_INDEX) + 1

export const grid: Grid = { raceId: 1, laps: MERAPI.laps, countdown: 5, entrants: gridEntrants }
export const result: RaceResult = {
  raceId: 1, startBlock: START_BLOCK, endBlock: START_BLOCK + STEPS, resultsRoot: '0x', field: FIELD,
  ranking: ranking.map((duck, k) => ({ rank: k + 1, name: duck.name, address: duck.address, human: duck.human, progress: Math.min(10000, Math.round(duck.progress / 100)), title: titleFor(k + 1), color: duck.color, i: duck.index })),
} as RaceResult
export const settled: Settled = { raceId: 1, tx: null, url: null, ok: true, titles: result.ranking.filter((row) => row.human).slice(0, 3).map((row) => ({ address: row.address!, rank: row.rank, title: row.title })) } as Settled

export const players: RoomPlayer[] = HUMANS.map((human, i) => {
  const entrant = gridEntrants[i]
  return { address: human.address, name: human.name, host: i === 0, template: entrant.template, bodyColor: entrant.bodyColor, billColor: entrant.billColor, cosmetics: entrant.cosmetics, partTypeId: entrant.partTypeId, partSlot: entrant.partSlot, partColor: entrant.partColor } as RoomPlayer
})
