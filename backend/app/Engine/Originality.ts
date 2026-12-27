import references from './data/references.json'
import { loopPath, type Point } from './CircuitGeometry'

export interface CircuitMatch {
  apart: number
  cornerOrder: number
}

interface Direction {
  x: number[]
  y: number[]
}

interface Detail extends Direction {
  energy: number
}

export const MIN_APART = 0.12
export const MAX_CORNER_ORDER = 0.75
const OUTLINE_POINTS = 64
const DIRECTION_POINTS = 96
const SIMILAR_DIRECTION = 0.84
const ALIGN_STARTS = 4
const ALIGN_ROUNDS = 6
const START_SPACING = 5
const TINY_ENERGY = 1e-9

const clamp = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value))
const distance = (from: Point, to: Point): number => Math.hypot(from[0] - to[0], from[1] - to[1])

function spreadEvenly(loop: Point[], count: number): Point[] {
  const covered = [0]

  loop.forEach((point, index) => covered.push(covered[index] + distance(point, loop[(index + 1) % loop.length])))

  const spread: Point[] = []
  let index = 0

  for (let position = 0; position < count; position++) {
    const target = (covered[loop.length] * position) / count

    while (index < loop.length - 1 && covered[index + 1] < target) index++

    const pieceLength = covered[index + 1] - covered[index]
    const along = pieceLength ? (target - covered[index]) / pieceLength : 0
    const from = loop[index]
    const to = loop[(index + 1) % loop.length]
    spread.push([from[0] + (to[0] - from[0]) * along, from[1] + (to[1] - from[1]) * along])
  }

  return spread
}

const centreOf = (points: Point[]): Point => [points.reduce((sum, point) => sum + point[0], 0) / points.length, points.reduce((sum, point) => sum + point[1], 0) / points.length]

function normalise(loop: Point[]): Point[] {
  const points = spreadEvenly(loop, OUTLINE_POINTS)
  const centre = centreOf(points)
  const radius = Math.sqrt(points.reduce((sum, point) => sum + distance(point, centre) ** 2, 0) / points.length)

  return points.map((point) => [(point[0] - centre[0]) / radius, (point[1] - centre[1]) / radius])
}

function nearestOn(point: Point, outline: Point[]): { at: Point; squared: number } {
  let squared = Infinity
  let at = outline[0]

  for (let index = 0; index < outline.length; index++) {
    const from = outline[index]
    const to = outline[(index + 1) % outline.length]
    const deltaX = to[0] - from[0]
    const deltaY = to[1] - from[1]
    const along = clamp(((point[0] - from[0]) * deltaX + (point[1] - from[1]) * deltaY) / (deltaX * deltaX + deltaY * deltaY || 1), 0, 1)
    const candidate: Point = [from[0] + deltaX * along, from[1] + deltaY * along]
    const candidateSquared = (point[0] - candidate[0]) ** 2 + (point[1] - candidate[1]) ** 2

    if (candidateSquared < squared) {
      squared = candidateSquared
      at = candidate
    }
  }

  return { at, squared }
}

const meanGap = (points: Point[], outline: Point[]): number => points.reduce((sum, point) => sum + Math.sqrt(nearestOn(point, outline).squared), 0) / points.length

function align(points: Point[], targets: Point[]): Point[] {
  const centre = centreOf(points)
  const targetCentre = centreOf(targets)
  let cosine = 0
  let sine = 0
  let energy = 0

  points.forEach((point, index) => {
    const x = point[0] - centre[0]
    const y = point[1] - centre[1]
    const targetX = targets[index][0] - targetCentre[0]
    const targetY = targets[index][1] - targetCentre[1]
    cosine += x * targetX + y * targetY
    sine += x * targetY - y * targetX
    energy += x * x + y * y
  })
  cosine /= energy
  sine /= energy

  return points.map((point) => {
    const x = point[0] - centre[0]
    const y = point[1] - centre[1]

    return [cosine * x - sine * y + targetCentre[0], sine * x + cosine * y + targetCentre[1]]
  })
}

function overlayGap(outline: Point[], reference: Point[]): number {
  const starts: { score: number; points: Point[]; shift: number }[] = []

  for (const mirror of [1, -1]) {
    const mirrored = outline.map((point) => [point[0], point[1] * mirror] as Point)

    for (const points of [mirrored, [...mirrored].reverse()]) {
      for (let shift = 0; shift < OUTLINE_POINTS; shift++) {
        let cosine = 0
        let sine = 0

        for (let index = 0; index < OUTLINE_POINTS; index++) {
          const point = points[(index + shift) % OUTLINE_POINTS]
          const target = reference[index]
          cosine += point[0] * target[0] + point[1] * target[1]
          sine += point[0] * target[1] - point[1] * target[0]
        }

        starts.push({ score: cosine * cosine + sine * sine, points, shift })
      }
    }
  }

  starts.sort((first, second) => second.score - first.score)
  const used: { points: Point[]; shift: number }[] = []
  let best = Infinity

  for (const { points, shift } of starts) {
    const isNearUsed = used.some((start) => start.points === points && Math.min(Math.abs(start.shift - shift), OUTLINE_POINTS - Math.abs(start.shift - shift)) < START_SPACING)

    if (isNearUsed) continue

    if (used.length === ALIGN_STARTS) break

    used.push({ points, shift })
    let moved = align([...points.slice(shift), ...points.slice(0, shift)], reference)

    for (let round = 0; round < ALIGN_ROUNDS; round++) moved = align(moved, moved.map((point) => nearestOn(point, reference).at))

    best = Math.min(best, Math.max(meanGap(moved, reference), meanGap(reference, moved)))
  }

  return best
}

