'use client'

import { useRef, useState, type PointerEvent } from 'react'
import { Button } from '@/components/ui/kit'
import { distance, distanceToLine, type Dot } from '@/lib/circuit'
import { drawingPoints, keepInFrame, MAX_DOTS, SLOTS, surpriseShape, type PartSlot } from '@/lib/partDrawing'
import type { PartPower } from '@/http/shop/shopApi'
import { Heading, ToolButton } from './pieces'

export interface PartDraft {
  slot: PartSlot
  shape: Dot[]
  detail: Dot[]
  color: string
  detailColor: string
  power: PartPower
  name: string
  priceUsdc: number
}

type Layer = 'shape' | 'detail'
interface Drag { index: number; offset: Dot; from: Dot; hasMoved: boolean; before: Pick<PartDraft, Layer> }

const FRAME_WIDTH = 350
const TOUCH_RADIUS = 24
const DRAG_START = 4
const FRAME_MARGIN = 3
const PART_COLORS: [string, string][] = [['#FFFFFF', 'White'], ['#FFC93C', 'Yellow'], ['#FF9F1C', 'Orange'], ['#F25F5C', 'Red'], ['#FF7AB6', 'Pink'], ['#836EF9', 'Purple'], ['#7CC6FE', 'Sky'], ['#2D7FF9', 'Blue'], ['#4ED1C5', 'Teal'], ['#B8F35A', 'Lime'], ['#9AA3B8', 'Grey'], ['#1E1446', 'Ink']]
const SURPRISE_COLORS = ['#FFFFFF', '#FFC93C', '#FF9F1C', '#F25F5C', '#FF7AB6', '#836EF9', '#2D7FF9', '#4ED1C5', '#B8F35A']

export const emptyPart = (): PartDraft => ({ slot: 'tail', shape: SLOTS.tail.startShape, detail: [], color: '#F25F5C', detailColor: '#FFC93C', power: { speed: 0, weight: 0, boost: 0 }, name: '', priceUsdc: 3 })

export const pointerPosition = (event: PointerEvent<SVGSVGElement>): Dot => {
  const position = new DOMPoint(event.clientX, event.clientY).matrixTransform(event.currentTarget.getScreenCTM()!.inverse())

  return [position.x, position.y]
}

function placeForNewDot(dots: Dot[], layer: Layer, slot: PartSlot, position: Dot): number {
  if (layer === 'detail' && dots.length < 3) return dots.length

  const [first, last] = SLOTS[slot].joints
  const outline = layer === 'detail' ? [...dots, dots[0]] : [first, ...dots, last]
  const gaps = outline.slice(1).map((dot, index) => distanceToLine(position, outline[index], dot))
  const nearest = gaps.indexOf(Math.min(...gaps))

  return layer === 'detail' ? nearest + 1 : nearest
}

