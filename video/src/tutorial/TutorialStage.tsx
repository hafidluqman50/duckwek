// Plan 0025: the projector side of the tutorial, the real StagePage fed by the tutorial scenario.
import React, { useEffect } from 'react'
import '../real/app.generated.css'
import '../fonts'
import { VirtualClock } from '../real/clock'
import { Scenario } from '../mocks/scenario'
import { StagePage } from '@/app/stage/[code]/ui'
import { tutorialScenario } from './scenario'
import { CODE } from './engine'

function Arm() {
  useEffect(() => {
    document.querySelector('main')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
  }, [])
  return null
}

export function TutorialStage() {
  return (
    <Scenario.Provider value={tutorialScenario}>
      <VirtualClock>
        <StagePage code={CODE} />
        <Arm />
      </VirtualClock>
    </Scenario.Provider>
  )
}