function directionsOf(loop: Point[]): Direction {
  const points = spreadEvenly(loop, DIRECTION_POINTS)
  const share = 1 / Math.sqrt(DIRECTION_POINTS)
  const directions: Direction = { x: [], y: [] }

  for (let index = 0; index < DIRECTION_POINTS; index++) {
    const ahead = points[(index + 2) % DIRECTION_POINTS]
    const behind = points[(index - 2 + DIRECTION_POINTS) % DIRECTION_POINTS]
    const length = distance(ahead, behind) || 1
    directions.x.push(((ahead[0] - behind[0]) / length) * share)
    directions.y.push(((ahead[1] - behind[1]) / length) * share)
  }

  return directions
}

function withoutOval(directions: Direction): Detail {
  const x = [...directions.x]
  const y = [...directions.y]

  for (let wave = -1; wave <= 1; wave++) {
    const angles = directions.x.map((_, index) => (2 * Math.PI * wave * index) / DIRECTION_POINTS)
    const real = angles.reduce((sum, angle, index) => sum + directions.x[index] * Math.cos(angle) + directions.y[index] * Math.sin(angle), 0) / DIRECTION_POINTS
    const imaginary = angles.reduce((sum, angle, index) => sum + directions.y[index] * Math.cos(angle) - directions.x[index] * Math.sin(angle), 0) / DIRECTION_POINTS
    angles.forEach((angle, index) => {
      x[index] -= real * Math.cos(angle) - imaginary * Math.sin(angle)
      y[index] -= real * Math.sin(angle) + imaginary * Math.cos(angle)
    })
  }

  return { x, y, energy: x.reduce((sum, value, index) => sum + value * value + y[index] * y[index], 0) }
}

function likeness(first: Direction, second: Direction): number {
  let best = 0

  for (const isReversed of [false, true]) {
    const turnedX = isReversed ? [...second.x].reverse() : second.x
    const turnedY = isReversed ? [...second.y].reverse() : second.y

    for (let shift = 0; shift < DIRECTION_POINTS; shift++) {
      let straightX = 0
      let straightY = 0
      let crossedX = 0
      let crossedY = 0

      for (let index = 0; index < DIRECTION_POINTS; index++) {
        const otherX = turnedX[(index + shift) % DIRECTION_POINTS]
        const otherY = turnedY[(index + shift) % DIRECTION_POINTS]
        straightX += first.x[index] * otherX
        straightY += first.y[index] * otherY
        crossedX += first.x[index] * otherY
        crossedY += first.y[index] * otherX
      }

      best = Math.max(best, (straightX + straightY) ** 2 + (crossedY - crossedX) ** 2, (straightX - straightY) ** 2 + (crossedY + crossedX) ** 2)
    }
  }

  return Math.sqrt(best)
}

const pointOf = (encoded: string): Point => [parseInt(encoded.slice(0, 2), 16) - 128, parseInt(encoded.slice(2), 16) - 128]

function decodeDirections(encoded: string): Direction {
  const angles = encoded.match(/../g)!.map((byte) => (parseInt(byte, 16) / 256) * 2 * Math.PI)
  const share = 1 / Math.sqrt(DIRECTION_POINTS)

  return { x: angles.map((angle) => Math.cos(angle) * share), y: angles.map((angle) => Math.sin(angle) * share) }
}

const REAL_CIRCUITS = references.map((reference) => {
  const directions = decodeDirections(reference.directions)

  return { outline: normalise(reference.outline.match(/..../g)!.map(pointOf)), directions, detail: withoutOval(directions) }
})

export function closestCircuit(segments: number[]): CircuitMatch {
  const loop = loopPath(segments)
  const outline = normalise(loop)
  const directions = directionsOf(loop)
  const detail = withoutOval(directions)
  let apart = Infinity
  let cornerOrder = 0

  for (const circuit of REAL_CIRCUITS) {
    apart = Math.min(apart, overlayGap(outline, circuit.outline))

    if (likeness(directions, circuit.directions) < SIMILAR_DIRECTION) continue

    cornerOrder = Math.max(cornerOrder, likeness(detail, circuit.detail) / Math.sqrt(Math.max(detail.energy * circuit.detail.energy, TINY_ENERGY)))
  }

  return { apart, cornerOrder }
}

export function isRealCircuit(segments: number[]): boolean {
  const match = closestCircuit(segments)

  return match.apart < MIN_APART || match.cornerOrder >= MAX_CORNER_ORDER
}
