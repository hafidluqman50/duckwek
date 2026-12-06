// The projector screen: frontend/app/stage/[code]/ui.tsx (StagePage) as it is, fed by the scripted useRoomLive.
import React, { useEffect } from 'react'
import './app.generated.css'
import '../fonts'
import { VirtualClock } from './clock'
import { StagePage } from '@/app/stage/[code]/ui'
import { CODE } from './script'

// StagePage shows "click once to enable sound" until the first pointer press; press it once, as a host would.
function Arm() {
  useEffect(() => {
    const main = document.querySelector('main')
    main?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
  }, [])
  return null
}

export function StageApp() {
  return (
    <VirtualClock>
      <StagePage code={CODE} />
      <Arm />
    </VirtualClock>
  )
}
