import { cornersOf, loopPath, type Point } from './CircuitGeometry'
import { isRealCircuit } from './Originality'
import { profileOf, STEP, turnsAndLength, walk } from './Segments'

export type LayoutProblem = 'open' | 'size' | 'touch' | 'sharp' | 'laps' | 'real_circuit'

export const MIN_LENGTH_M = 1_000
export const MAX_LENGTH_M = 4_100
export const MAX_RACE_STEPS = 160
const MAX_LAPS = 9
const MAX_SEGMENTS = 96
const MAX_TURN_CODE = 6
const MIN_ROAD_GAP_PIXELS = 90
const STAGE = { width: 1_620, height: 780, minWidthMetres: 600, minHeightMetres: 300 }
const MIN_GAP_ALONG_ROAD_M = 170
const GAP_ALONG_ROAD_FACTOR = 2.2
const SHORT_NAME_LENGTH = 5
export const NAME_PATTERN = /^(?=.*[A-Za-z0-9])(?!.*[<>&"'\\])[\x20-\x7e]{1,32}$/

const RESERVED_NAMES = [
  'red bull', 'redbull', 'spielberg', 'osterreich', 'monza', 'silverstone', 'suzuka', 'spa', 'francorchamps', 'monaco', 'mugello', 'misano', 'assen', 'sachsenring', 'sepang', 'mandalika', 'losail', 'lusail', 'jerez', 'aragon', 'le mans', 'motegi', 'phillip island', 'buriram', 'brno', 'valencia', 'ricardo tormo', 'catalunya', 'barcelona', 'cota', 'americas', 'interlagos', 'imola', 'hockenheim', 'nurburgring', 'nordschleife', 'hungaroring', 'zandvoort', 'portimao', 'algarve', 'termas', 'laguna seca', 'indianapolis', 'daytona', 'bathurst', 'macau', 'baku', 'jeddah', 'yas marina', 'sakhir', 'bahrain', 'kyalami', 'estoril', 'magny', 'sentul',
  'motogp', 'formula', 'f1', 'grand prix', 'fia', 'nascar', 'rossi', 'marquez', 'verstappen', 'hamilton',
]

const isClosed = (segments: number[]): boolean => {
  const corners = cornersOf(segments)
  const [endX, endY] = corners[corners.length - 1]

  return Math.max(Math.abs(endX), Math.abs(endY)) <= STEP
}

function turnsBackAtStart(segments: number[]): boolean {
  const { xCoordinates, yCoordinates } = walk(segments)
  const last = segments.length
  const startX = xCoordinates[1] - xCoordinates[0]
  const startY = yCoordinates[1] - yCoordinates[0]
  const endX = xCoordinates[last] - xCoordinates[last - 1]
  const endY = yCoordinates[last] - yCoordinates[last - 1]

  return startX * endY - startY * endX === 0 && startX * endX + startY * endY < 0
}

function stageScale(path: Point[]): number {
  const width = Math.max(...path.map((point) => point[0])) - Math.min(...path.map((point) => point[0]))
  const height = Math.max(...path.map((point) => point[1])) - Math.min(...path.map((point) => point[1]))

  return Math.min(STAGE.width / Math.max(width, height, STAGE.minWidthMetres), STAGE.height / Math.max(Math.min(width, height), STAGE.minHeightMetres))
}

function narrowestGapPixels(path: Point[]): number {
  const scale = stageScale(path)
  const minAlongRoad = Math.max(MIN_GAP_ALONG_ROAD_M, (GAP_ALONG_ROAD_FACTOR * MIN_ROAD_GAP_PIXELS) / scale)
  const covered = [0]

  path.forEach((point, index) => {
    const next = path[(index + 1) % path.length]
    covered.push(covered[index] + Math.hypot(next[0] - point[0], next[1] - point[1]))
  })

  const total = covered[path.length]
  let squared = Infinity

  for (let index = 0; index < path.length; index += 2) {
    for (let other = 0; other < path.length; other++) {
      const alongRoad = Math.abs(covered[index] - covered[other])

      if (Math.min(alongRoad, total - alongRoad) < minAlongRoad) continue

      const from = path[other]
      const to = path[(other + 1) % path.length]
      const deltaX = to[0] - from[0]
      const deltaY = to[1] - from[1]
      const lengthSquared = deltaX * deltaX + deltaY * deltaY
      const along = lengthSquared ? Math.max(0, Math.min(1, ((path[index][0] - from[0]) * deltaX + (path[index][1] - from[1]) * deltaY) / lengthSquared)) : 0
      squared = Math.min(squared, (path[index][0] - from[0] - deltaX * along) ** 2 + (path[index][1] - from[1] - deltaY * along) ** 2)
    }
  }

  return Math.sqrt(squared) * scale
}

export function layoutProblem(segments: number[], laps: number): LayoutProblem | null {
  const isEncodable = segments.length > 2 && segments.length <= MAX_SEGMENTS && segments.every((segment) => (segment & 15) > 0 && segment >> 4 <= MAX_TURN_CODE)

  if (!isEncodable || !isClosed(segments)) return 'open'

  if (turnsBackAtStart(segments)) return 'sharp'

  const { lengthM } = turnsAndLength(segments)

  if (lengthM < MIN_LENGTH_M || lengthM > MAX_LENGTH_M) return 'size'

  if (!Number.isInteger(laps) || laps < 1 || laps > MAX_LAPS || profileOf(segments).lapTicks * laps > MAX_RACE_STEPS) return 'laps'

  if (narrowestGapPixels(loopPath(segments)) < MIN_ROAD_GAP_PIXELS) return 'touch'

  if (isRealCircuit(segments)) return 'real_circuit'

  return null
}

const foldName = (name: string): string =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/[^a-z ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

export const nameKey = (name: string): string =>
  name
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/[1l]/g, 'i')
    .replace(/3/g, 'e')
    .replace(/[^a-z0-9]/g, '') || name.trim()

export function isReservedName(name: string): boolean {
  const folded = ` ${foldName(name)} `
  const joined = folded.replace(/ /g, '')
  const words = ` ${name.toLowerCase().replace(/[^a-z0-9]+/g, ' ')} `

  return RESERVED_NAMES.some((reserved) => {
    if (reserved.length < SHORT_NAME_LENGTH) return words.includes(` ${reserved} `) || folded.includes(` ${reserved} `)

    return folded.includes(reserved) || joined.includes(reserved.replace(/ /g, ''))
  })
}
