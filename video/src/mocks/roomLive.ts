// Scripted stand-in for frontend/lib/useRoomLive.ts (plan 0019 v1.5): the live room/race state by frame.
import { useCurrentFrame } from 'remotion'
import { useScenario } from './scenario'
import { T, TICK_FRAMES, TICKS, COUNTDOWN_SECONDS, FPS, ME, roomBefore, roomWithMe, roomRacing, grid, ticks, result, settled } from '../real/script'

export type LivePhase = 'idle' | 'countdown' | 'race' | 'photo' | 'result'
export interface Hatched { address: string }
const HATCHED: Hatched[] = [{ address: ME }]
const EMPTY: never[] = []
const reset = () => {}

export function useRoomLive(code: string | null, options: { photoMs?: number } = {}) {
  const scenario = useScenario()
  if (scenario) return scenario.useRoomLive(code, options)
  return gameplayRoomLive()
}

function gameplayRoomLive() {
  const f = useCurrentFrame()
  const room = f < T.paid ? roomBefore[Math.min(roomBefore.length - 1, Math.floor(f / 70))] : f < T.countdown ? roomWithMe : roomRacing
  if (f < T.countdown) return { room, error: null, grid: null, tick: null, countdown: 0, phase: 'idle' as LivePhase, result: null, settled: null, hatched: EMPTY, events: EMPTY, blockGap: null, cheers: EMPTY, reset }
  if (f < T.race) {
    const countdown = Math.max(0, COUNTDOWN_SECONDS - Math.floor((f - T.countdown) / FPS))
    return { room, error: null, grid, tick: null, countdown, phase: 'countdown' as LivePhase, result: null, settled: null, hatched: EMPTY, events: EMPTY, blockGap: null, cheers: EMPTY, reset }
  }
  if (f < T.photo) {
    const n = Math.min(TICKS - 1, Math.floor((f - T.race) / TICK_FRAMES))
    return { room, error: null, grid, tick: ticks[n], countdown: 0, phase: 'race' as LivePhase, result: null, settled: null, hatched: EMPTY, events: EMPTY, blockGap: 400, cheers: EMPTY, reset }
  }
  const phase: LivePhase = f < T.result ? 'photo' : 'result'
  return { room, error: null, grid, tick: ticks[TICKS - 1], countdown: 0, phase, result, settled: f >= T.result + 60 ? settled : null, hatched: f >= T.result ? HATCHED : EMPTY, events: EMPTY, blockGap: 400, cheers: EMPTY, reset }
}
