// Drives the frontend components on video time (plan 0019 v1.5): their requestAnimationFrame/performance (see
// clock-loader.cjs) and every CSS animation/transition on the page follow the Remotion frame, not the wall clock.
import React, { useEffect, useLayoutEffect, useState } from 'react'
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion'
import { tick } from './virtual'

const born = new WeakMap<Animation, number>()
let lastMs = 0

// A ResizeObserver fires once right after observe() and again on resize, before paint. Canvas screens re-size (and so
// clear) their canvas there and count on the next real animation frame to redraw it; on video time that frame never
// comes, so redraw at the current video time straight after every observer callback.
if (typeof window !== 'undefined' && !(window as any).__dwRO) {
  const Original = window.ResizeObserver
  ;(window as any).__dwRO = true
  window.ResizeObserver = class extends Original {
    constructor(callback: ResizeObserverCallback) {
      super((entries, observer) => { callback(entries, observer); tick(lastMs) })
    }
  }
}

export function VirtualClock({ children }: { children: React.ReactNode }) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  useLayoutEffect(() => {
    const ms = (frame * 1000) / fps
    lastMs = ms
    tick(ms)
    for (const animation of document.getAnimations()) {
      if (!born.has(animation)) born.set(animation, ms)
      animation.pause()
      animation.currentTime = Math.max(0, ms - (born.get(animation) ?? ms))
    }
  })
  // Some screens restart their canvas effect on every render (e.g. the stage's duck canvas, whose effect re-sizes and so
  // clears the canvas). Passive effects run after the tick above, so tick once more after them, then let Remotion capture.
  const [handle] = useState(() => ({ id: 0 as number | null }))
  handle.id = delayRender('virtual clock: second tick')
  useEffect(() => {
    tick((frame * 1000) / fps)
    if (handle.id !== null) { continueRender(handle.id); handle.id = null }
  })
  return <>{children}</>
}
