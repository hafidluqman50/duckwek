import { rating, statsFor, type PartStats, type Profile, type Template } from './Race'
import { isReservedName, NAME_PATTERN } from './CircuitRules'

export type PartProblem = 'stats' | 'drawing' | 'price' | 'name'
export type Fit = 1 | 2 | 3

export interface PartSheet extends PartStats {
  name: string
  drawing: string
  price: bigint
}

export interface FitTrack {
  segments: string
  profile: Profile
  laps: number
}

export const MIN_PART_PRICE = 1_000_000n
export const MAX_PART_PRICE = 100_000_000n
const MAX_STAT = 2
const MAX_STAT_SUM = 0
const MAX_DOTS = 12
const DRAWING_HEADER_BYTES = 4
const MAX_DOT_HEIGHT = 182
const MIN_POLYGON_DOTS = 3
const STRONG_GAIN = 0.022
const GOOD_GAIN = 0.005
const knownFits = new Map<string, Fit>()
const TEMPLATES: Template[] = ['balanced', 'sprint', 'tank']

const hasAllowedStats = (part: PartStats): boolean => {
  const stats = [part.speed, part.weight, part.boost]

  return stats.every((stat) => Number.isInteger(stat) && Math.abs(stat) <= MAX_STAT) && stats.reduce((sum, stat) => sum + stat, 0) <= MAX_STAT_SUM
}

export function isDrawing(drawing: string): boolean {
  if (!/^0x([0-9a-f]{2})+$/i.test(drawing)) return false

  const bytes = Buffer.from(drawing.slice(2), 'hex')

  if (bytes.length < DRAWING_HEADER_BYTES || bytes.length % 2 !== 0) return false

  const shapeCount = bytes[3]
  const detailCount = (bytes.length - DRAWING_HEADER_BYTES) / 2 - shapeCount

  if (shapeCount < 1 || shapeCount > MAX_DOTS || detailCount < 0 || detailCount > MAX_DOTS) return false

  if (detailCount > 0 && detailCount < MIN_POLYGON_DOTS) return false

  return bytes.subarray(DRAWING_HEADER_BYTES).every((position, index) => index % 2 === 0 || position <= MAX_DOT_HEIGHT)
}

export function partProblem(part: PartSheet): PartProblem | null {
  if (!hasAllowedStats(part)) return 'stats'

  if (!isDrawing(part.drawing)) return 'drawing'

  if (part.price < MIN_PART_PRICE || part.price > MAX_PART_PRICE) return 'price'

  if (!NAME_PATTERN.test(part.name) || part.name.trim() !== part.name || isReservedName(part.name)) return 'name'

  return null
}

export function fitOf(part: PartStats, track: FitTrack): Fit {
  const key = `${part.speed}/${part.weight}/${part.boost}/${track.segments}/${track.laps}`
  const known = knownFits.get(key)

  if (known) return known

  const fit = measureFit(part, track)
  knownFits.set(key, fit)

  return fit
}

function measureFit(part: PartStats, track: FitTrack): Fit {
  const gains = TEMPLATES.map((template) => {
    const withoutPart = rating(statsFor(template, null), track.segments, track.profile, track.laps)

    return (withoutPart - rating(statsFor(template, part), track.segments, track.profile, track.laps)) / withoutPart
  })
  const averageGain = gains.reduce((sum, gain) => sum + gain, 0) / gains.length

  if (averageGain >= STRONG_GAIN) return 3

  return averageGain >= GOOD_GAIN ? 2 : 1
}
