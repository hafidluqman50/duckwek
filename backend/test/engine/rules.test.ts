import assert from 'node:assert/strict'
import references from '../../app/Engine/data/references.json'
import { layoutProblem, isReservedName, nameKey } from '../../app/Engine/CircuitRules'
import { closestCircuit, isRealCircuit } from '../../app/Engine/Originality'
import { fitOf, isDrawing, partProblem } from '../../app/Engine/PartRules'

const STARTERS = ['134a2c4f2b64342823', '34442d67384b49176a', '673367154a683b6a15', '291726651f6a1b4523', '376e462314663a454b', '134535266f336f4a48', '4f641d48683338432c']
const bytesOf = (hex: string): number[] => hex.match(/../g)!.map((byte) => parseInt(byte, 16))
const mirror = (segments: number[]): number[] => segments.map((segment) => ((([0, 2, 1, 4, 3, 6, 5][segment >> 4] ?? 0) << 4) | (segment & 15)))

assert.equal(references.length, 40)

for (const starter of STARTERS) {
  assert.equal(layoutProblem(bytesOf(starter), 1), null, `${starter} is an own loop`)
  assert.ok(Math.abs(closestCircuit(bytesOf(starter)).apart - closestCircuit(mirror(bytesOf(starter))).apart) < 0.01, 'a mirrored loop scores the same')
}

assert.equal(layoutProblem([0x0f, 0x0f, 0x0f], 1), 'open')
assert.equal(layoutProblem(bytesOf(STARTERS[0]), 9), 'laps')
assert.equal(layoutProblem([0x05, 0x45, 0x45, 0x45], 1), 'size')
assert.equal(isRealCircuit(bytesOf(STARTERS[1])), false)

for (const name of ['Red Bull Ring', 'R3d Bull', 'Spa', 'Fórmula X', 'F1 Wing']) assert.ok(isReservedName(name), name)

for (const [first, second] of [['Turbo Tail', 'TURB0  TaiI'], ['Loop-3', 'loop e']]) assert.equal(nameKey(first), nameKey(second))

for (const [first, second] of [['Loop 2', 'Loop 4'], ['!!!', '???']]) assert.notEqual(nameKey(first), nameKey(second))

for (const name of ['Space Loop', 'Sambal Tail', 'Angkringan Loop']) assert.ok(!isReservedName(name), name)

const drawing = '0xffc93c0878246d44341f49531a684e7844a772878d58535e8d78'
const part = { speed: 2, weight: -1, boost: -1, name: 'Sambal Tail', drawing, price: 1_000_000n }
assert.equal(partProblem(part), null)
assert.equal(partProblem({ ...part, boost: 0 }), 'stats')
assert.equal(partProblem({ ...part, weight: -3 }), 'stats')
assert.equal(partProblem({ ...part, price: 999_999n }), 'price')
for (const name of ['Sambal 🔥', '<><>', 'Merapi< Ring', 'A&B', "A'B", 'A"B', 'A\\B', '!!!', '   ']) assert.equal(partProblem({ ...part, name }), 'name', name)

assert.equal(partProblem({ ...part, name: 'Wing 2.0!' }), null)

for (const broken of ['0x', '0xffc93c00', '0xffc93c0210', '0xffc93c0110', '0xffc93c0110ff', '0xffc93c011010202020', '0xffc93c01101020203030']) assert.ok(!isDrawing(broken), broken)

const kali = { segments: '0x0f4c3d4c3d4c3d', profile: { lapTicks: 35 }, laps: 1 }
const merapi = { segments: '0x0a45092a2b0d4c2c2c', profile: { lapTicks: 37 }, laps: 2 }
const measured: [string, number, number, number, number, number][] = [
  ['Layangan Wings', 2, -2, 0, 1, 3],
  ['Turbo Tail', -1, -1, 2, 2, 2],
  ['Iron Bill', -2, 1, 1, 2, 1],
]

for (const [name, speed, weight, boost, onKali, onMerapi] of measured) assert.deepEqual([fitOf({ speed, weight, boost }, kali), fitOf({ speed, weight, boost }, merapi)], [onKali, onMerapi], name)

for (let speed = -2; speed <= 2; speed++) {
  for (let weight = -2; weight <= 2; weight++) {
    for (let boost = -2; boost <= 2; boost++) {
      if (speed + weight + boost > 0) continue

      const isStrongEverywhere = fitOf({ speed, weight, boost }, kali) === 3 && fitOf({ speed, weight, boost }, merapi) === 3
      assert.ok(!isStrongEverywhere, `${speed}/${weight}/${boost} must not be strong on both platform circuits`)
    }
  }
}

console.log('PASS rules')