export function DrawPart({ draft, onChange, onNext }: { draft: PartDraft; onChange: (change: Partial<PartDraft> | ((current: PartDraft) => Partial<PartDraft>)) => void; onNext: () => void }) {
  const [layer, setLayer] = useState<Layer>('shape')
  const [selected, setSelected] = useState<number | null>(null)
  const [history, setHistory] = useState<Pick<PartDraft, Layer>[]>([])
  const drag = useRef<Drag | null>(null)
  const { viewBox, joints, background } = SLOTS[draft.slot]
  const unit = viewBox[2] / FRAME_WIDTH
  const dots = draft[layer]
  const points = drawingPoints(draft.slot, draft)
  const current = { shape: draft.shape, detail: draft.detail }
  const canRemove = selected !== null && dots.length > (layer === 'shape' ? 1 : 0)
  const chosenColor = layer === 'shape' ? draft.color : draft.detailColor

  const pickSlot = (slot: PartSlot) => {
    onChange({ slot, shape: SLOTS[slot].startShape, detail: [] })
    setLayer('shape')
    setSelected(null)
    setHistory([])
  }

  const press = (event: PointerEvent<SVGSVGElement>) => {
    if (event.button) return

    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const position = pointerPosition(event)
    const distances = dots.map((dot) => distance(dot, position))
    const nearest = distances.indexOf(Math.min(...distances))

    if (nearest >= 0 && distances[nearest] < TOUCH_RADIUS * unit) {
      drag.current = { index: nearest, offset: [dots[nearest][0] - position[0], dots[nearest][1] - position[1]], from: position, hasMoved: false, before: current }

      return
    }

    if (dots.length >= MAX_DOTS) return

    const index = placeForNewDot(dots, layer, draft.slot, position)
    drag.current = { index, offset: [0, 0], from: position, hasMoved: true, before: current }
    onChange({ [layer]: [...dots.slice(0, index), keepInFrame(draft.slot, position, FRAME_MARGIN), ...dots.slice(index)] })
    setSelected(null)
  }

  const move = (event: PointerEvent<SVGSVGElement>) => {
    const held = drag.current

    if (!held) return

    const position = pointerPosition(event)

    if (!held.hasMoved && distance(position, held.from) < DRAG_START * unit) return

    held.hasMoved = true
    const moved = keepInFrame(draft.slot, [position[0] + held.offset[0], position[1] + held.offset[1]], FRAME_MARGIN)
    onChange((latest) => ({ [layer]: latest[layer].map((dot, index) => (index === held.index ? moved : dot)) }))
    setSelected(null)
  }

  const release = () => {
    const held = drag.current
    drag.current = null

    if (!held) return

    if (held.hasMoved) setHistory((steps) => [...steps, held.before])
    else setSelected((index) => (index === held.index ? null : held.index))
  }

  const undo = () => {
    onChange(history[history.length - 1])
    setHistory((steps) => steps.slice(0, -1))
    setSelected(null)
  }

  const remove = () => {
    setHistory((steps) => [...steps, current])
    onChange({ [layer]: dots.filter((_, index) => index !== selected) })
    setSelected(null)
  }

  const surprise = () => {
    const colorIndex = Math.floor(Math.random() * SURPRISE_COLORS.length)
    setHistory((steps) => [...steps, current])
    onChange({ ...surpriseShape(draft.slot), color: SURPRISE_COLORS[colorIndex], detailColor: SURPRISE_COLORS[(colorIndex + 4) % SURPRISE_COLORS.length] })
    setSelected(null)
  }

  return (
    <div className="anim-enter" style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Heading>Draw your part</Heading>
        <div role="group" aria-label="Where it goes" style={{ display: 'flex', gap: 8 }}>
          {(Object.keys(SLOTS) as PartSlot[]).map((slot) => <ToolButton key={slot} pressed={draft.slot === slot} onClick={() => draft.slot !== slot && pickSlot(slot)}>{SLOTS[slot].label}</ToolButton>)}
        </div>
        <svg viewBox={viewBox.join(' ')} aria-label="Your part on the duck. Drag a dot to change the shape." onPointerDown={press} onPointerMove={move} onPointerUp={release} onPointerCancel={release} style={{ flex: 'none', width: '100%', height: 258, boxSizing: 'border-box', background, border: '4px solid #000', borderRadius: 24, overflow: 'hidden', touchAction: 'none', cursor: 'crosshair', display: 'block' }}>
          {draft.slot === 'tail' && <PartShape points={points} draft={draft} />}
          <polygon points="40,72 56,54 94,52 122,62 118,86 84,98 50,94" fill="#FFC93C" stroke="#000" strokeWidth="3" strokeLinejoin="round" opacity="0.55" />
          {draft.slot === 'wings' && <PartShape points={points} draft={draft} />}
          <g opacity="0.55">
            <polygon points="88,52 90,30 106,20 120,28 122,48 110,58" fill="#FFC93C" stroke="#000" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="109" cy="34" r="4" fill="#000" />
          </g>
          {draft.slot === 'bill' && <PartShape points={points} draft={draft} />}
          {layer === 'shape' && joints.map(([x, y]) => <circle key={`${x}/${y}`} cx={x} cy={y} r={5 * unit} fill="#1E1446" stroke="#000" strokeWidth={2 * unit} />)}
          {dots.map(([x, y], index) => <circle key={index} cx={x} cy={y} r={(selected === index ? 12 : 9) * unit} fill={selected === index ? '#fff' : '#FFC93C'} stroke="#000" strokeWidth={3.2 * unit} />)}
        </svg>
        <div role="group" aria-label="Layer" style={{ display: 'flex', gap: 8 }}>
          {([['shape', 'Shape'], ['detail', 'Detail']] as const).map(([id, label]) => <ToolButton key={id} pressed={layer === id} onClick={() => { setLayer(id); setSelected(null) }}>{label}</ToolButton>)}
        </div>
        <div role="group" aria-label="Colour" style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 8 }}>
          {PART_COLORS.map(([color, label]) => <button key={color} type="button" aria-label={label} aria-pressed={chosenColor === color} onClick={() => onChange(layer === 'shape' ? { color } : { detailColor: color })} style={{ height: 44, padding: 0, border: '3px solid #000', borderRadius: 12, background: color, boxShadow: chosenColor === color ? '0 0 0 3px #fff, 0 0 0 6px #000' : 'none', cursor: 'pointer' }} />)}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <ToolButton disabled={!history.length} onClick={undo}>Undo</ToolButton>
          <ToolButton disabled={!canRemove} onClick={remove}>Remove dot</ToolButton>
          <ToolButton onClick={surprise}>Surprise me</ToolButton>
        </div>
      </div>
      <div style={{ flex: 'none', padding: '10px 16px 20px', display: 'flex', flexDirection: 'column' }}><Button fontSize={18} onClick={onNext}>Next</Button></div>
    </div>
  )
}

function PartShape({ points, draft }: { points: { shape: string; detail: string }; draft: PartDraft }) {
  return (
    <>
      <polygon points={points.shape} fill={draft.color} stroke="#000" strokeWidth="3" strokeLinejoin="round" />
      {points.detail && <polygon points={points.detail} fill={draft.detailColor} stroke="#000" strokeWidth="1.6" strokeLinejoin="round" />}
    </>
  )
}
