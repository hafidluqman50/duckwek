import { keccak256, toHex } from 'viem'
import { Race, rating, statsFor, type Entrant, type Profile, type Template } from '../../app/Engine/Race'

const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error('ASSERT: ' + message)
}

interface TrackCase {
  name: string
  segments: string
  profile: Profile
  laps: number
}

// The two platform tracks as published by Deploy.s.sol; lapTicks as profileOf derives it from the length.
const KALI: TrackCase = { name: 'kali', segments: '0x0f4c3d4c3d4c3d', profile: { lapTicks: 35 }, laps: 1 }
const MERAPI: TrackCase = { name: 'merapi', segments: '0x0a45092a2b0d4c2c2c', profile: { lapTicks: 37 }, laps: 2 }

const FIELD_SIZE = 20
const TOP_RATED = 5
const RACES = Number(process.env.RACES || 300)
const TEMPLATES: Template[] = ['balanced', 'sprint', 'tank']
// A duck carries at most one part. Wings, Tail, Bill from Garage.tsx; null is no part.
const PARTS = [null, { speed: 2, weight: 0, boost: -1 }, { speed: 1, weight: 1, boost: 0 }, { speed: -1, weight: 1, boost: 2 }]

const mulberry32 = (seed: number) => () => {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let mixed = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed

  return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
}

interface Built {
  entrant: Entrant
  template: Template
}

const buildField = (random: () => number): Built[] =>
  Array.from({ length: FIELD_SIZE }, (_, index) => {
    const template = TEMPLATES[Math.floor(random() * 3)]
    const part = PARTS[Math.floor(random() * PARTS.length)]

    return { template, entrant: { id: 'd' + index, name: 'd' + index, color: '#fff', human: true, address: '0x' + String(index + 1).padStart(40, '0'), stats: statsFor(template, part), build: template } }
  })

const run = (track: TrackCase, seed: string, entrants: Entrant[], taps?: (step: number) => Record<number, number>) => {
  const race = new Race({ raceId: 1, seed: keccak256(toHex(seed)), entrants: entrants.map((entrant) => ({ ...entrant })), profile: track.profile, laps: track.laps, segments: track.segments })
  let step = 0
  let swaps = 0
  let before: number[] | null = null

  while (!race.done && step < 900) {
    race.advanceTo(++step, taps)
    const place: number[] = []
    race.ducks
      .map((duck) => duck)
      .sort((first, second) => second.progress - first.progress || (first.tie > second.tie ? -1 : 1))
      .forEach((duck, index) => (place[duck.index] = index))

    // An overtake is a pair of ducks that swapped order since the last step.
    if (before) for (let first = 0; first < place.length; first++) for (let second = first + 1; second < place.length; second++) if (before[first] < before[second] !== place[first] < place[second]) swaps++

    before = place
  }

  return { ranking: race.ranking().map((duck) => duck.index), swaps, leadChanges: race.leadChanges }
}

const measure = (track: TrackCase) => {
  const random = mulberry32(track.profile.lapTicks * 1000 + track.laps)
  const winsByTemplate: Record<string, number> = { balanced: 0, sprint: 0, tank: 0 }
  const ducksByTemplate: Record<string, number> = { balanced: 0, sprint: 0, tank: 0 }
  let bestRatedWins = 0
  let winnerInTopFive = 0
  let worstRatedWins = 0
  let placesGained = 0
  let overtakes = 0
  let leadChanges = 0

  for (let raceIndex = 0; raceIndex < RACES; raceIndex++) {
    const built = buildField(random)
    const entrants = built.map((item) => item.entrant)
    const times = entrants.map((entrant) => rating(entrant.stats, track.segments, track.profile, track.laps))
    const order = times.map((time, index) => [time, index]).sort((first, second) => first[0] - second[0] || first[1] - second[1]).map((item) => item[1])
    const seed = `balance:${track.name}:${raceIndex}`
    const baseline = run(track, seed, entrants)
    const ranking = baseline.ranking
    overtakes += baseline.swaps
    leadChanges += baseline.leadChanges

    if (ranking[0] === order[0]) bestRatedWins++

    if (order.indexOf(ranking[0]) < TOP_RATED) winnerInTopFive++

    if (ranking[0] === order[FIELD_SIZE - 1]) worstRatedWins++

    built.forEach((item) => ducksByTemplate[item.template]++)
    winsByTemplate[built[ranking[0]].template]++

    const middleDuck = ranking[Math.floor(FIELD_SIZE / 2)]
    const fullCheer = (step: number) => ({ [middleDuck]: step % 2 === 0 ? 1 : 2 })
    placesGained += ranking.indexOf(middleDuck) - run(track, seed, entrants, fullCheer).ranking.indexOf(middleDuck)
  }

  const percent = (count: number, total: number) => (count / total) * 100

  return {
    bestRated: percent(bestRatedWins, RACES),
    topFive: percent(winnerInTopFive, RACES),
    worstRated: percent(worstRatedWins, RACES),
    cheerPlaces: placesGained / RACES,
    overtakes: overtakes / RACES,
    leadChanges: leadChanges / RACES,
    perDuck: Object.fromEntries(TEMPLATES.map((template) => [template, percent(winsByTemplate[template], ducksByTemplate[template])])) as Record<Template, number>,
  }
}

