import { walk } from './Segments'

export type Point = [number, number]

const CURVE_POINTS = 8
const UNITS_PER_METRE = 100
const midpoint = (from: Point, to: Point): Point => [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]

export function cornersOf(segments: number[]): Point[] {
  const { xCoordinates, yCoordinates } = walk(segments)

  return xCoordinates.map((x, index) => [x / UNITS_PER_METRE, yCoordinates[index] / UNITS_PER_METRE])
}

export function loopPath(segments: number[]): Point[] {
  const corners = cornersOf(segments)
  const cornerCount = corners.length - 1
  const path: Point[] = []
  let start = midpoint(corners[cornerCount - 1], corners[0])

  for (let index = 0; index < cornerCount; index++) {
    const end = midpoint(corners[index], corners[(index + 1) % cornerCount])

    for (let step = 0; step < CURVE_POINTS; step++) {
      const along = step / CURVE_POINTS
      const remaining = 1 - along
      path.push([
        remaining * remaining * start[0] + 2 * remaining * along * corners[index][0] + along * along * end[0],
        remaining * remaining * start[1] + 2 * remaining * along * corners[index][1] + along * along * end[1],
      ])
    }

    start = end
  }

  return path
}
