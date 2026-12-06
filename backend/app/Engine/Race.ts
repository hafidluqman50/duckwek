import { encodePacked, keccak256, type Hex } from 'viem'
import { bytesOf, sharpnessOf, type SharpPiece } from './Segments'

export type Template = 'balanced' | 'sprint' | 'tank'

export const TEMPLATES: Record<Template, { name: string; stats: [number, number, number]; id: number }> = {
  balanced: { name: 'Balanced', stats: [4, 4, 4], id: 0 },
  sprint: { name: 'Sprint', stats: [6, 4, 2], id: 1 },
  tank: { name: 'Tank', stats: [2, 5, 5], id: 2 },
}

export interface PartStats {
  speed: number
  weight: number
  boost: number
}

export interface Profile {
  lapTicks: number
}

export interface Entrant {
  id: string
  name: string
  color: string
  human: boolean
  address: string | null
  stats: [number, number, number]
  build: string
}

export interface DuckState extends Entrant {
  index: number
  progress: number
  finishedAt: number | null
  tie: bigint
}

export interface RaceEvent {
  type: 'boost' | 'leader' | 'splash'
  name: string
  human: boolean
}

export const SCALE = 1_000_000
export const FINISH = SCALE
const OVERRUN = 60_000
const BOOST_ZONE = 650_000
const POST_FINISH_STEPS = 3
const AVERAGE_STAT = 3
const MAX_SHARP = 3
const PERMILLE = 1_000

// Every number is a share of the normal pace: a permille is 0.1 %. Plan 0022 §3.2.
export const TUNING = {
  speedPermille: 40,
  weightPermille: 40,
  boostPermille: 80,
  formPermille: 50,
  wobblePermille: 150,
  draftPermille: 30,
  draftRange: 25_000,
}

export const CHEER = { cheerMax: 60_000, energyMax: 8_000, decay: 500, tapUnit: 1_000 }

export type Taps = Record<number, number>

const trunc = Math.trunc

export function statsFor(template: Template, part: PartStats | null): [number, number, number] {
  const baseStats = (TEMPLATES[template] || TEMPLATES.balanced).stats
  const partDeltas = part ? [part.speed, part.weight, part.boost] : [0, 0, 0]

  return baseStats.map((value, statIndex) => Math.max(0, value + partDeltas[statIndex])) as [number, number, number]
}

const wordAt = (hash: Hex, wordIndex: number): number => parseInt(hash.slice(2 + wordIndex * 8, 10 + wordIndex * 8), 16)
const toPpm = (unsigned32: number): number => trunc((unsigned32 * SCALE) / 4294967296)

export function drawStep(seed: Hex, step: number, duckIndex: number): { noise: number } {
  const hash = keccak256(encodePacked(['bytes32', 'uint8', 'uint32', 'uint16'], [seed, 1, step, duckIndex]))

  return { noise: toPpm(wordAt(hash, 0)) }
}

export function formFor(seed: Hex, duckIndex: number): number {
  const hash = keccak256(encodePacked(['bytes32', 'uint8', 'uint16'], [seed, 2, duckIndex]))

  return spread(toPpm(wordAt(hash, 0)), TUNING.formPermille)
}

export function tieKey(seed: Hex, duckIndex: number): bigint {
  return BigInt(keccak256(encodePacked(['bytes32', 'uint8', 'uint16'], [seed, 3, duckIndex])))
}

const spread = (roll: number, limitPermille: number): number => trunc(((roll - SCALE / 2) * 2 * limitPermille) / SCALE)

export const wobbleFor = (noise: number): number => spread(noise, TUNING.wobblePermille)

export function sharpAt(pieces: SharpPiece[], laps: number, progress: number): number {
  const inLap = (progress * laps) % SCALE

  for (const piece of pieces) if (inLap < piece.end) return piece.sharp

  return pieces[pieces.length - 1].sharp
}

