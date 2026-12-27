export type Dot = [number, number]
export type RoadProblem = 'touch' | 'sharp' | 'size' | 'open'

export interface CircuitCheck {
  path: Dot[]
  lengthM: number
  lapTicks: number
  segments: `0x${string}` | null
  problem: RoadProblem | null
  at: Dot | null
  roadWidth: number
}

interface Piece { heading: number; length: number }
interface Road extends Piece { turn: number }

export const MAX_DOTS = 24
export const START_DOTS: Dot[] = [[-90, 0], [90, 0]]
const STEP = 20
const HEADINGS: Dot[] = [[1, 0], [0.71, 0.71], [0, 1], [-0.71, 0.71], [-1, 0], [-0.71, -0.71], [0, -1], [0.71, -0.71]]
const TURN_CODES: Record<number, number> = { 0: 0, [-1]: 1, 1: 2, [-2]: 3, 2: 4, [-3]: 5, 3: 6 }
const TURNS_BY_CODE = [0, -1, 1, -2, 2, -3, 3]
const U_TURN = -4
const MAX_ROAD_STEPS = 15
const MAX_ROADS = 96
const CORNER_STEPS = 4
const CURVE_POINTS = 8
const MIN_LENGTH_M = 1_000
const MAX_LENGTH_M = 4_100
const MAX_RACE_STEPS = 160
const MAX_LAPS = 9
const METRES_PER_TICK = 51.4
const MIN_ROAD_GAP_PIXELS = 90
const SNAP_ANGLE = 0.12
const SNAP_MIN_DISTANCE = 30
const STARTERS = ['134a2c4f2b64342823', '34442d67384b49176a', '673367154a683b6a15', '291726651f6a1b4523', '376e462314663a454b', '134535266f336f4a48', '4f641d48683338432c']
const STARTER_SCALE = 1.45

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))
const midpoint = (from: Dot, to: Dot): Dot => [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]
const turnBetween = (from: number, to: number) => ((to - from + 12) % 8) - 4
export const distance = (from: Dot, to: Dot) => Math.hypot(from[0] - to[0], from[1] - to[1])

function nearestOnLine(point: Dot, from: Dot, to: Dot): Dot {
  const deltaX = to[0] - from[0]
  const deltaY = to[1] - from[1]
  const lengthSquared = deltaX * deltaX + deltaY * deltaY
  const along = lengthSquared ? clamp(((point[0] - from[0]) * deltaX + (point[1] - from[1]) * deltaY) / lengthSquared, 0, 1) : 0

  return [from[0] + deltaX * along, from[1] + deltaY * along]
}

export const distanceToLine = (point: Dot, from: Dot, to: Dot) => distance(point, nearestOnLine(point, from, to))

export function boundsOf(points: Dot[]): [number, number, number, number] {
  const xs = points.map((point) => point[0])
  const ys = points.map((point) => point[1])
  const left = Math.min(...xs)
  const top = Math.min(...ys)

  return [left, top, Math.max(...xs) - left, Math.max(...ys) - top]
}

function piecesBetween(deltaX: number, deltaY: number, isLast: boolean): Piece[][] {
  let angle = Math.atan2(deltaY, deltaX) / (Math.PI / 4)

  if (angle < 0) angle += 8

  const first = Math.floor(angle + 1e-9) % 8
  const second = (first + 1) % 8
  const [firstX, firstY] = HEADINGS[first]
  const [secondX, secondY] = HEADINGS[second]
  const determinant = firstX * secondY - firstY * secondX
  let firstSteps = Math.round((deltaX * secondY - deltaY * secondX) / determinant)
  let secondSteps = Math.round((firstX * deltaY - firstY * deltaX) / determinant)

  if (!isLast && secondSteps <= 1 && firstSteps > 5) secondSteps = 0

  if (!isLast && firstSteps <= 1 && secondSteps > 5) firstSteps = 0

  const alongFirst = { heading: first, length: firstSteps }
  const alongSecond = { heading: second, length: secondSteps }

  if (firstSteps <= 0 && secondSteps <= 0) return []

  if (firstSteps <= 0) return [[alongSecond]]

  if (secondSteps <= 0) return [[alongFirst]]

  const options = [[alongFirst, alongSecond], [alongSecond, alongFirst]]

  if (firstSteps > 3) options.push([{ heading: first, length: Math.ceil(firstSteps / 2) }, alongSecond, { heading: first, length: Math.floor(firstSteps / 2) }])

  if (secondSteps > 3) options.push([{ heading: second, length: Math.ceil(secondSteps / 2) }, alongFirst, { heading: second, length: Math.floor(secondSteps / 2) }])

  return options
}

