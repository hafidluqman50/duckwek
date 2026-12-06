// Virtual time shared by the frontend components (via clock-loader.cjs) and VirtualClock.
let now = 0
let nextId = 1
const queue = new Map<number, FrameRequestCallback>()

export const requestAnimationFrame = (cb: FrameRequestCallback) => { const id = nextId++; queue.set(id, cb); return id }
export const cancelAnimationFrame = (id: number) => { queue.delete(id) }
export const performance = { now: () => now }

/** Moves video time to `ms` and runs the frame callbacks queued so far once (re-queued ones run next frame). */
export function tick(ms: number) {
  now = ms
  const callbacks = [...queue.values()]
  queue.clear()
  callbacks.forEach((cb) => cb(now))
}
