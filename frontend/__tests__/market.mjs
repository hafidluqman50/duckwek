import assert from 'node:assert/strict'
import { decodeDrawing, drawingPoints, encodeDrawing, SLOTS, surpriseShape } from '../lib/partDrawing.ts'
import { checkCircuit, maxLapsOf, repairCircuit, scaleToLength, snapDot, surpriseCircuit } from '../lib/circuit.ts'

let state = 7
const random = () => {
  state = (state * 1103515245 + 12345) % 2147483648

  return state / 2147483648
}

for (const slot of ['wings', 'tail', 'bill']) {
  for (let round = 0; round < 200; round++) {
    const drawn = { ...surpriseShape(slot, random), detailColor: '#FFC93C' }
    const encoded = encodeDrawing(slot, drawn)
    const decoded = decodeDrawing(slot, encoded)
    assert.equal(encodeDrawing(slot, decoded), encoded)
    assert.ok(encoded.length <= 2 + 52 * 2)
    drawn.shape.forEach((dot, index) => assert.ok(Math.hypot(dot[0] - decoded.shape[index][0], dot[1] - decoded.shape[index][1]) < 0.5))
  }

  const start = decodeDrawing(slot, encodeDrawing(slot, { shape: SLOTS[slot].startShape, detail: [[1, 1], [2, 2]], detailColor: '#FF7AB6' }))
  assert.equal(start.detail.length, 0, 'fewer than three detail dots are left out')
  assert.equal(drawingPoints(slot, start).detail, '')
}

assert.equal(decodeDrawing('tail', '0x'), null)

let accepted = 0

for (let round = 0; round < 1000; round++) {
  const count = 6 + Math.floor(random() * 7)
  const dots = scaleToLength(Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * 2 * Math.PI
    const reach = 260 * (0.7 + random() * 0.6)

    return [Math.cos(angle) * reach * 1.4, Math.sin(angle) * reach]
  }))
  const check = checkCircuit(dots, true)

  if (!check.problem) accepted++

  if (check.segments) assert.match(check.segments, /^0x([0-6][1-9a-f])+$/)

  assert.ok(maxLapsOf(check.lapTicks) * check.lapTicks <= 160)
}

assert.ok(accepted > 900, `own loops without a road problem: ${accepted} of 1000`)
assert.deepEqual(snapDot([100, 4], [[0, 0]]).map(Math.round), [100, 0])
assert.equal(checkCircuit([[-90, 0], [90, 0]], false).problem, null)

for (let round = 0; round < 50; round++) assert.equal(checkCircuit(surpriseCircuit(random), true).problem, null)

const crossed = [[0, 0], [400, 300], [400, 0], [0, 300]]
assert.equal(checkCircuit(scaleToLength(crossed), true).problem, 'touch')

let questions = 0
const repaired = await repairCircuit(scaleToLength(crossed), async () => ++questions > 3, random)
assert.equal(checkCircuit(repaired, true).problem, null)
assert.equal(await repairCircuit(surpriseCircuit(random), async () => (questions++, false), random), null)
assert.ok(questions < 40, `questions to the server: ${questions}`)
console.log(`market ok, ${accepted} of 1000 loops usable at once`)