function bowOf(pieces: Piece[]): number {
  if (pieces.length < 2) return 0

  const end = pieces.reduce<Dot>(([x, y], piece) => [x + HEADINGS[piece.heading][0] * piece.length, y + HEADINGS[piece.heading][1] * piece.length], [0, 0])
  const length = Math.hypot(...end)
  let position: Dot = [0, 0]
  let widest = 0

  for (const piece of pieces) {
    position = [position[0] + HEADINGS[piece.heading][0] * piece.length, position[1] + HEADINGS[piece.heading][1] * piece.length]
    widest = Math.max(widest, Math.abs(position[0] * end[1] - position[1] * end[0]) / length)
  }

  return widest
}

function keepCornersOnDots(pieces: Piece[]): Piece[] {
  const first = pieces[0]

  if (pieces.length === 1) {
    if (first.length > 2 * CORNER_STEPS + 1) return [{ ...first, length: CORNER_STEPS }, { ...first, length: first.length - 2 * CORNER_STEPS }, { ...first, length: CORNER_STEPS }]

    if (first.length <= 5) return pieces

    const half = first.length >> 1

    return [{ ...first, length: half }, { ...first, length: first.length - half }]
  }

  const last = pieces[pieces.length - 1]
  const start = first.length > CORNER_STEPS + 2 ? [{ ...first, length: CORNER_STEPS }, { ...first, length: first.length - CORNER_STEPS }] : [first]
  const end = last.length > CORNER_STEPS + 2 ? [{ ...last, length: last.length - CORNER_STEPS }, { ...last, length: CORNER_STEPS }] : [last]

  return [...start, ...pieces.slice(1, -1), ...end]
}

interface Choice { pieces: Piece[]; cost: number; chosen: Piece[][] }

const turnCost = (from: Piece[], to: Piece[]) => {
  const turn = turnBetween(from[from.length - 1].heading, to[0].heading)

  return turn === U_TURN ? 500 : turn * turn
}
const cheapest = (choices: Choice[]) => choices.reduce((best, choice) => (choice.cost < best.cost ? choice : best))

function smoothestChoice(stretches: Piece[][][], closed: boolean): Piece[][] {
  const finals = stretches[0].map((first) => {
    let choices: Choice[] = [{ pieces: first, cost: bowOf(first) * 1.5, chosen: [first] }]

    for (const options of stretches.slice(1)) {
      choices = options.map((pieces) => cheapest(choices.map((previous) => ({ pieces, cost: previous.cost + turnCost(previous.pieces, pieces) + bowOf(pieces) * 1.5, chosen: [...previous.chosen, pieces] }))))
    }

    return cheapest(choices.map((choice) => ({ ...choice, cost: choice.cost + (closed ? turnCost(choice.pieces, first) : 0) })))
  })

  return cheapest(finals).chosen
}

function roadsThrough(points: Dot[], closed: boolean): Road[] {
  const stretches: Piece[][][] = []
  const stretchCount = closed ? points.length : points.length - 1
  let x = points[0][0] / STEP
  let y = points[0][1] / STEP

  for (let index = 0; index < stretchCount; index++) {
    const target = points[(index + 1) % points.length]
    const options = piecesBetween(target[0] / STEP - x, target[1] / STEP - y, closed && index === stretchCount - 1)

    if (!options.length) continue

    for (const piece of options[0]) {
      x += HEADINGS[piece.heading][0] * piece.length
      y += HEADINGS[piece.heading][1] * piece.length
    }

    stretches.push(options)
  }

  if (!stretches.length) return []

  const chosen = smoothestChoice(stretches, closed)
  const pieces = chosen.flatMap((stretch) => (closed || chosen.length > 1 ? keepCornersOnDots(stretch) : stretch))
  const roads: Road[] = []
  let heading = pieces[0].heading

  for (const piece of pieces) {
    let turn = turnBetween(heading, piece.heading)
    let left = piece.length

    while (left > 0) {
      const length = left <= MAX_ROAD_STEPS ? left : left < MAX_ROAD_STEPS + 3 ? left - 4 : MAX_ROAD_STEPS
      roads.push({ heading: piece.heading, turn, length })
      turn = 0
      left -= length
    }

    heading = piece.heading
  }

  return roads
}

function cornersOf(roads: Piece[], start: Dot): Dot[] {
  const corners: Dot[] = [[...start]]

  for (const road of roads) {
    const [x, y] = corners[corners.length - 1]
    corners.push([x + HEADINGS[road.heading][0] * road.length * STEP, y + HEADINGS[road.heading][1] * road.length * STEP])
  }

  return corners
}

const curvePoint = (from: Dot, control: Dot, to: Dot, along: number): Dot => {
  const remaining = 1 - along

  return [0, 1].map((axis) => remaining * remaining * from[axis] + 2 * remaining * along * control[axis] + along * along * to[axis]) as Dot
}