const results = [KALI, MERAPI].map((track) => ({ track, ...measure(track) }))

for (const result of results) {
  const { balanced, sprint, tank } = result.perDuck
  console.log(
    `${result.track.name.padEnd(7)} winner in top-5 rated ${result.topFive.toFixed(1)}% (random 25%) | best-rated ${result.bestRated.toFixed(1)}% | worst-rated ${result.worstRated.toFixed(1)}% | full cheer +${result.cheerPlaces.toFixed(2)} places | overtakes ${result.overtakes.toFixed(0)} | lead changes ${result.leadChanges.toFixed(1)} | per-duck win % balanced ${balanced.toFixed(1)} sprint ${sprint.toFixed(1)} tank ${tank.toFixed(1)}`,
  )
}

for (const result of results) {
  const name = result.track.name
  assert(result.topFive >= 45, `${name}: the winner is among the 5 best-rated ducks in at least 45 % of races (got ${result.topFive.toFixed(1)}, random is 25)`)
  assert(result.topFive <= 90, `${name}: the race is not decided by rating alone, at most 90 % (got ${result.topFive.toFixed(1)})`)
  assert(result.worstRated <= 2, `${name}: the worst-rated duck wins at most 2 % (got ${result.worstRated.toFixed(1)})`)
  assert(result.cheerPlaces >= 5 && result.cheerPlaces <= 12, `${name}: full cheer is felt but is not a lock, a mid duck gains 5-12 places (got ${result.cheerPlaces.toFixed(2)})`)
  assert(result.overtakes >= 200, `${name}: the pack keeps swapping places, at least 200 overtakes per race (got ${result.overtakes.toFixed(0)})`)
  assert(result.leadChanges >= 5, `${name}: the lead changes hands at least 5 times per race (got ${result.leadChanges.toFixed(1)})`)

  assert(result.perDuck.balanced >= 3 && result.perDuck.balanced <= 12, `${name}: the all-rounder is always viable, 3-12 % per duck (got ${result.perDuck.balanced.toFixed(1)})`)

  for (const template of TEMPLATES) assert(result.perDuck[template] >= 0.5, `${name}: ${template} is never hopeless, at least 0.5 % per duck (got ${result.perDuck[template].toFixed(1)})`)
}

const bestTemplate = (perDuck: Record<Template, number>) => TEMPLATES.reduce((best, template) => (perDuck[template] > perDuck[best] ? template : best))
const [kali, merapi] = results
const kaliBest = bestTemplate(kali.perDuck)
const merapiBest = bestTemplate(merapi.perDuck)

assert(kaliBest !== merapiBest, `no build is best everywhere: kali ${kaliBest}, merapi ${merapiBest}`)
assert(kali.perDuck[kaliBest] - kali.perDuck[merapiBest] >= 3, 'kali: the winning template is clearly ahead of the merapi winner')
assert(merapi.perDuck[merapiBest] - merapi.perDuck[kaliBest] >= 3, 'merapi: the winning template is clearly ahead of the kali winner')

console.log(`PASS balance (kali: ${kaliBest}, merapi: ${merapiBest})`)