export function stepFor(
  stats: [number, number, number],
  progress: number,
  sharp: number,
  luckPermille: number,
  draft: boolean,
  lapTicks: number,
  laps: number,
  cheerPpm = 0,
): number {
  const [speed, weight, boost] = stats
  let permille = trunc((TUNING.speedPermille * (speed - AVERAGE_STAT) * (MAX_SHARP - sharp) + TUNING.weightPermille * (weight - AVERAGE_STAT) * sharp) / MAX_SHARP)

  if (progress > BOOST_ZONE) permille += TUNING.boostPermille * (boost - AVERAGE_STAT)

  if (draft && sharp === 0) permille += TUNING.draftPermille

  const velocityPpm = SCALE + (permille + luckPermille) * PERMILLE + cheerPpm

  return trunc(Math.max(0, velocityPpm) / (lapTicks * laps))
}

// Time to finish alone on the track with no luck, no slipstream and no cheer, in the units of `finishedAt`. Lower is faster.
export function rating(stats: [number, number, number], segments: string, profile: Profile, laps: number): number {
  const pieces = sharpnessOf(bytesOf(segments))
  const limit = profile.lapTicks * Math.max(1, laps) * 10
  let progress = 0

  for (let step = 1; step <= limit; step++) {
    const before = progress
    progress += stepFor(stats, before, sharpAt(pieces, Math.max(1, laps), before), 0, false, profile.lapTicks, Math.max(1, laps))

    if (progress >= FINISH) return step * SCALE + trunc(((FINISH - before) * SCALE) / (progress - before))
  }

  return Infinity
}

const BOT_PREFIXES = ['Quack', 'Kite', 'Wek', 'Paddle', 'Monad', 'Bebek', 'Mallard', 'Splash', 'Feather', 'Bill', 'Tiki', 'Jogja', 'Gudeg', 'Merapi']
const BOT_SUFFIXES = ['Jr', 'King', 'Queen', 'Bro', 'Max', 'X', '77', 'Boy', 'Gang', 'Pro', 'Zz', 'One']
export const PALETTE = ['#ffffff', '#FF7AB6', '#4ED1C5', '#FF9F1C', '#7CC6FE', '#B8F35A', '#C9B8FF', '#F25F5C', '#9BE7FF', '#FFE59A']

export function botName(botIndex: number): string {
  return BOT_PREFIXES[(botIndex * 7) % BOT_PREFIXES.length] + BOT_SUFFIXES[(botIndex * 5 + 3) % BOT_SUFFIXES.length]
}

export function titleFor(rank: number): string {
  if (rank === 1) return 'ABSOLUTE MARVELOUS'

  if (rank <= 3) return 'PODIUM PADDLER'

  if (rank <= 10) return 'TOP TEN TORPEDO'

  return 'BRAVE LITTLE DUCK'
}

export class Race {
  raceId: number
  seed: Hex
  profile: Profile
  pieces: SharpPiece[]
  forms: number[]
  laps: number
  ducks: DuckState[]
  step = 0
  postFinishSteps = 0
  done = false
  leaderIndex: number | null = null
  leadChanges = 0
  energy: number[]

  constructor(options: { raceId: number; seed: Hex; entrants: Entrant[]; profile: Profile; laps: number; segments: string }) {
    this.raceId = options.raceId
    this.seed = options.seed
    this.profile = options.profile
    this.pieces = sharpnessOf(bytesOf(options.segments))

    if (!this.pieces.length) throw new Error(`Race ${options.raceId}: the track has no segments, the engine cannot place a duck`)

    this.laps = Math.max(1, options.laps)
    this.ducks = options.entrants.map((entrant, index) => ({ ...entrant, index, progress: 0, finishedAt: null, tie: tieKey(options.seed, index) }))
    this.forms = this.ducks.map((duck) => formFor(options.seed, duck.index))
    this.energy = this.ducks.map(() => 0)
  }

  get expectedSteps(): number {
    return this.profile.lapTicks * this.laps
  }