function closedPath(corners: Dot[]): Dot[] {
  const count = corners.length - 1
  const path: Dot[] = []
  let from = midpoint(corners[count - 1], corners[0])

  for (let index = 0; index < count; index++) {
    const to = midpoint(corners[index], corners[(index + 1) % count])

    for (let step = 0; step < CURVE_POINTS; step++) path.push(curvePoint(from, corners[index], to, step / CURVE_POINTS))

    from = to
  }

  return path
}

function openPath(corners: Dot[]): Dot[] {
  if (corners.length < 3) return corners

  let from = midpoint(corners[0], corners[1])
  const path: Dot[] = [corners[0], from]

  for (let index = 1; index < corners.length - 1; index++) {
    const to = midpoint(corners[index], corners[index + 1])

    for (let step = 1; step <= CURVE_POINTS; step++) path.push(curvePoint(from, corners[index], to, step / CURVE_POINTS))

    from = to
  }

  return [...path, corners[corners.length - 1]]
}

function stageScale(path: Dot[]): number {
  const [, , width, height] = boundsOf(path)

  return Math.min(1_620 / Math.max(width, height, 600), 780 / Math.max(Math.min(width, height), 300))
}

export function narrowestGap(path: Dot[], minAlongRoad: number): { gap: number; at: Dot | null } {
  const covered = [0]
  path.forEach((point, index) => covered.push(covered[index] + distance(point, path[(index + 1) % path.length])))
  const total = covered[path.length]
  let gap = Infinity
  let at: Dot | null = null

  for (let index = 0; index < path.length; index += 2) {
    for (let other = 0; other < path.length; other++) {
      const alongRoad = Math.abs(covered[index] - covered[other])

      if (Math.min(alongRoad, total - alongRoad) < minAlongRoad) continue

      const nearest = nearestOnLine(path[index], path[other], path[(other + 1) % path.length])
      const apart = distance(path[index], nearest)

      if (apart < gap) {
        gap = apart
        at = midpoint(path[index], nearest)
      }
    }
  }

  return { gap, at }
}

function segmentsOf(roads: Road[]): `0x${string}` | null {
  const [, , width, height] = boundsOf(cornersOf(roads, [0, 0]))
  const rotations = height > width ? [2, -2] : [0, 4]

  for (const rotation of rotations) {
    const firstTurn = turnBetween(0, (roads[0].heading + rotation + 8) % 8)

    if (firstTurn !== U_TURN) return `0x${roads.map((road, index) => ((TURN_CODES[index ? road.turn : firstTurn] << 4) | road.length).toString(16).padStart(2, '0')).join('')}`
  }

  return null
}

const loopFromFirstRoad = (dots: Dot[]): Dot[] => [midpoint(dots[0], dots[1]), ...dots.slice(1), dots[0]]

export function checkCircuit(dots: Dot[], closed: boolean): CircuitCheck {
  const points = closed ? loopFromFirstRoad(dots) : dots
  const roads = roadsThrough(points, closed)
  const corners = cornersOf(roads, points[0])
  const lengthM = roads.reduce((sum, road) => sum + road.length * STEP, 0)
  const path = closed && roads.length > 2 ? closedPath(corners) : openPath(corners)
  const scale = stageScale(path)
  const check: CircuitCheck = { path, lengthM, lapTicks: Math.round(clamp(lengthM / METRES_PER_TICK, 20, 80)), segments: null, problem: null, at: null, roadWidth: MIN_ROAD_GAP_PIXELS / 1.3 / scale }

  if (!closed) return check

  if (roads.length <= 2) return { ...check, problem: 'open' }

  const sharp = roads.findIndex((road, index) => index > 0 && road.turn === U_TURN)
  const turnsBackAtStart = turnBetween(roads[roads.length - 1].heading, roads[0].heading) === U_TURN

  if (sharp > 0 || turnsBackAtStart) return { ...check, problem: 'sharp', at: corners[Math.max(sharp, 0)] }

  if (lengthM < MIN_LENGTH_M || lengthM > MAX_LENGTH_M) return { ...check, problem: 'size' }

  const end = corners[corners.length - 1]

  if (roads.length > MAX_ROADS || Math.max(Math.abs(end[0] - corners[0][0]), Math.abs(end[1] - corners[0][1])) > STEP) return { ...check, problem: 'open' }

  const segments = segmentsOf(roads)
  const { gap, at } = narrowestGap(path, Math.max(170, (2.2 * MIN_ROAD_GAP_PIXELS) / scale))

  if (!segments) return { ...check, problem: 'open' }

  if (gap * scale < MIN_ROAD_GAP_PIXELS) return { ...check, segments, problem: 'touch', at }

  return { ...check, segments }
}

export const maxLapsOf = (lapTicks: number) => clamp(Math.floor(MAX_RACE_STEPS / lapTicks), 1, MAX_LAPS)

