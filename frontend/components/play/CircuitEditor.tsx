'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { useSession } from '@/contexts/SessionContext'
import { Button, Checkbox } from '@/components/ui/kit'
import { checkCircuitShape, type CircuitProblem } from '@/http/circuits/circuitsApi'
import { boundsOf, checkCircuit, distance, distanceToLine, fitBounds, maxLapsOf, MAX_DOTS, pathToSvg, repairCircuit, scaleToLength, snapDot, START_DOTS, surpriseCircuit, type CircuitCheck, type Dot } from '@/lib/circuit'
import { pointerPosition } from '@/components/market/DrawPart'
import { Heading, nameError, NameField, OFF_COLOR, Page, Panel, StepButton, StepValue, ToolButton } from '@/components/market/pieces'
import { MAX_RENT_CENTS, MIN_RENT_CENTS, stepRent } from '@/components/market/rent'
import { NO_POWER, useShopCheck } from '@/components/market/useShopCheck'

export interface CircuitDraft {
  dots: Dot[]
  closed: boolean
  laps: number
  surprise: Dot[] | null
  history: Pick<CircuitDraft, 'dots' | 'closed'>[]
  name: string
  rentCents: number
  promise: boolean
}

type ChangeDraft = (change: Partial<CircuitDraft> | ((current: CircuitDraft) => Partial<CircuitDraft>)) => void
type View = [number, number, number, number]
interface Drag { kind: 'dot' | 'road' | 'new'; index: number; offset: Dot; from: Dot; hasMoved: boolean; before: Pick<CircuitDraft, 'dots' | 'closed'> }
interface ShapeAnswer { segments: string; problem: CircuitProblem | null; hasFailed: boolean }

const MIN_DOTS_TO_CLOSE = 4
const MAX_HISTORY = 80
const DOT_TOUCH = 26
const ROAD_TOUCH = 20
const CLOSE_TOUCH = 30
const DRAG_START = 5
const CAMERA_MS = 220
const RACE_TICKS = 75
const SECONDS_PER_TICK = 0.3
const START_VIEW: View = [-525, -350, 1050, 1173]
const MIN_VIEW_WIDTH = 700
const STATUS_HEIGHT = 56
const PROBLEM_TEXT: Partial<Record<CircuitProblem, string>> = { touch: 'Roads touch at the red spot', sharp: 'The red corner is too sharp', real_circuit: 'Looks like a real circuit. Change it a bit' }

export const emptyCircuit = (): CircuitDraft => ({ dots: START_DOTS, closed: false, laps: 2, surprise: null, history: [], name: '', rentCents: 100, promise: false })

const raceLaps = (lapTicks: number) => Math.max(1, Math.min(maxLapsOf(lapTicks), Math.round(RACE_TICKS / lapTicks)))
const withStep = (history: CircuitDraft['history'], step: Pick<CircuitDraft, 'dots' | 'closed'>) => [...history, step].slice(-MAX_HISTORY)

function closeLoop(dots: Dot[]): Pick<CircuitDraft, 'dots' | 'closed' | 'laps'> {
  const scaled = scaleToLength(dots)

  return { dots: scaled, closed: true, laps: raceLaps(checkCircuit(scaled, true).lapTicks) }
}

function useShapeAnswer(segments: string | null): { answer: ShapeAnswer | null; askAgain: () => void } {
  const [answer, setAnswer] = useState<ShapeAnswer | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!segments) return

    let isCurrent = true
    checkCircuitShape(segments)
      .then(({ problem }) => isCurrent && setAnswer({ segments, problem, hasFailed: false }))
      .catch((error) => {
        console.warn('[circuit] check', (error as Error).message)

        if (isCurrent) setAnswer({ segments, problem: null, hasFailed: true })
      })

    return () => {
      isCurrent = false
    }
  }, [segments, attempt])

  const askAgain = useCallback(() => {
    setAnswer(null)
    setAttempt((count) => count + 1)
  }, [])

  return { answer: answer?.segments === segments ? answer : null, askAgain }
}

