// Plan 0025: the phone side of the tutorial, built from the app's own screens (frontend/components/play/*).
// Host phone first (Home → Create room → Hosted), then a player's phone (join → hatch → garage → race).
import React, { useEffect } from 'react'
import { useCurrentFrame } from 'remotion'
import '../real/app.generated.css'
import '../fonts'
import { VirtualClock } from '../real/clock'
import { Scenario } from '../mocks/scenario'
import { useSession } from '@/contexts/SessionContext'
import { useRoomLive } from '@/lib/useRoomLive'
import { Header, Toast, SignSheet } from '@/components/play/Shell'
import { Splash, Connect, SignInPrompt, JoinTicket, Hatch } from '@/components/play/Onboarding'
import { Home, CreateRoom, Hosted, Garage, MyDuck } from '@/components/play/Profile'
import { Lobby, RaceView, PhotoFinish, Result } from '@/components/play/RaceScreens'
import { GridSlot } from '@/components/play/GridSlot'
import { tutorialScenario, TT, TICK } from './scenario'
import { CODE, ME, ME_DUCK, MERAPI, MY_CHEER_STEPS } from './engine'

const noop = () => {}
const draftAt = (f: number) => ({ name: ME_DUCK.name, template: ME_DUCK.template, bodyColor: ME_DUCK.bodyColor, billColor: ME_DUCK.billColor, cosmetics: { hat: false, shades: true, scarf: false }, equippedPartTypeId: f >= TT.equipTap + 2 ? ME_DUCK.partTypeId : null })

export const screenAt = (f: number) =>
  f < TT.create ? 'home' : f < TT.hosted ? 'create' : f < TT.player ? 'hosted' : f < TT.connect ? 'splash' : f < TT.signIn ? 'connect' :
  f < TT.join ? 'signin' : f < TT.hatch ? 'join' : f < TT.garage ? 'hatch' : f < TT.myDuck ? 'garage' : f < TT.lobby ? 'myduck' :
  f < TT.countdown ? 'lobby' : f < TT.race ? 'grid' : f < TT.photo ? 'race' : f < TT.result ? 'photo' : 'result'

function Body() {
  const f = useCurrentFrame()
  const { me } = useSession()
  const live = useRoomLive(CODE)
  const room = live.room!
  const draft = draftAt(f)
  switch (screenAt(f)) {
    case 'home': return <Home duck={me.duck} onOpenDuck={noop} onJoinCode={noop} onHost={noop} />
    case 'create': return <CreateRoom busy={f >= TT.createTap} onCreate={noop} />
    case 'hosted': return <Hosted code={CODE} name={room.name} summary={`${MERAPI.name} · ${room.maxDucks} ducks · bots on`} onLobby={noop} />
    case 'splash': return <Splash invite={room} onStart={noop} />
    case 'connect': return <Connect />
    case 'signin': return <SignInPrompt />
    case 'join': return <JoinTicket room={room} hasDuck={false} duckName="" busy={f >= TT.payTap && f < TT.paid} onPay={noop} />
    case 'hatch': return <Hatch draft={draft} setDraft={noop} onShuffle={noop} onKeep={noop} inRoom roomCode={CODE} busy={false} />
    case 'garage': return <Garage draft={draft} onEquip={noop} onBuy={noop} busy={f >= TT.buyTap && f < TT.bought} />
    case 'myduck': return <MyDuck draft={draft} onChange={noop} onGarage={noop} />
    case 'lobby': return <Lobby room={room} myAddress={ME} onStart={noop} starting={false} />
    case 'grid': return <GridSlot entrants={live.grid!.entrants} myIndex={live.grid!.entrants.findIndex((e: any) => e.address === ME)} countdown={live.countdown} code={room.code} />
    case 'race': return <RaceView room={room} grid={live.grid!} tick={live.tick} myAddress={ME} gap={live.blockGap} wide={false} />
    case 'photo': return <PhotoFinish />
    default: return <Result result={live.result!} settled={live.settled} hatched={live.hatched} myAddress={ME} duckName={ME_DUCK.name} trackName={MERAPI.name} onHome={noop} onNewRoom={noop} />
  }
}

// Presses the app's real buttons at the scripted moments, so their own pressed states and effects run.
const pressAt: [number, string][] = [
  [TT.pickKali, 'Kali Code Sprint'], [TT.pickMerapi, 'Merapi Ring'],
  ...MY_CHEER_STEPS.flatMap((s) => [[TT.race + s * TICK - 4, 'CHEER'], [TT.race + s * TICK - 2, 'CHEER']] as [number, string][]),
]
function Presser() {
  const f = useCurrentFrame()
  useEffect(() => {
    for (const [at, text] of pressAt) {
      if (at !== f) continue
      const button = [...document.querySelectorAll('button')].find((b) => (b.textContent || '').trim().startsWith(text))
      button?.click()
    }
  }, [f])
  return null
}

export function TutorialPhone() {
  const f = useCurrentFrame()
  const dark = f >= TT.countdown && f < TT.result
  return (
    <Scenario.Provider value={tutorialScenario}>
      <VirtualClock>
        <main style={{ minHeight: '100dvh', display: 'flex', justifyContent: 'center', background: '#120B2E', fontFamily: 'var(--font-sans)', color: '#fff' }}>
          <div style={{ position: 'relative', width: '100%', maxWidth: 440, height: '100dvh', maxHeight: 932, overflow: 'hidden', display: 'flex', flexDirection: 'column', background: dark ? '#1E1446' : '#836EF9', color: dark ? '#fff' : '#1E1446' }}>
            <Header dark={dark} onWallet={noop} />
            <div key={screenAt(f)} style={{ flex: 1, minHeight: 0, position: 'relative' }}><Body /></div>
            <Toast />
            <SignSheet />
          </div>
        </main>
        <Presser />
      </VirtualClock>
    </Scenario.Provider>
  )
}