export function snapDot(dot: Dot, neighbours: Dot[]): Dot {
  let snapped = dot
  let smallest = SNAP_ANGLE

  for (const neighbour of neighbours) {
    const deltaX = dot[0] - neighbour[0]
    const deltaY = dot[1] - neighbour[1]

    if (Math.hypot(deltaX, deltaY) < SNAP_MIN_DISTANCE) continue

    const angle = Math.atan2(deltaY, deltaX)
    const straight = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4)

    if (Math.abs(angle - straight) >= smallest) continue

    smallest = Math.abs(angle - straight)
    const along = deltaX * Math.cos(straight) + deltaY * Math.sin(straight)
    snapped = [neighbour[0] + along * Math.cos(straight), neighbour[1] + along * Math.sin(straight)]
  }

  return snapped
}

export function scaleToLength(dots: Dot[]): Dot[] {
  const { lengthM } = checkCircuit(dots, true)
  const scale = lengthM > MAX_LENGTH_M ? (MAX_LENGTH_M * 0.96) / lengthM : lengthM > 0 && lengthM < MIN_LENGTH_M ? (MIN_LENGTH_M * 1.06) / lengthM : 1

  return scale === 1 ? dots : dots.map(([x, y]) => [x * scale, y * scale])
}

export function surpriseCircuit(random: () => number = Math.random): Dot[] {
  const segments = STARTERS[Math.floor(random() * STARTERS.length)].match(/../g)!.map((pair) => parseInt(pair, 16))
  const side = random() < 0.5 ? -1 : 1
  let heading = 0
  const pieces = segments.map((segment) => {
    heading = (heading + TURNS_BY_CODE[segment >> 4] * side + 8) % 8

    return { heading, length: segment & 15 }
  })
  const dots = cornersOf(pieces, [0, 0]).slice(0, -1).map(([x, y]): Dot => [x * STARTER_SCALE, y * STARTER_SCALE])
  const longest = dots.reduce((best, dot, index) => (distance(dot, dots[(index + 1) % dots.length]) > distance(dots[best], dots[(best + 1) % dots.length]) ? index : best), 0)

  return scaleToLength([...dots.slice(longest), ...dots.slice(0, longest)])
}

function* repairIdeas(dots: Dot[], random: () => number): Generator<{ round: number; dots: Dot[] }> {
  const [left, top, width, height] = boundsOf(dots)
  const size = Math.max(width, height)
  const middle: Dot = [left + width / 2, top + height / 2]
  const nudge = (amount: number) => (random() - 0.5) * 2 * amount * size
  let round = 0

  for (const amount of [0.03, 0.05, 0.08, 0.12, 0.17]) {
    round++

    for (let attempt = 0; attempt < 10; attempt++) yield { round, dots: dots.map(([x, y]) => [x + nudge(amount), y + nudge(amount)]) }
  }

  const area = dots.reduce((sum, dot, index) => {
    const next = dots[(index + 1) % dots.length]

    return sum + dot[0] * next[1] - next[0] * dot[1]
  }, 0)
  const direction = area < 0 ? -1 : 1
  const startAngle = Math.atan2(dots[0][1] - middle[1], dots[0][0] - middle[0])

  for (let blend = 0.2; blend < 1; blend += 0.08) {
    round++

    for (let attempt = 0; attempt < 6; attempt++) {
      yield {
        round,
        dots: dots.map(([x, y], index) => {
          const angle = startAngle + ((direction * index) / dots.length) * 2 * Math.PI
          const reach = size * (0.32 + random() * 0.22)

          return [x * (1 - blend) + (middle[0] + Math.cos(angle) * reach) * blend, y * (1 - blend) + (middle[1] + Math.sin(angle) * reach) * blend]
        }),
      }
    }
  }
}

export async function repairCircuit(dots: Dot[], isAccepted: (segments: `0x${string}`) => Promise<boolean>, random: () => number = Math.random): Promise<Dot[] | null> {
  let askedInRound = 0

  for (const idea of repairIdeas(dots, random)) {
    if (idea.round === askedInRound) continue

    const candidate = scaleToLength(idea.dots)
    const { problem, segments } = checkCircuit(candidate, true)

    if (problem || !segments) continue

    askedInRound = idea.round

    if (await isAccepted(segments)) return candidate
  }

  return null
}

export function fitBounds([left, top, width, height]: [number, number, number, number], frameWidth: number, frameHeight: number, margin: number, foot = 0): [number, number, number, number] {
  const scale = Math.max(width / (frameWidth - 2 * margin), height / (frameHeight - 2 * margin - foot))

  return [left + width / 2 - (frameWidth * scale) / 2, top + height / 2 - ((frameHeight - foot) * scale) / 2, frameWidth * scale, frameHeight * scale]
}

export const pathToSvg = (path: Dot[], closed: boolean) => `M${path.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}${closed ? 'Z' : ''}`
