// The phone app (frontend/app/play/ui.tsx, phone layout) rebuilt from its own components with scripted state.
// The wrapper below mirrors the `<main>` of PlayPage for narrow screens; every screen is the real component.
import React, { useEffect } from 'react'
import { useCurrentFrame } from 'remotion'
import './app.generated.css'
import '../fonts'
import { VirtualClock } from './clock'
import { useSession } from '@/contexts/SessionContext'
import { useRoomLive } from '@/lib/useRoomLive'
import { Header, Toast, SignSheet } from '@/components/play/Shell'
import { Splash, Connect, SignInPrompt, JoinTicket, Hatch } from '@/components/play/Onboarding'
import { Lobby, RaceView, PhotoFinish, Result } from '@/components/play/RaceScreens'
import { GridSlot } from '@/components/play/GridSlot'
import { T, TICK_FRAMES, CHEER_TICKS, ME, CODE, draft, myDuck } from './script'

const noop = () => {}

function Body() {
  const f = useCurrentFrame()
  const { me } = useSession()
  const live = useRoomLive(CODE)
  const room = live.room!
  if (f < T.connect) return <Splash invite={room} onStart={noop} />
  if (f < T.signIn) return <Connect />
  if (f < T.signed) return <SignInPrompt />
  if (f < T.hatch) return <JoinTicket room={room} hasDuck={false} duckName="" busy={f >= T.paid - 12 && f < T.paid} onPay={noop} />
  if (f < T.lobby) return <Hatch draft={draft} setDraft={noop} onShuffle={noop} onKeep={noop} inRoom roomCode={CODE} busy={false} />
  if (f < T.countdown) return <Lobby room={room} myAddress={ME} onStart={noop} starting={false} />
  if (f < T.race) return <GridSlot entrants={live.grid!.entrants} myIndex={live.grid!.entrants.findIndex((e) => e.address === ME)} countdown={live.countdown} code={room.code} />
  if (f < T.photo) return <RaceView room={room} grid={live.grid!} tick={live.tick} myAddress={ME} gap={live.blockGap} wide={false} />
  if (f < T.result) return <PhotoFinish />
  return <Result result={live.result!} settled={live.settled} hatched={live.hatched} myAddress={ME} duckName={me?.duck?.name || myDuck.name} trackName={room.track.name} onHome={noop} onNewRoom={noop} />
}

// Presses the real CHEER button at the scripted moments, so the app's own cheer pops run.
function CheerPresser() {
  const f = useCurrentFrame()
  useEffect(() => {
    if (f < T.race || f >= T.photo) return
    const local = f - T.race
    if (CHEER_TICKS.some((c) => local === c * TICK_FRAMES + 2 || local === c * TICK_FRAMES + 6)) {
      const button = [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'CHEER')
      button?.click()
    }
  }, [f])
  return null
}

export function PhoneApp() {
  const f = useCurrentFrame()
  const dark = f >= T.countdown && f < T.result
  return (
    <VirtualClock>
      <main style={{ minHeight: '100dvh', display: 'flex', justifyContent: 'center', background: '#120B2E', fontFamily: 'var(--font-sans)', color: '#fff' }}>
        <div style={{ position: 'relative', width: '100%', maxWidth: 440, height: '100dvh', maxHeight: 932, overflow: 'hidden', display: 'flex', flexDirection: 'column', background: dark ? '#1E1446' : '#836EF9', color: dark ? '#fff' : '#1E1446' }}>
          <Header dark={dark} onWallet={noop} />
          <div key={screenKey(f)} style={{ flex: 1, minHeight: 0, position: 'relative' }}><Body /></div>
          <Toast />
          <SignSheet />
        </div>
      </main>
      <CheerPresser />
    </VirtualClock>
  )
}

// Remount the body when the screen changes, like the app does, so entry animations replay.
const screenKey = (f: number) => (f < T.connect ? 'splash' : f < T.signIn ? 'connect' : f < T.signed ? 'signin' : f < T.hatch ? 'join' : f < T.lobby ? 'hatch' : f < T.countdown ? 'lobby' : f < T.race ? 'grid' : f < T.photo ? 'race' : f < T.result ? 'photo' : 'result')