function statusOf(draft: CircuitDraft, problem: CircuitProblem | null, isUntouched: boolean, isChecking: boolean, hasFailed: boolean): string {
  if (problem) return PROBLEM_TEXT[problem] ?? 'Move any dot a little'

  if (isUntouched) return 'Now drag something to make it yours'

  if (hasFailed) return 'Could not check the shape. Try again'

  if (isChecking) return 'Checking the shape…'

  if (draft.closed) return 'Ready. Drag anything to change it'

  if (draft.dots.length < 3) return 'Tap the map to add road'

  return draft.dots.length < MIN_DOTS_TO_CLOSE ? 'Tap again to keep going' : 'Tap the green dot to close'
}

function useCamera(frame: { width: number; height: number }) {
  const [view, setView] = useState<View>(START_VIEW)
  const animation = useRef(0)
  const stop = useCallback(() => cancelAnimationFrame(animation.current), [])

  useEffect(() => stop, [stop])

  const show = useCallback((dots: Dot[], closed: boolean) => {
    const bounds = boundsOf([...checkCircuit(dots, closed).path, ...dots])
    const unit = Math.max(view[2] / frame.width, view[3] / frame.height)
    const isVisible = bounds[0] - DOT_TOUCH * unit > view[0] && bounds[1] - DOT_TOUCH * unit > view[1] && bounds[0] + bounds[2] + DOT_TOUCH * unit < view[0] + view[2] && bounds[1] + bounds[3] + (STATUS_HEIGHT + DOT_TOUCH) * unit < view[1] + view[3]

    if (!closed && isVisible) return

    const target = fitBounds(bounds, frame.width, frame.height, 32, STATUS_HEIGHT)
    const grow = Math.max(1, MIN_VIEW_WIDTH / target[2])
    const next: View = [target[0] - (target[2] * (grow - 1)) / 2, target[1] - (target[3] * (grow - 1)) / 2, target[2] * grow, target[3] * grow]
    stop()

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setView(next)

    const startedAt = performance.now()
    const step = (now: number) => {
      const elapsed = Math.max(0, Math.min(1, (now - startedAt) / CAMERA_MS))
      const eased = 1 - (1 - elapsed) ** 3
      setView(view.map((value, index) => value + (next[index] - value) * eased) as View)

      if (elapsed < 1) animation.current = requestAnimationFrame(step)
    }

    animation.current = requestAnimationFrame(step)
  }, [view, frame, stop])

  return { view, show, stop }
}