  advanceTo(targetStep: number, cheers?: (step: number) => Taps | undefined): RaceEvent[] {
    const events: RaceEvent[] = []

    while (!this.done && this.step < targetStep) events.push(...this.stepOnce(this.step + 1, cheers?.(this.step + 1)))

    return events
  }

  boost(): number[] {
    return this.energy.map((energy) => Math.round((energy * 100) / CHEER.energyMax))
  }

  private stepOnce(step: number, taps?: Taps): RaceEvent[] {
    this.step = step
    const before = this.ducks.map((duck) => duck.progress)
    const gapAhead = this.gapsAhead(before)
    const events: RaceEvent[] = []

    for (const duck of this.ducks) {
      if (duck.progress >= FINISH + OVERRUN) continue

      const progressBefore = before[duck.index]
      const { noise } = drawStep(this.seed, step, duck.index)
      const duckTaps = duck.human ? (taps?.[duck.index] ?? 0) : 0
      const energy = Math.max(0, Math.min(CHEER.energyMax, this.energy[duck.index] - CHEER.decay + duckTaps * CHEER.tapUnit))
      this.energy[duck.index] = energy
      const gap = gapAhead[duck.index]
      const draft = gap > 0 && gap < TUNING.draftRange
      const sharp = sharpAt(this.pieces, this.laps, progressBefore)
      duck.progress += stepFor(duck.stats, progressBefore, sharp, this.forms[duck.index] + wobbleFor(noise), draft, this.profile.lapTicks, this.laps, trunc((CHEER.cheerMax * energy) / CHEER.energyMax))

      if (progressBefore <= BOOST_ZONE && duck.progress > BOOST_ZONE && duck.stats[2] >= 5) events.push({ type: 'boost', name: duck.name, human: duck.human })

      if (progressBefore < FINISH && duck.progress >= FINISH && duck.finishedAt === null) {
        duck.finishedAt = step * SCALE + trunc(((FINISH - progressBefore) * SCALE) / (duck.progress - progressBefore))
      }
    }

    const leader = this.leader()

    if (this.leaderIndex !== null && leader.index !== this.leaderIndex) {
      this.leadChanges++

      if (leader.progress < FINISH && step > 6) events.push({ type: 'leader', name: leader.name, human: leader.human })
    }

    this.leaderIndex = leader.index

    if (leader.progress >= FINISH) this.postFinishSteps++

    if (this.postFinishSteps >= POST_FINISH_STEPS) this.done = true

    return events
  }

  // Distance to the duck right in front, read from the positions before this step so the iteration order never matters.
  private gapsAhead(before: number[]): number[] {
    const gaps = this.ducks.map(() => 0)
    const racing = this.ducks.filter((duck) => before[duck.index] < FINISH).sort((first, second) => before[second.index] - before[first.index] || first.index - second.index)

    for (let place = 1; place < racing.length; place++) gaps[racing[place].index] = before[racing[place - 1].index] - before[racing[place].index]

    return gaps
  }

  leader(): DuckState {
    let best = this.ducks[0]

    for (const duck of this.ducks) {
      if (duck.progress > best.progress || (duck.progress === best.progress && duck.tie > best.tie)) best = duck
    }

    return best
  }

  ranking(): DuckState[] {
    return [...this.ducks].sort((first, second) => {
      if (first.finishedAt !== null && second.finishedAt !== null) {
        if (first.finishedAt !== second.finishedAt) return first.finishedAt - second.finishedAt
      } else if (first.finishedAt !== null) return -1
      else if (second.finishedAt !== null) return 1
      else if (first.progress !== second.progress) return second.progress - first.progress

      return first.tie === second.tie ? 0 : first.tie > second.tie ? -1 : 1
    })
  }

  positions(): number[] {
    return this.ducks.map((duck) => Math.round(Math.min(duck.progress, FINISH + OVERRUN) / 100))
  }
}
