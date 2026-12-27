export type PartSlot = 'wings' | 'tail' | 'bill'
export type Dot = [number, number]
export interface PartDrawing { shape: Dot[]; detail: Dot[]; detailColor: string }
export interface SlotFrame { label: string; background: string; viewBox: [number, number, number, number]; joints: [Dot, Dot]; startShape: Dot[] }

export const MAX_DOTS = 12
const MIN_DETAIL_DOTS = 3
const HEADER_BYTES = 4
const FULL_BYTE = 255
const MAX_HEIGHT_BYTE = 182

export const SLOTS: Record<PartSlot, SlotFrame> = {
  wings: { label: 'Wings', background: '#7CC6FE', viewBox: [33, 8, 119, 85], joints: [[58, 66], [90, 74]], startShape: [[98, 34], [110, 40]] },
  tail: { label: 'Tail', background: '#FF7AB6', viewBox: [-24, 34, 98, 70], joints: [[36, 64], [38, 84]], startShape: [[6, 52], [16, 72], [6, 92]] },
  bill: { label: 'Bill', background: '#B8F35A', viewBox: [94, 12, 70, 50], joints: [[118, 30], [118, 48]], startShape: [[147, 39]] },
}

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))
const toHex = (value: number) => value.toString(16).padStart(2, '0')
const joinPoints = (dots: Dot[]) => dots.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

export function encodeDrawing(slot: PartSlot, drawing: PartDrawing): `0x${string}` {
  const [left, top, width] = SLOTS[slot].viewBox
  const detail = drawing.detail.length < MIN_DETAIL_DOTS ? [] : drawing.detail
  const positions = [...drawing.shape, ...detail].map(([x, y]) => toHex(clamp(Math.round(((x - left) * FULL_BYTE) / width), 0, FULL_BYTE)) + toHex(clamp(Math.round(((y - top) * FULL_BYTE) / width), 0, MAX_HEIGHT_BYTE)))

  return `0x${drawing.detailColor.slice(1).toLowerCase()}${toHex(drawing.shape.length)}${positions.join('')}`
}

export function decodeDrawing(slot: PartSlot, drawing: string): PartDrawing | null {
  const bytes = (drawing.replace(/^0x/, '').match(/../g) ?? []).map((pair) => parseInt(pair, 16))

  if (bytes.length <= HEADER_BYTES) return null

  const [left, top, width] = SLOTS[slot].viewBox
  const dots: Dot[] = []

  for (let index = HEADER_BYTES; index + 1 < bytes.length; index += 2) dots.push([left + (bytes[index] * width) / FULL_BYTE, top + (bytes[index + 1] * width) / FULL_BYTE])

  return { shape: dots.slice(0, bytes[3]), detail: dots.slice(bytes[3]), detailColor: `#${bytes.slice(0, 3).map(toHex).join('').toUpperCase()}` }
}

export function drawingPoints(slot: PartSlot, drawing: PartDrawing): { shape: string; detail: string } {
  const [first, last] = SLOTS[slot].joints

  return { shape: joinPoints([first, ...drawing.shape, last]), detail: drawing.detail.length < MIN_DETAIL_DOTS ? '' : joinPoints(drawing.detail) }
}

const SURPRISE: Record<PartSlot, { from: number; to: number; long: number; short: number }> = {
  wings: { from: -2.6, to: 0.1, long: 52, short: 26 },
  tail: { from: 4.2, to: 2.05, long: 44, short: 22 },
  bill: { from: -1.15, to: 1.15, long: 34, short: 18 },
}
const EDGE_MARGIN = 4
const DETAIL_SCALE = 0.55

export const keepInFrame = (slot: PartSlot, [x, y]: Dot, margin = EDGE_MARGIN): Dot => {
  const [left, top, width, height] = SLOTS[slot].viewBox

  return [clamp(x, left + margin, left + width - margin), clamp(y, top + margin, top + height - margin)]
}

export function surpriseShape(slot: PartSlot, random: () => number = Math.random): { shape: Dot[]; detail: Dot[] } {
  const [first, last] = SLOTS[slot].joints
  const { from, to, long, short } = SURPRISE[slot]
  const middle: Dot = [(first[0] + last[0]) / 2, (first[1] + last[1]) / 2]
  const count = 4 + Math.floor(random() * 4)
  const shape = Array.from({ length: count }, (_, index): Dot => {
    const angle = from + ((to - from) * (index + 0.5)) / count
    const reach = index % 2 ? short + random() * 6 : long * (0.8 + random() * 0.2)

    return keepInFrame(slot, [middle[0] + Math.cos(angle) * reach, middle[1] + Math.sin(angle) * reach])
  })
  const detail = [first, shape[Math.floor(count / 2)], last].map(([x, y]): Dot => [middle[0] + (x - middle[0]) * DETAIL_SCALE, middle[1] + (y - middle[1]) * DETAIL_SCALE])

  return { shape, detail }
}