export function BuildCircuit({ draft, onChange, onNext }: { draft: CircuitDraft; onChange: ChangeDraft; onNext: () => void }) {
  const { say } = useSession()
  const [selected, setSelected] = useState<number | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isFixing, setIsFixing] = useState(false)
  const [frame, setFrame] = useState({ width: 350, height: 391 })
  const map = useRef<SVGSVGElement | null>(null)
  const drag = useRef<Drag | null>(null)
  const { view, show, stop } = useCamera(frame)
  const { dots, closed, history } = draft
  const check = useMemo(() => checkCircuit(dots, closed), [dots, closed])
  const isUntouched = closed && draft.surprise === dots
  const askable = closed && !isDragging && !check.problem && !isUntouched ? check.segments : null
  const { answer, askAgain } = useShapeAnswer(askable)
  const problem = closed ? check.problem ?? answer?.problem ?? null : null
  const isChecking = !!askable && !answer
  const hasFailed = !!answer?.hasFailed
  const unit = Math.max(view[2] / frame.width, view[3] / frame.height)
  const canClose = !closed && dots.length >= MIN_DOTS_TO_CLOSE
  const canRemove = selected !== null && dots.length > (closed ? MIN_DOTS_TO_CLOSE : 2)
  const mostLaps = maxLapsOf(check.lapTicks)
  const laps = Math.min(draft.laps, mostLaps)
  const current = { dots, closed }

  useEffect(() => {
    if (!map.current) return

    const observer = new ResizeObserver(([entry]) => entry.contentRect.width > 0 && setFrame({ width: entry.contentRect.width, height: entry.contentRect.height }))
    observer.observe(map.current)

    return () => observer.disconnect()
  }, [])

  const close = (from: Dot[], before: Pick<CircuitDraft, 'dots' | 'closed'>) => {
    const loop = closeLoop(from)
    onChange({ ...loop, surprise: null, history: withStep(history, before) })
    setSelected(null)
    show(loop.dots, true)
  }

  const press = (event: PointerEvent<SVGSVGElement>) => {
    if (event.button || isFixing) return

    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    stop()
    const position = pointerPosition(event)
    const distances = dots.map((dot) => distance(dot, position))
    const nearest = distances.indexOf(Math.min(...distances))

    if (distances[nearest] < DOT_TOUCH * unit) {
      drag.current = { kind: 'dot', index: nearest, offset: [dots[nearest][0] - position[0], dots[nearest][1] - position[1]], from: position, hasMoved: false, before: current }

      return
    }

    const stretches = (closed ? [...dots, dots[0]] : dots).slice(1).map((dot, index) => distanceToLine(position, dots[index], dot))
    const toRoad = Math.min(...stretches, ...check.path.slice(1).map((point, index) => distanceToLine(position, check.path[index], point)))
    const hasRoom = dots.length < MAX_DOTS

    if (toRoad < ROAD_TOUCH * unit && hasRoom) {
      drag.current = { kind: 'road', index: stretches.indexOf(Math.min(...stretches)) + 1, offset: [0, 0], from: position, hasMoved: false, before: current }

      return
    }

    setSelected(null)

    if (closed || !hasRoom) return

    drag.current = { kind: 'new', index: dots.length, offset: [0, 0], from: position, hasMoved: true, before: current }
    setIsDragging(true)
    onChange({ dots: [...dots, snapDot(position, [dots[dots.length - 1]])] })
  }

  const move = (event: PointerEvent<SVGSVGElement>) => {
    const held = drag.current

    if (!held) return

    const position = pointerPosition(event)
    const isFirstMove = !held.hasMoved

    if (isFirstMove && distance(position, held.from) < DRAG_START * unit) return

    held.hasMoved = true
    setIsDragging(true)
    setSelected(null)
    onChange((latest) => {
      const isInserted = held.kind === 'road' && isFirstMove
      const next = isInserted ? [...latest.dots.slice(0, held.index), position, ...latest.dots.slice(held.index)] : latest.dots
      const neighbours: Dot[] = []

      if (held.index > 0 || latest.closed) neighbours.push(next[(held.index - 1 + next.length) % next.length])

      if (held.index < next.length - 1 || latest.closed) neighbours.push(next[(held.index + 1) % next.length])

      const target = snapDot([position[0] + held.offset[0], position[1] + held.offset[1]], neighbours)

      return { dots: next.map((dot, index) => (index === held.index ? target : dot)) }
    })
  }

  const release = () => {
    const held = drag.current
    drag.current = null
    setIsDragging(false)

    if (!held) return

    if (!held.hasMoved) {
      if (held.kind !== 'dot') return

      if (canClose && held.index === 0) return close(dots, held.before)

      return setSelected((index) => (index === held.index ? null : held.index))
    }

    const last = dots.length - 1

    if (!closed && held.index === last && last >= MIN_DOTS_TO_CLOSE && distance(dots[last], dots[0]) < CLOSE_TOUCH * unit) return close(dots.slice(0, -1), held.before)

    const settled = closed ? scaleToLength(dots) : dots
    onChange({ dots: settled, history: withStep(history, held.before) })
    show(settled, closed)
  }

  const undo = () => {
    const step = history[history.length - 1]
    onChange({ ...step, history: history.slice(0, -1) })
    setSelected(null)
    show(step.dots, step.closed)
  }

  const remove = () => {
    const left = dots.filter((_, index) => index !== selected)
    onChange({ dots: closed ? scaleToLength(left) : left, history: withStep(history, current) })
    setSelected(null)
  }

  const surprise = () => {
    const loop = closeLoop(surpriseCircuit())
    onChange({ ...loop, surprise: loop.dots, history: withStep(history, current) })
    setSelected(null)
    show(loop.dots, true)
  }

  const fix = async () => {
    setIsFixing(true)

    try {
      const repaired = await repairCircuit(dots, async (segments) => (await checkCircuitShape(segments)).problem === null)

      if (!repaired) return say('Could not fix it. Move a few dots by hand', 3000)

      onChange({ dots: repaired, history: withStep(history, current) })
      setSelected(null)
      show(repaired, true)
    } catch (error) {
      say((error as Error).message, 3000)
    } finally {
      setIsFixing(false)
    }
  }

  const next = () => {
    if (!closed) return close(dots, current)

    if (problem) return fix()

    if (hasFailed) return askAgain()

    onChange({ laps })
    onNext()
  }

  const nextLabel = !closed ? 'Close the loop' : isFixing ? 'Fixing…' : problem ? 'Fix it for me' : hasFailed ? 'Check again' : 'Next'

  return (
    <div className="anim-enter" style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: '14px 16px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Heading>Build a circuit</Heading>
        <div style={{ position: 'relative', flex: '1 1 250px', minHeight: 250, maxHeight: 520, boxSizing: 'border-box', background: '#1E1446', border: '4px solid #000', borderRadius: 24, overflow: 'hidden' }}>
          <svg ref={map} viewBox={view.join(' ')} aria-label="Circuit map. Tap to add road, drag a dot to move it." onPointerDown={press} onPointerMove={move} onPointerUp={release} onPointerCancel={release} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'none', cursor: 'crosshair', display: 'block' }}>
            <Road check={check} draft={draft} unit={unit} canClose={canClose} />
            {closed && check.at && <circle cx={check.at[0]} cy={check.at[1]} r={DOT_TOUCH * unit} fill="#F25F5C" fillOpacity="0.35" stroke="#F25F5C" strokeWidth={4 * unit} />}
            {dots.map(([x, y], index) => {
              const isCloser = canClose && index === 0
              const isSelected = selected === index

              return <circle key={index} cx={x} cy={y} r={(isCloser ? 14 : isSelected ? 12 : 9) * unit} fill={isSelected ? '#fff' : isCloser ? '#B8F35A' : '#FFC93C'} stroke="#000" strokeWidth={3.5 * unit} />
            })}
          </svg>
          <div role="status" style={{ position: 'absolute', left: 10, right: 10, bottom: 10, padding: '9px 12px', border: '3px solid #000', borderRadius: 14, background: problem || hasFailed ? '#C93B38' : '#B8F35A', color: problem || hasFailed ? '#fff' : '#1E1446', fontWeight: 900, fontSize: 14, pointerEvents: 'none' }}>{statusOf(draft, problem, isUntouched, isChecking, hasFailed)}</div>
        </div>
        <div style={{ flex: 'none', display: 'flex', gap: 8 }}>
          <ToolButton disabled={!history.length || isFixing} onClick={undo}>Undo</ToolButton>
          <ToolButton disabled={!canRemove || isFixing} onClick={remove}>Remove dot</ToolButton>
          <ToolButton disabled={isFixing} onClick={surprise}>Surprise me</ToolButton>
        </div>
        <Panel row>
          <div style={{ flex: 1, fontWeight: 900, fontSize: 16 }}>
            {(check.lengthM / 1000).toFixed(2)} km
            <div style={{ fontWeight: 700, fontSize: 14, color: '#C9B8FF' }}>{closed ? `Race of about ${Math.round(check.lapTicks * laps * SECONDS_PER_TICK)}\u00a0s` : 'Close the loop to set laps'}</div>
          </div>
          <StepButton label="Fewer laps" sign="−" disabled={!closed || laps <= 1} onClick={() => onChange({ laps: laps - 1 })} />
          <StepValue width={62}>{closed ? laps : draft.laps} {closed && laps === 1 ? 'lap' : 'laps'}</StepValue>
          <StepButton label="More laps" sign="+" disabled={!closed || laps >= mostLaps} onClick={() => onChange({ laps: laps + 1 })} />
        </Panel>
      </div>
      <div style={{ flex: 'none', padding: '10px 16px 20px', display: 'flex', flexDirection: 'column' }}>
        <Button fontSize={18} tone={problem ? 'white' : 'yellow'} disabled={isFixing || isUntouched || isChecking || isDragging || (!closed && !canClose)} onClick={next} style={!closed && !canClose ? { background: OFF_COLOR } : undefined}>{nextLabel}</Button>
      </div>
    </div>
  )
}

function Road({ check, draft, unit, canClose }: { check: CircuitCheck; draft: CircuitDraft; unit: number; canClose: boolean }) {
  const { dots, closed } = draft
  const [first, second] = dots
  const width = Math.max(check.roadWidth, 13 * unit)
  const d = pathToSvg(check.path, closed)
  const start = closed && check.path.length > 4 ? check.path[4] : [(first[0] + second[0]) / 2, (first[1] + second[1]) / 2]
  const angle = (Math.atan2(second[1] - first[1], second[0] - first[0]) * 180) / Math.PI

  return (
    <>
      <path d={d} fill="none" stroke="#000" strokeWidth={width * 1.3} strokeLinejoin="round" />
      <path d={d} fill="none" stroke="#836EF9" strokeWidth={width} strokeLinejoin="round" />
      <path d={d} fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth={width * 0.07} strokeDasharray={`${width * 0.36} ${width * 0.45}`} />
      {canClose && <path d={pathToSvg([dots[dots.length - 1], first], false)} fill="none" stroke="#C9B8FF" strokeWidth={4 * unit} strokeDasharray={`${8 * unit} ${9 * unit}`} />}
      <g transform={`translate(${start.join(' ')}) rotate(${angle}) scale(${width / 22})`}>
        <rect x="-4" y="-12" width="8" height="24" fill="#fff" stroke="#000" strokeWidth="2" />
        <path d="M-4-12h4v6h-4zM0-6h4v6h-4zM-4 0h4v6h-4zM0 6h4v6h-4z" fill="#000" />
      </g>
    </>
  )
}

export function NameCircuit({ draft, busy, onChange, onPublish }: { draft: CircuitDraft; busy: boolean; onChange: ChangeDraft; onPublish: () => void }) {
  const name = draft.name.trim()
  const { nameProblem, isChecked } = useShopCheck(NO_POWER, name)
  const error = nameError(name, nameProblem)
  const { path, roadWidth } = useMemo(() => checkCircuit(draft.dots, true), [draft.dots])

  return (
    <Page title="Name and rent" footer={<Button fontSize={18} disabled={busy || !name || !!error || !isChecked || !draft.promise} onClick={onPublish}>{busy ? 'Publishing…' : 'Sign and publish'}</Button>}>
      <svg viewBox={fitBounds(boundsOf(path), 350, 142, 18).join(' ')} aria-hidden style={{ flex: 'none', width: '100%', height: 150, boxSizing: 'border-box', background: '#1E1446', border: '4px solid #000', borderRadius: 20, display: 'block' }}>
        <path d={pathToSvg(path, true)} fill="none" stroke="#836EF9" strokeWidth={roadWidth * 1.3} strokeLinejoin="round" />
      </svg>
      <NameField label="Circuit name" value={draft.name} error={error} onChange={(nextName) => onChange({ name: nextName })} />
      <Panel row>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 900, fontSize: 16 }}>Rent</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#C9B8FF' }}>You get {(draft.rentCents / 200).toFixed(2)}, plus 0.05 per player</div>
        </div>
        <StepButton label="Lower rent" sign="−" disabled={draft.rentCents <= MIN_RENT_CENTS} onClick={() => onChange({ rentCents: stepRent(draft.rentCents, -1) })} />
        <StepValue>{(draft.rentCents / 100).toFixed(2)}</StepValue>
        <StepButton label="Raise rent" sign="+" disabled={draft.rentCents >= MAX_RENT_CENTS} onClick={() => onChange({ rentCents: stepRent(draft.rentCents, 1) })} />
      </Panel>
      <Checkbox checked={draft.promise} onChange={(promise) => onChange({ promise })}>I made this shape myself. It does not copy a real circuit, a game or another creator.</Checkbox>
      <div style={{ fontSize: 14, fontWeight: 500, lineHeight: 1.45 }}>After it goes live, the name and shape cannot change. You can change the rent or stop renting at any time.</div>
    </Page>
  )
}
